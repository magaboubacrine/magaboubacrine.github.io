import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";

const source = readFileSync(new URL("../../script.js", import.meta.url), "utf8");
const contactCode = source.slice(
  source.indexOf('const contactForm = document.querySelector("#contact-form");'),
  source.indexOf("\nif (languageToggle)", source.indexOf('const contactForm = document.querySelector("#contact-form");')),
);

function setup(fetch) {
  const fields = {
    "#contact-name": { value: "Alice" },
    "#contact-email": { value: "alice@example.test" },
    "#contact-message": { value: "Bonjour" },
    "#contact-website": { value: "" },
    '[name="h-captcha-response"]': { value: "" },
  };
  const button = { disabled: false };
  const status = { textContent: "" };
  let submit;
  let resets = 0;
  class Form {
    dataset = { accessKey: "test-key" };
    hidden = true;
    querySelector(selector) {
      return selector === 'button[type="submit"]' ? button : fields[selector];
    }
    reportValidity() { return true; }
    reset() {}
    addEventListener(name, callback) { if (name === "submit") submit = callback; }
  }
  const form = new Form();
  const document = {
    documentElement: { lang: "fr" },
    querySelector: (selector) => selector === "#contact-form" ? form : status,
    createElement: () => ({}),
    head: { append() {} },
  };
  const window = {
    addEventListener() {},
    setTimeout,
    clearTimeout,
    hcaptcha: { reset() { resets++; fields['[name="h-captcha-response"]'].value = ""; } },
  };
  vm.runInNewContext(contactCode, {
    document, window, HTMLFormElement: Form, translations: {}, fetch,
    AbortController, DOMException, console,
  });
  return { fields, button, status, form, submit: () => submit({ preventDefault() {} }), resets: () => resets };
}

test("requires hCaptcha before sending", async () => {
  let calls = 0;
  const ui = setup(() => { calls++; });
  await ui.submit();
  assert.equal(calls, 0);
  assert.match(ui.status.textContent, /compléter la vérification/);
});

test("sends the hCaptcha token and resets the widget after success", async () => {
  let payload;
  const ui = setup(async (url, options) => {
    assert.equal(url, "https://api.web3forms.com/submit");
    payload = JSON.parse(options.body);
    return { status: 200, ok: true, json: async () => ({ success: true }) };
  });
  ui.fields['[name="h-captcha-response"]'].value = "verified-token";
  await ui.submit();
  assert.equal(payload["h-captcha-response"], "verified-token");
  assert.equal(ui.resets(), 1);
  assert.match(ui.status.textContent, /bien été envoyé/);
  assert.equal(ui.button.disabled, false);
});

test("resets the widget after rejection and permits a retry", async () => {
  const ui = setup(async () => ({
    status: 400, ok: false, json: async () => ({ success: false }),
  }));
  ui.fields['[name="h-captcha-response"]'].value = "expired-token";
  await ui.submit();
  assert.equal(ui.resets(), 1);
  assert.match(ui.status.textContent, /envoi a échoué/);
  assert.equal(ui.button.disabled, false);
  await ui.submit();
  assert.match(ui.status.textContent, /compléter la vérification/);
});
