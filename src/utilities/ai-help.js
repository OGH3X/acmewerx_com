/*
 * ACMEWERX AI Help
 * The chat on /ai-help/. Questions go to the ACMEWERX AI Help API set in
 * site-config.js (aiHelp.endpoint). That API sends each question to the LLM
 * ACMEWERX has set (Claude, Grok, ChatGPT or Gemini) with ACMEWERX's own key on
 * the server; the browser never sees the key or which LLM answers.
 *
 * The API contract is in docs/ai-help-api.md:
 *   POST {endpoint}{askPath}      { question, history }  -> { answer }
 *   GET  {endpoint}{popularPath}                         -> { questions: [{ text, count }] }
 *
 * The "Most asked" bubbles come from the popular list: the more often a
 * question is asked, the larger its bubble.
 *
 * Preview on claude.ai: while no endpoint is set and the page runs as a
 * claude.ai artifact, questions go to Claude through the artifact's "sample"
 * capability instead. Claude answers only from the text of this site's own
 * pages (SITE_PAGES), read when the first question is asked. On the deployed
 * site that capability does not exist, so the endpoint above is used.
 *
 * Most asked, in the preview: each answered question is matched to an
 * existing most-asked question (or becomes a new one) and counted in the
 * artifact's "db" store (collection FAQ_COLLECTION, one document per
 * question: { text, count }). The bubbles follow that collection live.
 * Questions that are not about ACMEWERX are not counted.
 *
 * Functional pattern: the conversation history, bubble sizes and request
 * bodies are pure functions. The page and the network are handled in the
 * effects below. The conversation runs as a machine (motion-core.js): each
 * question and answer makes a new, frozen state, and nothing is changed in place.
 */

(function () {
  'use strict';

  const CONFIG = window.AcmewerxSiteConfig.aiHelp;
  const M = window.AcmewerxMotion;
  const T = window.FlexTypes;

  const NOT_CONNECTED = 'AI Help is not connected yet. Please contact ACMEWERX at info@acmewerx.com, or set an appointment.';
  const FAILED = 'Sorry, I could not answer that just now. Please try again in a moment.';
  const BUSY = 'AI Help is busy right now. Please try again in a minute.';

  // isAnswer :: String -> Boolean   true for a real answer, false for a notice
  const isAnswer = (text) => text !== NOT_CONNECTED && text !== FAILED && text !== BUSY;

  // The pages whose text Claude answers from in the claude.ai preview.
  const SITE_PAGES = Object.freeze([
    '../index.html',
    '../services/index.html',
    '../about-us/index.html',
    '../join-the-team/index.html'
  ]);

  // Where the preview keeps its most-asked questions.
  const FAQ_COLLECTION = 'faq';

  // The instructions sent with every question in the claude.ai preview.
  const INSTRUCTIONS = [
    'You are AI Help, the assistant on the ACMEWERX website (acmewerx.com).',
    'Answer the visitor\'s question using only the ACMEWERX site text below.',
    'If the site text does not answer it, say so plainly and suggest emailing info@acmewerx.com or setting an appointment. Never invent prices, people, clients, dates or facts.',
    'Write two to five plain sentences. No markdown, no lists, no headings.'
  ].join(' ');

  // ---------- Pure functions ----------

  // url :: String -> String
  const url = (path) => CONFIG.endpoint.replace(/\/$/, '') + path;

  // addTurn :: ([Turn], String, String) -> [Turn]
  // A turn is { role: 'user' | 'assistant', content }.
  const addTurn = (history, role, content) =>
    Object.freeze(history.concat([Object.freeze({ role, content })]));

  // cameFromSite :: (String, String) -> Boolean
  // True when the visitor reached AI Help from another page of this site,
  // so closing can return them to it.
  const cameFromSite = (referrer, origin) =>
    Boolean(referrer) && referrer.indexOf(origin) === 0;

  // recentHistory :: [Turn] -> [Turn]
  // Only the most recent turns go with each question, to keep requests small.
  const recentHistory = (history) => history.slice(-CONFIG.maxHistory);

  // askBody :: (String, [Turn]) -> Object
  const askBody = (question, history) => Object.freeze({
    question,
    history: recentHistory(history)
  });

  // bubbleTiers :: [{ text, count }] -> [{ text, tier }]
  // Ranks the questions by how often they are asked. The top quarter are the
  // largest bubbles (tier 1), the next third are middle-sized (tier 2), the rest small.
  const bubbleTiers = (questions) => {
    const ranked = questions
      .filter((q) => q && typeof q.text === 'string' && q.text.trim())
      .slice()
      .sort((a, b) => (b.count || 0) - (a.count || 0))
      .slice(0, CONFIG.maxBubbles);
    const top = Math.max(1, Math.ceil(ranked.length / 4));
    const middle = top + Math.ceil(ranked.length / 3);
    return Object.freeze(ranked.map((q, i) => Object.freeze({
      text: q.text.trim(),
      tier: i < top ? 1 : (i < middle ? 2 : 3)
    })));
  };

  // pageText :: String -> String
  // The readable text of one site page: its main content, whitespace collapsed.
  const pageText = (html) => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const main = doc.querySelector('main') || doc.body;
    return (main ? main.textContent : '').replace(/\s+/g, ' ').trim();
  };

  // previewPrompt :: (String, [Turn], String) -> String
  const previewPrompt = (siteText, history, question) => [
    INSTRUCTIONS,
    '',
    'ACMEWERX site text:',
    siteText,
    '',
    'Conversation so far:',
    recentHistory(history).map((t) => (t.role === 'user' ? 'Visitor: ' : 'AI Help: ') + t.content).join('\n') || '(none)',
    '',
    'Visitor: ' + question,
    'AI Help:'
  ].join('\n');

  // faqId :: String -> String
  // A stable document id for a most-asked question, from its wording.
  const faqId = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120) || 'question';

  // matchPrompt :: ([String], String) -> String
  // Asks Claude to file a question under an existing most-asked question,
  // or to word it as a new one.
  const matchPrompt = (existing, question) => [
    'You sort visitor questions for the "Most asked" list on the ACMEWERX website.',
    'Existing most-asked questions (JSON): ' + JSON.stringify(existing),
    'New visitor question: ' + JSON.stringify(question),
    'Return JSON only: {"relevant": boolean, "match": string or null, "faq": string}.',
    'relevant: true only if it is a genuine question about ACMEWERX, its services, agencies, pricing, team, careers or how to work with it.',
    'match: the existing question, copied exactly, that asks the same thing; otherwise null.',
    'faq: the question reworded as a short, general most-asked question of at most 8 words, ending with "?".'
  ].join('\n');

  // ---------- Effects ----------

  // readSiteText :: () -> Promise String
  // Reads the site pages and joins their text.
  const readSiteText = () => Promise.all(SITE_PAGES.map((page) =>
    window.fetch(page).then((r) => (r.ok ? r.text() : '')).then(pageText).catch(() => '')
  )).then((texts) => texts.filter(Boolean).join('\n\n'));

  // previewDb :: () -> Promise (DB | null)
  // The claude.ai "db" store, or null where it does not exist.
  const previewDb = () =>
    (window.claude && typeof window.claude.use === 'function')
      ? window.claude.use('db').catch(() => null)
      : Promise.resolve(null);

  // mostAsked :: DB -> Promise [String]
  // The top 50 most-asked questions as stored now (read once, when needed).
  const mostAsked = (db) =>
    db.collection(FAQ_COLLECTION).orderBy('count', 'desc').limit(50).get()
      .then((snap) => snap.docs.map((d) => d.data()).filter(Boolean).map((d) => String(d.text || '')));

  // countQuestion :: (Function, DB, String) -> Promise void
  // Files the question under a most-asked question and adds one to its count.
  const countQuestion = (sample, db, question) => mostAsked(db).then((existing) =>
    sample.json(matchPrompt(existing, question), { modelTier: 'default', cache: false })
      .then((result) => {
        if (!result || result.relevant !== true) {
          return null;
        }
        const text = (typeof result.match === 'string' && existing.indexOf(result.match) !== -1)
          ? result.match
          : (typeof result.faq === 'string' ? result.faq.trim().slice(0, 120) : '');
        if (!text) {
          return null;
        }
        const ref = db.collection(FAQ_COLLECTION).doc(faqId(text));
        return ref.get().then((snap) => {
          const before = snap.exists ? Number(snap.data().count) || 0 : 0;
          const saved = snap.exists && typeof snap.data().text === 'string' ? snap.data().text : text;
          return ref.set({ text: saved, count: before + 1 });
        });
      }))
      .catch(() => null);

  // previewClaude :: () -> Promise (Function | null)
  // The claude.ai "sample" capability, or null where it does not exist.
  const previewClaude = () =>
    (window.claude && typeof window.claude.use === 'function')
      ? window.claude.use('sample').catch(() => null)
      : Promise.resolve(null);

  // addMessage :: (HTMLElement, String, String) -> HTMLElement
  // Text is set with textContent, never as HTML.
  const addMessage = (thread, role, text) => {
    const message = document.createElement('div');
    message.className = 'c-help__msg ' + (role === 'user' ? 'c-help__msg--user' : 'c-help__msg--ai');
    message.textContent = text;
    thread.appendChild(message);
    thread.scrollTop = thread.scrollHeight;
    return message;
  };

  // getJSON / postJSON :: ... -> Promise Object
  const getJSON = (address) =>
    window.fetch(address, { headers: { Accept: 'application/json' } })
      .then((response) => (response.ok ? response.json() : Promise.reject(response.status)));

  const postJSON = (address, body) =>
    window.fetch(address, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body)
    }).then((response) => (response.ok ? response.json() : Promise.reject(response.status)));

  // renderBubbles :: (Elements, [{ text, tier }]) -> Effect void
  const renderBubbles = (el, bubbles) => {
    el.cloud.replaceChildren(...bubbles.map((bubble) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'c-help__bubble c-help__bubble--' + bubble.tier;
      button.textContent = bubble.text;
      return button;
    }));
    el.bubbles.hidden = bubbles.length === 0;
  };

  // init :: () -> Effect void
  // closeHelp :: Event -> Effect void
  // The X returns to the page the visitor came from; otherwise its link
  // goes to the home page.
  const closeHelp = (event) => {
    if (cameFromSite(document.referrer, window.location.origin) && window.history.length > 1) {
      event.preventDefault();
      window.history.back();
    }
  };

  const init = () => {
    const close = document.querySelector('[data-help-close]');
    if (close) {
      close.addEventListener('click', closeHelp);
    }
    const form = document.getElementById('help-form');
    if (!form) {
      return;
    }
    const el = Object.freeze({
      form,
      input: form.elements.question,
      send: form.querySelector('[type="submit"]'),
      thread: document.querySelector('[data-help-thread]'),
      bubbles: document.querySelector('[data-help-bubbles]'),
      cloud: document.querySelector('[data-help-cloud]')
    });

    // The site's text is read once, when this page opens, and every question reuses it.
    const siteText = CONFIG.endpoint ? Promise.resolve('') : readSiteText();

    // answerTask :: ([Turn], String, HTMLElement) -> Task String
    // The deployed site's API when it is set; otherwise Claude in the
    // claude.ai preview; otherwise the not-connected message. Never fails:
    // every error becomes the message the visitor sees.
    const answerTask = (history, text, thinking) => T.Task.fromPromise(() => (CONFIG.endpoint
      ? postJSON(url(CONFIG.askPath), askBody(text, history))
          .then((body) => (body && typeof body.answer === 'string' && body.answer.trim()) || FAILED)
          // A 429 from the API means the visitor is over the question limit.
          .catch((status) => (status === 429 ? BUSY : FAILED))
      : previewClaude().then((sample) => (!sample
          ? NOT_CONNECTED
          : siteText
              .then((pages) => sample(previewPrompt(pages, history, text), {
                cache: false,
                onText: (update) => { thinking.textContent = update.text; }
              }))
              .then((result) => (result && result.text && result.text.trim()) || FAILED)
              .catch((error) => (error && error.code === 'not_granted' ? NOT_CONNECTED
                : (error && error.code === 'rate_limited' ? BUSY : FAILED)))))));

    // askMessage :: String -> Maybe Message
    const askMessage = (question) => (question.trim()
      ? T.Maybe.Just(Object.freeze({ type: 'ask', text: question.trim() }))
      : T.Maybe.Nothing());

    // The form never submits itself; Enter without Shift never adds a new line.
    // These two listeners decide nothing, so they stay for the life of the page.
    form.addEventListener('submit', (event) => event.preventDefault());
    el.input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
      }
    });

    // The conversation is a machine. Its state is the conversation so far and
    // the question waiting for an answer. Each question and each answer makes a
    // new state; the old one is never changed.
    M.machine({
      initial: { history: Object.freeze([]), asking: null },
      sources: (state) => (state.asking
        ? [M.fromTask(answerTask(state.history, state.asking, el.thread.lastElementChild),
            (result) => Object.freeze({ type: 'answer', answer: result.fold(() => FAILED, (answer) => answer) }))]
        : [
          M.fromEvent(form, 'submit', () => askMessage(el.input.value)),
          M.fromEvent(el.input, 'keydown', (event) => (event.key === 'Enter' && !event.shiftKey
            ? askMessage(el.input.value)
            : T.Maybe.Nothing())),
          M.fromEvent(el.cloud, 'click', (event) => T.Maybe.fromNullable(event.target.closest('button'))
            .chain((bubble) => askMessage(bubble.textContent)))
        ]),
      update: (message) => T.State.modify((state) => (message.type === 'ask'
        ? { history: state.history, asking: message.text }
        : {
          history: isAnswer(message.answer)
            ? addTurn(addTurn(state.history, 'user', state.asking), 'assistant', message.answer)
            : state.history,
          asking: null
        })),
      render: (previous, next, message) => {
        if (message.type === 'ask') {
          addMessage(el.thread, 'user', message.text);
          el.input.value = '';
          addMessage(el.thread, 'assistant', 'Thinking…').classList.add('c-help__msg--thinking');
          el.send.disabled = true;
          return;
        }
        const thinking = el.thread.lastElementChild;
        thinking.textContent = message.answer;
        thinking.classList.remove('c-help__msg--thinking');
        el.send.disabled = false;
        el.thread.scrollTop = el.thread.scrollHeight;
        el.input.focus();
        if (isAnswer(message.answer) && !CONFIG.endpoint) {
          Promise.all([previewClaude(), previewDb()]).then(([sample, db]) => (sample && db
            ? countQuestion(sample, db, previous.asking)
            : null));
        }
      }
    });

    if (CONFIG.endpoint) {
      getJSON(url(CONFIG.popularPath))
        .then((body) => renderBubbles(el, bubbleTiers((body && body.questions) || [])))
        .catch(() => renderBubbles(el, []));
    } else {
      // Preview: follow the most-asked collection live (one subscription).
      // The top maxBubbles show as bubbles.
      previewDb().then((db) => {
        if (!db) {
          return;
        }
        db.collection(FAQ_COLLECTION).orderBy('count', 'desc').limit(CONFIG.maxBubbles).onSnapshot(
          (snap) => {
            const questions = snap.docs.map((d) => d.data()).filter(Boolean)
              .map((d) => ({ text: String(d.text || ''), count: Number(d.count) || 0 }));
            renderBubbles(el, bubbleTiers(questions));
          },
          () => renderBubbles(el, [])
        );
      });
    }
  };

  if (typeof window !== 'undefined') {
    window.AcmewerxAiHelp = Object.freeze({ init, addTurn, recentHistory, askBody, bubbleTiers, cameFromSite, pageText, previewPrompt, faqId, matchPrompt });
    document.addEventListener('DOMContentLoaded', init);
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Object.freeze({ addTurn, recentHistory, askBody, bubbleTiers, cameFromSite, previewPrompt, faqId, matchPrompt });
  }
}());
