const resendDelay = 60_000;
const sendWindow = 60 * 60_000;
const codeLifetime = 10 * 60_000;
const internationalPhone = /^\+[1-9]\d{7,14}$/;

export class PhoneVerificationError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function phoneVerificationReady(env) {
  return /^VA[0-9a-f]{32}$/i.test(env.TWILIO_VERIFY_SERVICE_SID || "")
    && /^SK[0-9a-f]{32}$/i.test(env.TWILIO_API_KEY_SID || "")
    && Boolean(env.TWILIO_API_KEY_SECRET);
}

function phoneNumber(value) {
  const phone = typeof value === "string" && value.length <= 40 ? value.trim().replace(/[ ().-]/g, "") : "";
  if (!internationalPhone.test(phone)) {
    throw new PhoneVerificationError(400, "Enter your mobile number with its country code, starting with +.");
  }
  return phone;
}

async function callVerify(env, resource, fields) {
  const url = `https://verify.twilio.com/v2/Services/${env.TWILIO_VERIFY_SERVICE_SID}/${resource}`;
  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Basic ${btoa(`${env.TWILIO_API_KEY_SID}:${env.TWILIO_API_KEY_SECRET}`)}`,
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: new URLSearchParams(fields),
      redirect: "manual",
      signal: AbortSignal.timeout(10_000)
    });
  } catch (error) {
    const code = error.cause?.code;
    const reason = typeof code === "string" && /^[A-Z_]{2,40}$/.test(code) ? code : error.name === "TimeoutError" ? "timeout" : "connection error";
    console.warn(`Twilio Verify ${resource} could not connect: ${reason}`);
    throw new PhoneVerificationError(503, "The server could not reach the text message service. Please try again.");
  }
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    const code = Number.isInteger(result?.code) ? result.code : "unknown";
    console.warn(`Twilio Verify ${resource} failed with HTTP ${response.status} (code ${code})`);
  }
  if (response.status === 429 || [60202, 60203, 60410].includes(result?.code)) {
    throw new PhoneVerificationError(429, "Too many verification attempts. Wait before requesting another code.");
  }
  if (resource === "VerificationCheck" && response.status === 404) {
    throw new PhoneVerificationError(410, "This code is no longer active. Request a new text message.");
  }
  if (resource === "Verifications" && result?.code === 21608) {
    throw new PhoneVerificationError(400, "This number needs to be verified in Twilio before it can receive a test code.");
  }
  if (resource === "Verifications" && response.status === 400) {
    throw new PhoneVerificationError(400, "A text message could not be sent to this number. Check the number and country code.");
  }
  if (!response.ok || !result) {
    throw new PhoneVerificationError(503, "Text verification is temporarily unavailable. Please try again.");
  }
  return result;
}

export async function sendPhoneCode(env, body, updateProfile, allowSend) {
  const phone = phoneNumber(body.phone);
  const id = crypto.randomUUID();
  await updateProfile(profile => {
    const now = Date.now();
    if (profile.phone === phone) throw new PhoneVerificationError(409, "This number is already verified.");
    if (now - (profile.lastSentAt || 0) < resendDelay) {
      throw new PhoneVerificationError(429, "Wait one minute before requesting another text message.");
    }
    if (now - (profile.sendWindowStartedAt || 0) >= sendWindow) {
      profile.sendWindowStartedAt = now;
      profile.sentInWindow = 0;
    }
    if (profile.sentInWindow >= 5) {
      throw new PhoneVerificationError(429, "You’ve reached the hourly text message limit. Try again later.");
    }
    profile.sentInWindow += 1;
    profile.lastSentAt = now;
    profile.pending = { id, attempts: 0, expiresAt: now + codeLifetime };
  });
  if (!await allowSend(phone)) {
    throw new PhoneVerificationError(429, "Too many text messages have been requested. Try again later.");
  }
  const verification = await callVerify(env, "Verifications", { To: phone, Channel: "sms" });
  if (verification.status !== "pending" || verification.to !== phone || !/^VE[0-9a-f]{32}$/i.test(verification.sid || "")) {
    throw new PhoneVerificationError(503, "The text message could not be started. Please try again.");
  }
  await updateProfile(profile => {
    if (profile.pending?.id !== id) throw new PhoneVerificationError(409, "Use your latest verification request.");
    profile.pending.sid = verification.sid;
  });
  return { challengeId: id, resendAfterSeconds: resendDelay / 1000 };
}

export async function verifyPhoneCode(env, body, updateProfile) {
  const code = typeof body.code === "string" ? body.code.trim() : "";
  if (!/^\d{4,10}$/.test(code)) throw new PhoneVerificationError(400, "Enter the verification code from your text message.");
  const profile = await updateProfile(current => {
    const pending = current.pending;
    if (!pending?.sid || pending.id !== body.challengeId || pending.expiresAt <= Date.now()) {
      throw new PhoneVerificationError(410, "This code is no longer active. Request a new text message.");
    }
    if (pending.attempts >= 5) throw new PhoneVerificationError(429, "Too many code attempts. Request a new text message.");
    pending.attempts += 1;
  });
  const pending = profile.pending;
  const verified = await callVerify(env, "VerificationCheck", { VerificationSid: pending.sid, Code: code });
  if (verified.status !== "approved" || !internationalPhone.test(verified.to || "")) {
    throw new PhoneVerificationError(400, "That code could not be verified. Check the text message and try again.");
  }
  const updated = await updateProfile(current => {
    if (current.pending?.id !== pending.id || current.pending.expiresAt <= Date.now()) {
      throw new PhoneVerificationError(410, "This code is no longer active. Request a new text message.");
    }
    current.phone = verified.to;
    delete current.pending;
  });
  return { phone: updated.phone };
}
