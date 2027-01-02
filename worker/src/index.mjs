const jsonHeaders = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "Vary": "Origin",
};

const fallbackLimits = new Map();

function fallbackLimit(ip) {
  const now = Date.now();
  const entry = fallbackLimits.get(ip);
  if (!entry || now >= entry.resetAt) {
    fallbackLimits.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 5) return false;
  entry.count += 1;
  return true;
}

function jsonResponse(body, status, origin, allowedOrigin) {
  const headers = new Headers(jsonHeaders);
  if (origin === allowedOrigin) {
    headers.set("Access-Control-Allow-Origin", allowedOrigin);
    headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
    headers.set("Access-Control-Allow-Headers", "Content-Type");
    headers.set("Access-Control-Max-Age", "600");
  }
  return new Response(JSON.stringify(body), { status, headers });
}

function validEmail(value) {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

async function verifyTurnstile(token, ip, env) {
  const payload = new URLSearchParams({
    secret: env.TURNSTILE_SECRET_KEY,
    response: token,
  });
  if (ip) payload.set("remoteip", ip);

  const response = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: payload,
    },
  );
  if (!response.ok) return false;

  const result = await response.json();
  return (
    result.success === true &&
    result.hostname === env.ALLOWED_HOSTNAME &&
    result.action === "contact"
  );
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    const allowedOrigin = env.ALLOWED_ORIGIN;
    const respond = (body, status) =>
      jsonResponse(body, status, origin, allowedOrigin);

    if (!allowedOrigin || !env.ALLOWED_HOSTNAME) {
      return respond({ success: false, message: "Missing Worker configuration." }, 503);
    }

    if (origin !== allowedOrigin) {
      return respond({ success: false, message: "Forbidden." }, 403);
    }

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": allowedOrigin,
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Max-Age": "600",
          "Vary": "Origin",
        },
      });
    }

    if (request.method !== "POST") {
      return respond({ success: false, message: "Method not allowed." }, 405);
    }

    if (
      !env.WEB3FORMS_ACCESS_KEY
    ) {
      return respond({ success: false, message: "Missing Web3Forms secret." }, 503);
    }

    if (!env.TURNSTILE_SECRET_KEY) {
      return respond({ success: false, message: "Missing Turnstile secret." }, 503);
    }

    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    let limitResult;
    if (env.CONTACT_RATE_LIMITER) {
      try {
        limitResult = await env.CONTACT_RATE_LIMITER.limit({ key: ip });
      } catch {
        limitResult = { success: fallbackLimit(ip) };
      }
    } else {
      limitResult = { success: fallbackLimit(ip) };
    }
    if (!limitResult.success) {
      return respond({ success: false, message: "Too many requests." }, 429);
    }

    if (!request.headers.get("Content-Type")?.startsWith("application/json")) {
      return respond({ success: false, message: "Invalid request." }, 415);
    }

    const bodyBuffer = await request.arrayBuffer();
    if (bodyBuffer.byteLength > 10_000) {
      return respond({ success: false, message: "Request too large." }, 413);
    }

    let body;
    try {
      body = JSON.parse(new TextDecoder().decode(bodyBuffer));
    } catch {
      return respond({ success: false, message: "Invalid request." }, 400);
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return respond({ success: false, message: "Invalid request." }, 400);
    }

    if (typeof body.website === "string" && body.website.trim()) {
      return respond({ success: true }, 200);
    }

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const message = typeof body.message === "string" ? body.message.trim() : "";
    const token =
      typeof body.turnstileToken === "string" ? body.turnstileToken : "";

    if (
      !name ||
      name.length > 120 ||
      !validEmail(email) ||
      !message ||
      message.length > 5_000 ||
      !token ||
      token.length > 2_048
    ) {
      return respond({ success: false, message: "Invalid form fields." }, 400);
    }

    try {
      if (!(await verifyTurnstile(token, ip, env))) {
        return respond({ success: false, message: "Verification failed." }, 400);
      }

      const upstreamResponse = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          access_key: env.WEB3FORMS_ACCESS_KEY,
          subject: "Message via le portfolio",
          name,
          email,
          message,
        }),
      });
      const upstream = await upstreamResponse.json();
      if (!upstreamResponse.ok || upstream.success !== true) {
        return respond({ success: false, message: "Message delivery failed." }, 502);
      }

      return respond({ success: true }, 200);
    } catch {
      return respond({ success: false, message: "Message delivery failed." }, 502);
    }
  },
};
