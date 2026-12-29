/*
 * ACMEWERX Client Login
 * Checks the email and password, sends them to the login service set in
 * site-config.js (accounts.loginEndpoint), and opens the client portal.
 *
 * The eye button shows or hides the password, as on Concord's Sign In.
 *
 * Functional pattern: the rules are data; validation and eyeState are pure
 * (form-core.js); sending, messages, the redirect and the password toggle are
 * the effects.
 */

(function () {
  'use strict';

  const F = window.AcmewerxForms;
  const CONFIG = window.AcmewerxSiteConfig;

  // The message shown whenever sign-in does not succeed.
  const LOGIN_FAILED = 'Username or Password is invalid. Please contact ACMEWERX at info@acmewerx.com.';

  // Eye icon paths for the show/hide password button (same as Concord).
  const EYE = Object.freeze({
    show: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    hide: 'M3 3l18 18M10.6 5.1A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.9 8.3 2 12 2 12s3.6 7 10 7a10 10 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2'
  });

  // ---------- Pure functions ----------

  // eyeState :: Boolean -> { type, label, pressed, path }
  // What the password field and its button show, given whether the password is visible.
  const eyeState = (visible) => Object.freeze({
    type: visible ? 'text' : 'password',
    label: visible ? 'Hide password' : 'Show password',
    pressed: String(visible),
    path: visible ? EYE.hide : EYE.show
  });

  // loginRules :: HTMLFormElement -> [[Field, Label, Validator]]
  const loginRules = (form) => [
    [form.elements.email, 'Email', F.rules.all([F.rules.required, F.rules.email])],
    [form.elements.password, 'Password', F.rules.required]
  ];

  // destination :: (Object, String) -> String
  // Where to go after signing in: the service's redirect, else the portal.
  const destination = (body, portalUrl) => body.redirect || portalUrl || '/';

  // ---------- Effects ----------

  // handleSubmit :: HTMLFormElement -> Event -> Effect void
  const handleSubmit = (form) => (event) => {
    event.preventDefault();
    const status = form.querySelector('.c-form__status');
    const button = form.querySelector('[type="submit"]');
    const checked = F.validateFields(loginRules(form));
    F.markErrors(form, checked.errors);

    if (checked.errors.length) {
      F.showStatus(status, 'error', checked.errors[0][1]);
      return;
    }

    F.setBusy(button, true);
    F.showStatus(status, 'info', 'Signing in…');
    F.sendTo((config) => config.accounts.loginEndpoint)(checked.values).run(CONFIG).fork(() => undefined, (result) => {
      F.setBusy(button, false);
      if (result.ok) {
        F.showStatus(status, 'success', 'Signed in. Opening your portal…');
        window.location.assign(destination(result.value, CONFIG.accounts.portalUrl));
      } else {
        form.elements.password.value = '';
        F.showStatus(status, 'error', LOGIN_FAILED);
      }
    });
  };

  // togglePassword :: (HTMLInputElement, HTMLButtonElement) -> Event -> Effect void
  const togglePassword = (input, button) => () => {
    const state = eyeState(input.type === 'password');
    input.type = state.type;
    button.setAttribute('aria-label', state.label);
    button.setAttribute('aria-pressed', state.pressed);
    button.querySelector('[data-pw-icon]').setAttribute('d', state.path);
  };

  // init :: () -> Effect void
  // A page without the form does nothing (Maybe: Nothing).
  const init = () => {
    F.find(document, '#login-form').map((form) => {
      form.addEventListener('submit', handleSubmit(form));
      return F.find(form, '[data-pw-toggle]')
        .map((eye) => eye.addEventListener('click', togglePassword(form.elements.password, eye)));
    });
  };

  if (typeof window !== 'undefined') {
    window.AcmewerxClientLogin = Object.freeze({ init, loginRules, destination, eyeState });
    document.addEventListener('DOMContentLoaded', init);
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Object.freeze({ loginRules, destination, eyeState });
  }
}());
