/*
 * ACMEWERX Sign Up (invitation-only onboarding)
 *
 *   Step 1  Invitation    the token from the invitation (filled in from the
 *                         invitation link's ?token=), verified with
 *                         accounts.inviteVerifyEndpoint before the visitor goes on;
 *                         an invited email the service returns is filled in and locked
 *   Step 2  Your Details  identity (KYC)
 *   Step 3  Company       business (KYB)
 *   Step 4  Review        what was entered, the confirmation, Terms of Use, Create Account
 *
 * The finished record goes to accounts.signUpEndpoint (site-config.js). Once
 * the request is in, the card shows the confirmation and a Sign In button.
 * Without JavaScript, all four steps show as one form.
 *
 * Functional pattern: the rules for each step, the review text and the record
 * sent are pure functions of the form's values. Moving between steps,
 * messages and sending are the effects, driven from a single state cell.
 */

(function () {
  'use strict';

  const F = window.AcmewerxForms;
  const CONFIG = window.AcmewerxSiteConfig;
  const R = F.rules;

  // The message shown whenever an invitation token is not accepted.
  const INVALID_TOKEN = 'Invalid token. Please contact ACMEWERX at info@acmewerx.com.';

  // ---------- Pure functions ----------

  // stepRules :: (HTMLFormElement, Number) -> [[Field, Label, Validator]]
  const stepRules = (form, step) => {
    const f = form.elements;
    return [
      [[f.token, 'Invitation Token', R.all([R.required, R.minLength(6)])]],
      [
        [f['full-name'], 'Full Name', R.required],
        [f.title, 'Title', R.required],
        [f.email, 'Email', R.all([R.required, R.email])],
        [f.phone, 'Phone', R.all([R.required, R.phone])],
        [f.password, 'Password', R.minLength(12)]
      ],
      [
        [f['legal-name'], 'Legal Company Name', R.required],
        [f.entity, 'Entity Type', R.required],
        [f.ein, 'EIN', R.all([R.required, R.ein])],
        [f.state, 'State of Formation', R.required],
        [f.website, 'Website', R.optionalUrl],
        [f.address, 'Business Address', R.required]
      ],
      [
        [f.confirm, 'The confirmation', R.checked],
        [f.terms, 'The Terms of Use', R.checked]
      ]
    ][step];
  };

  // reviewText :: Object -> { token, details, company }
  // What the Review step shows. The token and password are never shown.
  const reviewText = (v) => Object.freeze({
    token: v.token ? 'Entered' : 'Not entered',
    details: [v['full-name'], v.title, v.email, v.phone].filter(Boolean).join(' · ') || 'Not entered',
    company: [v['legal-name'], v.entity, v.ein, v.state, v.website, v.address].filter(Boolean).join(' · ') || 'Not entered'
  });

  // signUpRecord :: Object -> Object
  // The record sent to the sign-up service.
  const signUpRecord = (v) => Object.freeze({
    invitationToken: v.token,
    person: Object.freeze({
      fullName: v['full-name'],
      title: v.title,
      email: v.email,
      phone: v.phone
    }),
    password: v.password,
    company: Object.freeze({
      legalName: v['legal-name'],
      entityType: v.entity,
      ein: v.ein,
      stateOfFormation: v.state,
      website: v.website || '',
      address: v.address
    }),
    confirmed: v.confirm === true,
    termsAccepted: v.terms === true
  });

  // tokenFromLink :: String -> String
  // The invitation link carries the token as ?token=…; opening it fills step 1.
  const tokenFromLink = (search) => new URLSearchParams(search).get('token') || '';

  // allValues :: HTMLFormElement -> Object
  const allValues = (form) => [0, 1, 2, 3]
    .map((step) => F.validateFields(stepRules(form, step)).values)
    .reduce((acc, values) => ({ ...acc, ...values }), {});

  // ---------- Effects ----------

  // showStep :: (Elements, Number) -> Effect void
  const showStep = (el, step) => {
    el.steps.forEach((fs, i) => fs.classList.toggle('c-onboard__step--current', i === step));
    el.stepper.forEach((item, i) => {
      item.classList.toggle('c-stepper__item--current', i === step);
      item.classList.toggle('c-stepper__item--done', i < step);
      item.querySelector('.c-stepper__dot').textContent = i < step ? '✓' : String(i + 1);
      if (i === step) {
        item.setAttribute('aria-current', 'step');
      } else {
        item.removeAttribute('aria-current');
      }
    });
    el.form.classList.toggle('c-onboard--first', step === 0);
    el.form.classList.toggle('c-onboard--last', step === el.steps.length - 1);
    el.intro.textContent = el.steps[step].dataset.intro;
    F.showStatus(el.status, 'info', '');
    const first = el.steps[step].querySelector('input, select');
    if (first) {
      first.focus();
    }
  };

  // fillReview :: (Elements, Object) -> Effect void
  const fillReview = (el, values) => {
    const text = reviewText(values);
    el.form.querySelectorAll('[data-review-for]').forEach((dd) => {
      dd.textContent = text[dd.dataset.reviewFor];
    });
  };

  // fillFromInvitation :: (Elements, Object) -> Effect void
  // When the invitation service returns the invited email, it is filled in
  // and locked, as on Concord.
  const fillFromInvitation = (el, invitation) => {
    if (!invitation || !invitation.email) {
      return;
    }
    el.form.elements.email.value = invitation.email;
    el.form.elements.email.readOnly = true;
    el.emailHelp.hidden = false;
  };

  // showCreated :: Elements -> Effect void
  // The account request is in: every step shows done, the form gives way to
  // the confirmation and a Sign In button, as on Concord.
  const showCreated = (el) => {
    el.stepper.forEach((item) => {
      item.classList.remove('c-stepper__item--current');
      item.classList.add('c-stepper__item--done');
      item.removeAttribute('aria-current');
      item.querySelector('.c-stepper__dot').textContent = '✓';
    });
    el.intro.textContent = 'Your account request is in.';
    el.form.hidden = true;
    el.done.hidden = false;
    el.done.querySelector('a').focus();
  };

  // checkStep :: (Elements, Number) -> Either
  const checkStep = (el, step) => {
    const checked = F.validateFields(stepRules(el.form, step));
    F.markErrors(el.steps[step], checked.errors);
    if (checked.errors.length) {
      F.showStatus(el.status, 'error', checked.errors[0][1]);
      return F.Left(checked.errors[0][1]);
    }
    return F.Right(checked.values);
  };

  // init :: () -> Effect void
  const init = () => {
    const form = document.getElementById('signup-form');
    if (!form) {
      return;
    }

    const el = Object.freeze({
      form,
      steps: Array.from(form.querySelectorAll('[data-step]')),
      stepper: Array.from(document.querySelectorAll('[data-stepper-item]')),
      intro: document.querySelector('[data-step-intro]'),
      status: form.querySelector('.c-form__status'),
      next: form.querySelector('[data-step-next]'),
      back: form.querySelector('[data-step-back]'),
      submit: form.querySelector('[data-step-submit]'),
      done: document.querySelector('[data-signup-done]'),
      emailHelp: document.querySelector('[data-email-help]')
    });

    // currentStep :: () -> Number
    // The step that is showing, read from the form itself. Nothing is stored:
    // the page is the only record of where the visitor is.
    const currentStep = () => Math.max(0, el.steps.findIndex((fieldset) => fieldset.classList.contains('c-onboard__step--current')));

    // goTo :: Number -> Effect void
    const goTo = (step) => {
      if (step === el.steps.length - 1) {
        fillReview(el, allValues(form));
      }
      showStep(el, step);
    };

    form.classList.add('c-onboard--stepped');
    form.elements.token.value = form.elements.token.value || tokenFromLink(window.location.search);
    goTo(0);

    el.next.addEventListener('click', () => {
      const step = currentStep();
      const result = checkStep(el, step);
      if (!result.ok) {
        if (step === 0) {
          F.showStatus(el.status, 'error', INVALID_TOKEN);
        }
        return;
      }
      if (step !== 0) {
        goTo(step + 1);
        return;
      }
      // Step 1: the invitation token must be verified before going on. Until the
      // service is set, no token can be verified.
      if (!CONFIG.accounts.inviteVerifyEndpoint) {
        F.markErrors(el.steps[0], [[form.elements.token, INVALID_TOKEN]]);
        F.showStatus(el.status, 'error', INVALID_TOKEN);
        return;
      }
      F.setBusy(el.next, true);
      F.showStatus(el.status, 'info', 'Checking your invitation…');
      F.sendTo((config) => config.accounts.inviteVerifyEndpoint)({ token: result.value.token }).run(CONFIG).fork(() => undefined, (verified) => {
        F.setBusy(el.next, false);
        if (verified.ok) {
          fillFromInvitation(el, verified.value);
          goTo(1);
        } else {
          F.markErrors(el.steps[0], [[form.elements.token, INVALID_TOKEN]]);
          F.showStatus(el.status, 'error', INVALID_TOKEN);
        }
      });
    });

    el.back.addEventListener('click', () => goTo(Math.max(0, currentStep() - 1)));

    // Enter in a field moves to the next step instead of submitting early.
    form.addEventListener('keydown', (event) => {
      const last = currentStep() === el.steps.length - 1;
      if (event.key === 'Enter' && event.target.tagName === 'INPUT' && event.target.type !== 'checkbox' && !last) {
        event.preventDefault();
        el.next.click();
      }
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const firstBad = [0, 1, 2, 3].find((step) => F.validateFields(stepRules(form, step)).errors.length);
      if (firstBad !== undefined) {
        goTo(firstBad);
        checkStep(el, firstBad);
        return;
      }
      F.setBusy(el.submit, true);
      F.showStatus(el.status, 'info', 'Creating your account…');
      F.sendTo((config) => config.accounts.signUpEndpoint)(signUpRecord(allValues(form))).run(CONFIG).fork(() => undefined, (result) => {
        F.setBusy(el.submit, false);
        if (result.ok) {
          F.showStatus(el.status, 'info', '');
          showCreated(el);
          if (result.value.redirect) {
            window.location.assign(result.value.redirect);
          }
        } else {
          F.showStatus(el.status, 'error', result.error);
        }
      });
    });
  };

  if (typeof window !== 'undefined') {
    window.AcmewerxSignUp = Object.freeze({ init, stepRules, reviewText, signUpRecord, tokenFromLink });
    document.addEventListener('DOMContentLoaded', init);
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Object.freeze({ reviewText, signUpRecord, tokenFromLink });
  }
}());
