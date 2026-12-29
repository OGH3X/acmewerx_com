/*
 * ACMEWERX form core
 * Shared validation and sending for the account pages.
 *
 * Results are Either values (types.js):
 *   Right(value)   success: { ok: true,  value }
 *   Left(error)    failure: { ok: false, error }, a message the visitor can read
 *
 * Sending is a Task that always finishes with an Either, and the endpoint is
 * read from the site configuration through a Reader, so no page writes an
 * address into its own code.
 *
 * Functional pattern: validators and readers are pure. Sending (fetch) and
 * writing messages to the page are the effects, kept at the bottom.
 */

(function () {
  'use strict';

  const T = window.FlexTypes;
  const { Right, Left } = T.Either;

  // ---------- Pure validators ----------
  // Each takes (value, label) and returns an Either.

  const required = (value, label) =>
    String(value || '').trim() ? Right(String(value).trim()) : Left(`${label} is required.`);

  const email = (value, label) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim())
      ? Right(String(value).trim())
      : Left(`${label} needs a valid email address.`);

  const minLength = (length) => (value, label) =>
    String(value || '').length >= length
      ? Right(String(value))
      : Left(`${label} needs at least ${length} characters.`);

  // EIN: nine digits, written 12-3456789 or 123456789.
  const ein = (value, label) =>
    /^\d{2}-?\d{7}$/.test(String(value || '').trim())
      ? Right(String(value).trim())
      : Left(`${label} needs nine digits, written 12-3456789.`);

  const phone = (value, label) =>
    String(value || '').replace(/\D/g, '').length >= 10
      ? Right(String(value).trim())
      : Left(`${label} needs a full phone number.`);

  const optionalUrl = (value, label) => {
    const text = String(value || '').trim();
    return !text || /^(https?:\/\/)?[^\s.]+\.[^\s]{2,}$/.test(text)
      ? Right(text)
      : Left(`${label} needs a valid web address.`);
  };

  const checked = (value, label) =>
    value === true ? Right(true) : Left(`${label} must be checked to continue.`);

  // all :: [Validator] -> Validator
  // Runs validators in order and stops at the first failure.
  const all = (validators) => (value, label) =>
    validators.reduce((result, check) => (result.ok ? check(value, label) : result), Right(value));

  // ---------- Pure readers ----------

  // fieldValue :: HTMLElement -> (String | Boolean)
  const fieldValue = (field) => (field.type === 'checkbox' ? field.checked : field.value);

  // validateFields :: ([[HTMLElement, String, Validator]]) -> { values, errors }
  // Checks each field against its rule, collecting the values and every error.
  const validateFields = (rules) => rules.reduce((acc, [field, label, rule]) => {
    const result = rule(fieldValue(field), label);
    return result.ok
      ? { values: { ...acc.values, [field.name]: result.value }, errors: acc.errors }
      : { values: acc.values, errors: acc.errors.concat([[field, result.error]]) };
  }, { values: {}, errors: [] });

  // ---------- Effects ----------

  // showStatus :: (HTMLElement, String, String) -> Effect void
  // kind is 'error', 'success' or 'info'.
  const showStatus = (element, kind, message) => {
    element.textContent = message;
    element.dataset.kind = kind;
    element.hidden = !message;
  };

  // markErrors :: (HTMLFormElement, [[HTMLElement, String]]) -> Effect void
  const markErrors = (form, errors) => {
    Array.from(form.querySelectorAll('[aria-invalid]')).forEach((f) => f.removeAttribute('aria-invalid'));
    errors.forEach(([field]) => field.setAttribute('aria-invalid', 'true'));
    if (errors.length) {
      errors[0][0].focus();
    }
  };

  // submitJSON :: (String, Object) -> Task Either
  // Sends data to an endpoint when the task is forked. The task always finishes
  // with an Either; it never fails. An empty endpoint means the service is not
  // connected yet, and nothing is sent.
  const submitJSON = (endpoint, data) => (!endpoint
    ? T.Task.of(Left('This service is not connected yet. Please contact ACMEWERX at info@acmewerx.com.'))
    : T.Task.fromPromise(() => window.fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      credentials: 'include',
      body: JSON.stringify(data)
    })
      .then((response) => response.json()
        .catch(() => ({}))
        .then((body) => (response.ok && body.ok !== false
          ? Right(body)
          : Left(body.message || 'Something went wrong. Please try again.'))))
      .catch(() => Left('We could not reach the server. Check your connection and try again.'))));

  // sendTo :: (Config -> String) -> Object -> Reader Config (Task Either)
  // Describes sending data to the endpoint the site configuration names.
  // Run it with the configuration, then fork the task.
  const sendTo = (pickEndpoint) => (data) =>
    T.Reader.ask.map((config) => submitJSON(pickEndpoint(config), data));

  // find :: (ParentNode, String) -> Maybe Element
  const find = (root, selector) => T.Maybe.fromNullable(root.querySelector(selector));

  // setBusy :: (HTMLButtonElement, Boolean) -> Effect void
  const setBusy = (button, busy) => {
    button.disabled = busy;
    button.setAttribute('aria-busy', String(busy));
  };

  const AcmewerxForms = Object.freeze({
    Right,
    Left,
    rules: Object.freeze({ required, email, minLength, ein, phone, optionalUrl, checked, all }),
    fieldValue,
    validateFields,
    showStatus,
    markErrors,
    submitJSON,
    sendTo,
    find,
    setBusy
  });

  if (typeof window !== 'undefined') {
    window.AcmewerxForms = AcmewerxForms;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = AcmewerxForms;
  }
}());
