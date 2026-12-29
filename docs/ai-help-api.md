# ACMEWERX AI Help API

The AI Help page (`/ai-help/`) talks to this API. The API sends each question to one LLM provider: Claude, Grok, ChatGPT or Gemini. ACMEWERX chooses the provider in the API's settings, and visitors never choose. Each provider's API key is kept on the API's server and never reaches the browser. The page doesn't know which provider answers, so changing providers is a settings change on the API and never a change to the site.

The API follows FlexNet rules and runs on ACMEWERX infrastructure. No Node.js.

## Where the site finds the API

The page reads the API's address from `src/data/site-config.js`, under `aiHelp`:

| Setting | Value | Meaning |
|---|---|---|
| `endpoint` | empty until launch | The API's base address, for example `https://api.acmewerx.com/ai-help` |
| `askPath` | `/ask` | Path for asking a question |
| `popularPath` | `/popular` | Path for the most-asked list |
| `maxHistory` | `10` | Number of earlier turns sent with each question |
| `maxBubbles` | `8` | Number of most-asked questions the page shows as bubbles |

While `endpoint` is empty, the deployed page shows visitors the not-connected message. Setting it switches AI Help to this API. Blanking it again takes AI Help offline right away and touches nothing else on the site.

## POST /ask

This call asks one question. The request body is JSON:

```json
{
  "question": "What is Wealth Hardening?",
  "history": [
    { "role": "user", "content": "Who is ACMEWERX for?" },
    { "role": "assistant", "content": "ACMEWERX works with ..." }
  ]
}
```

`question` is the visitor's text, at most 2,000 characters (the same limit as the question box). `history` holds the earlier turns of the conversation, oldest first, at most 10. Each turn has a `role` of `user` or `assistant` and its `content`.

A successful response is `200` with JSON:

```json
{ "answer": "Wealth Hardening is ..." }
```

`answer` is plain text: two to five sentences, with no markdown.

## GET /popular

This call returns the most-asked questions, most asked first:

```json
{
  "questions": [
    { "text": "What is Wealth Hardening?", "count": 12 },
    { "text": "How do engagements work?", "count": 7 }
  ]
}
```

The page shows the top 8. The more often a question is asked, the larger its bubble.

## Errors

| Status | When | What the visitor sees |
|---|---|---|
| `400` | The question is empty or over 2,000 characters | The failed message |
| `403` | The request did not come from acmewerx.com | The failed message |
| `429` | The visitor is over the question limit | "AI Help is busy right now. Please try again in a minute." |
| `5xx` | The provider or the API failed | The failed message |

The failed message is "Sorry, I could not answer that just now. Please try again in a moment."

## What the API does with each question

1. It checks that the request came from acmewerx.com, that the visitor is under the question limit, and that the question is 1 to 2,000 characters.
2. It builds the instructions from the text of the site's own pages: Home, Services, About Us and Join the Team. It uses the instructions from `ai-help.js` word for word. It reloads the page text whenever the site is deployed, so answers always match the live pages.
3. It sends the instructions, the earlier turns and the question to the provider ACMEWERX has set, in that provider's format (see the provider settings below).
4. It returns the provider's answer as `{ answer }`.
5. It files the question in the most-asked list, using the same matching as the preview (`matchPrompt` in `ai-help.js`). A question that is not about ACMEWERX is not counted. A question that asks the same thing as an existing one adds to that one's count. A new question is saved as a general question of eight words or fewer. The count is added in a single step, so no count is lost when two visitors ask at the same moment.

## Answer rules

The API answers only from the text of the site's pages. It never invents prices, people, clients, dates or facts. When the site doesn't cover something, the answer says so and points the visitor to info@acmewerx.com or to setting an appointment.

## Provider settings

ACMEWERX sets three things on the API: which provider to use, the model name, and one key per provider. Each provider takes the same three parts (instructions, earlier turns, question) in its own format:

| Provider | Address | How the key is sent | Instructions go in | Earlier turns and question go in | Answer is read from |
|---|---|---|---|---|---|
| Claude (Anthropic) | `POST https://api.anthropic.com/v1/messages` | `x-api-key` header, plus the required `anthropic-version` header | top-level `system` | `messages`, roles `user` and `assistant` | `content` blocks of type `text` |
| ChatGPT (OpenAI) | `POST https://api.openai.com/v1/responses` | `Authorization: Bearer` header | `instructions` | `input`, roles `user` and `assistant` | `output` message content of type `output_text` |
| Grok (xAI) | `POST https://api.x.ai/v1/chat/completions` | `Authorization: Bearer` header | a `system` message at the start of `messages` | `messages`, roles `user` and `assistant` | `choices[0].message.content` |
| Gemini (Google) | `POST https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent` | `x-goog-api-key` header | `systemInstruction` | `contents`, roles `user` and `model` (an `assistant` turn is sent as `model`) | `candidates[0].content.parts[].text` |

xAI's documentation now points new integrations to its Responses API, and keeps Chat Completions available. Check each model name against the provider's current model list when the provider is set.

## Keys

Keys live only on the API's server. They never go in `site-config.js`, the page, the browser or any request the browser can see. Each key is used only for the provider it belongs to.

## What the API keeps

For each most-asked question, the API keeps its wording and its count. It does not keep who asked, the visitor's own wording or the conversation.

## Starting counts

At launch, the preview's `faq` collection is exported from the artifact and loaded into the API as the starting counts.
