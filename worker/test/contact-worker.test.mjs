import test from "node:test";
import assert from "node:assert/strict";
import contactWorker from "../src/index.mjs";

const origin = "https://magaboubacrine.github.io";

function makeEnv(overrides = {}) {
  return {
    ALLOWED_ORIGIN: origin,
    ALLOWED_HOSTNAME: "magaboubacrine.github.io",
    WEB3FORMS_ACCESS_KEY: "test-upstream-key",
    TURNSTILE_SECRET_KEY: "test-turnstile-secret",
    CONTACT_RATE_LIMITER: { limit: async () => ({ success: true }) },
    ...overrides,
  };
}

function request(body, options = {}) {
  return new Request("https://portfolio-contact.example.workers.dev", {
    method: options.method || "POST",
    headers: {
      Origin: options.origin || origin,
      "Content-Type": options.contentType || "application/json",
      "CF-Connecting-IP": "192.0.2.1",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

const validBody = {
  name: "A Visitor",
  email: "visitor@example.net",
  message: "A short message",
  turnstileToken: "valid-token",
  website: "",
};

test("rejects requests from non-portfolio origins", async () => {
  const response = await contactWorker.fetch(
    request(validBody, { origin: "https://attacker.example" }),
    makeEnv(),
  );
  assert.equal(response.status, 403);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), null);
});

test("answers valid CORS preflight requests", async () => {
  const response = await contactWorker.fetch(
    request(undefined, { method: "OPTIONS" }),
    makeEnv(),
  );
  assert.equal(response.status, 204);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), origin);
});

test("fails closed if an upstream secret is not configured", async () => {
  const response = await contactWorker.fetch(
    request(validBody),
    makeEnv({ WEB3FORMS_ACCESS_KEY: "" }),
  );
  assert.equal(response.status, 503);
  assert.equal((await response.json()).message, "Missing Web3Forms secret.");
});

test("uses a fallback limiter when the Cloudflare binding is absent", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (String(url).includes("siteverify")) {
      return Response.json({
        success: true,
        hostname: "magaboubacrine.github.io",
        action: "contact",
      });
    }
    return Response.json({ success: true });
  };
  try {
    const response = await contactWorker.fetch(
      request(validBody),
      makeEnv({ CONTACT_RATE_LIMITER: undefined }),
    );
    assert.equal(response.status, 200);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("rate-limits repeated submissions", async () => {
  const response = await contactWorker.fetch(
    request(validBody),
    makeEnv({ CONTACT_RATE_LIMITER: { limit: async () => ({ success: false }) } }),
  );
  assert.equal(response.status, 429);
});

test("rejects invalid form fields before contacting providers", async () => {
  const response = await contactWorker.fetch(
    request({ ...validBody, email: "not-an-email" }),
    makeEnv(),
  );
  assert.equal(response.status, 400);
});

test("does not forward honeypot submissions", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new Error("Upstream should not be called.");
  };
  try {
    const response = await contactWorker.fetch(
      request({ ...validBody, website: "filled by a bot" }),
      makeEnv(),
    );
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { success: true });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("validates Turnstile and forwards only the intended fields", async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url, options) => {
    requests.push({ url: String(url), options });
    if (String(url).includes("siteverify")) {
      return Response.json({
        success: true,
        hostname: "magaboubacrine.github.io",
        action: "contact",
      });
    }
    return Response.json({ success: true });
  };

  try {
    const response = await contactWorker.fetch(request(validBody), makeEnv());
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { success: true });
    assert.equal(requests.length, 2);
    const forwarded = JSON.parse(requests[1].options.body);
    assert.equal(forwarded.access_key, "test-upstream-key");
    assert.equal(forwarded.email, validBody.email);
    assert.equal("turnstileToken" in forwarded, false);
    assert.equal("website" in forwarded, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
