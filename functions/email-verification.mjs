export function accountEmail(value) {
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (email.length > 254 || !/^[-a-z0-9.!#$%&'*+/=?^_`{|}~]+@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(email)) return "";
  const domain = email.split("@")[1];
  return /(?:^|\.)(?:example\.(?:com|org|net)|invalid|test|localhost|local|example|mailinator\.com|yopmail\.com|guerrillamail\.com|10minutemail\.com)$/.test(domain) ? "" : email;
}

export async function emailProof(env, email, scope, body, store) {
  const digest = async code => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify([scope, email, code])))), b => b.toString(16).padStart(2, "0")).join("");
  const key = JSON.stringify([scope, email]);
  if (body.code !== undefined) {
    const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
    if (/^[A-F0-9]{12}$/.test(code) && await store.consume(key, await digest(code))) return null;
    return { status: 400, error: "That code is incorrect or expired. Check the latest email or request another code." };
  }
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) return { status: 503, error: "Email verification is currently unavailable." };
  const code = Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(16).padStart(2, "0")).join("").toUpperCase();
  const hash = await digest(code);
  if (!await store.save(key, hash)) return { status: 429, error: "Please wait one minute before requesting another code." };
  try {
    const result = await fetch("https://api.resend.com/emails", { method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: env.EMAIL_FROM, to: [email], subject: "Verify your TREKKING email", text: `Your TREKKING verification code is ${code}. It expires in 10 minutes. Enter it only if you requested it.` }),
      signal: AbortSignal.timeout(15000)
    });
    if (!result.ok) throw new Error("delivery_failed");
  } catch {
    await store.consume(key, hash);
    return { status: 503, error: "We couldn’t send the verification email. Check the address and try again." };
  }
  return { status: 202, verificationRequired: true };
}
