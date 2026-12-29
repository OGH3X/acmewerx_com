/*
 * ACMEWERX Reset Password
 * Sends the client's email to the reset service set in site-config.js
 * (accounts.resetEndpoint), which emails the reset link.
 *
 * The success message is the same whether or not the email has an account,
 * so the page never reveals who is a client.
 */

(function () {
  'use strict';

  const F = window.AcmewerxForms;
  const CONFIG = window.AcmewerxSiteConfig;

  // ---------- Pure functions ----------

  // resetRules :: HTMLFormElement -> [[Field, Label, Validator]]
  const resetRules = (form) => [
    [form.elements.email, 'Email', F.rules.all([F.rules.required, F.rules.email])]
  ];

  // SENT_MESSAGE :: String
  const SENT_MESSAGE = 'If that email belongs to an ACMEWERX client, a reset link is on its way. Check your inbox.';

  // ---------- Effects ----------

  // handleSubmit :: HTMLFormElement -> Event -> Effect void
  const handleSubmit = (form) => (event) => {
    event.preventDefault();
    const status = form.querySelector('.c-form__status');
    const button = form.querySelector('[type="submit"]');
    const checked = F.validateFields(resetRules(form));
    F.markErrors(form, checked.errors);

    if (checked.errors.length) {
      F.showStatus(status, 'error', checked.errors[0][1]);
      return;
    }

    F.setBusy(button, true);
    F.showStatus(status, 'info', 'Sending…');
    F.sendTo((config) => config.accounts.resetEndpoint)(checked.values).run(CONFIG).fork(() => undefined, (result) => {
      F.setBusy(button, false);
      F.showStatus(status, result.ok ? 'success' : 'error', result.ok ? SENT_MESSAGE : result.error);
    });
  };

  // init :: () -> Effect void
  // A page without the form does nothing (Maybe: Nothing).
  const init = () => {
    F.find(document, '#reset-form').map((form) => form.addEventListener('submit', handleSubmit(form)));
  };

  if (typeof window !== 'undefined') {
    window.AcmewerxResetPassword = Object.freeze({ init, resetRules });
    document.addEventListener('DOMContentLoaded', init);
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Object.freeze({ resetRules });
  }
}());
