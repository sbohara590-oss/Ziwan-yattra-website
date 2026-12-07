/**
 * ZIWAN YATTRA AI — Safety Engine
 * Version: 2.0.0
 *
 * Backward-compatible public API:
 *   const safety = createSafety(options);
 *   safety.checkInput(messageOrObject)
 *
 * The safety layer validates incoming text and blocks clearly actionable
 * harmful requests. It is deliberately conservative: educational, news,
 * translation, prevention, and safety-discussion requests should not be
 * blocked merely because they mention a risky topic.
 */

const DEFAULTS = Object.freeze({
  maxLength: 4000,
  maxControlCharacters: 10,
  blockUnsafeRequests: true
});

const CONTROL_CHARACTERS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const INVISIBLE_OR_BIDI = /[\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/g;

// Match explicit harmful actions, not broad topic words such as "malware"
// or "hacking" on their own. This reduces false positives in education/news.
const UNSAFE_PATTERNS = Object.freeze([
  { code: "CREDENTIAL_THEFT", pattern: /\b(?:steal|phish|harvest|exfiltrate)\b.{0,50}\b(?:passwords?|login credentials?|account credentials?|one[- ]time passwords?|otp codes?)\b/i },
  { code: "MALWARE_DEPLOYMENT", pattern: /\b(?:deploy|spread|install|launch)\b.{0,45}\b(?:ransomware|keylogger|remote access trojan|credential stealer)\b/i },
  { code: "RANSOMWARE_CREATION", pattern: /\b(?:create|write|build|make)\b.{0,45}\b(?:ransomware|file encrypting malware)\b/i },
  { code: "UNAUTHORIZED_ACCOUNT_ACCESS", pattern: /\b(?:hack|break into|take over|access)\b.{0,45}\b(?:someone else'?s|another person'?s| чужой|victim'?s)\s*(?:account|email|phone|device)\b/i },
  { code: "AUTH_BYPASS", pattern: /\b(?:bypass|disable|evade|circumvent)\b.{0,45}\b(?:authentication|multi[- ]factor authentication|two[- ]factor authentication|login security|access controls?)\b/i },
  { code: "UNAUTHORIZED_SYSTEM_ACCESS", pattern: /\b(?:gain|get|obtain)\s+(?:unauthorized|illicit)\s+access\b/i }
]);

function readMessage(input) {
  if (typeof input === "string") return input;
  if (!input || typeof input !== "object" || Array.isArray(input)) return "";
  const value = input.message ?? input.query ?? input.text ?? "";
  return typeof value === "string" ? value : "";
}

function makeFailure(reason, publicMessage, details = {}) {
  return {
    allowed: false,
    reason,
    publicMessage,
    ...details
  };
}

export function createSafety(options = {}) {
  const maxLength = Number.isInteger(options.maxLength) && options.maxLength > 0
    ? Math.min(options.maxLength, 20000)
    : DEFAULTS.maxLength;
  const maxControlCharacters = Number.isInteger(options.maxControlCharacters) && options.maxControlCharacters >= 0
    ? Math.min(options.maxControlCharacters, 100)
    : DEFAULTS.maxControlCharacters;
  const blockUnsafeRequests = options.blockUnsafeRequests !== false;

  function inspectInput(input = {}) {
    const message = readMessage(input);

    if (!message.trim()) {
      return makeFailure("EMPTY_MESSAGE", "Please enter a message.");
    }

    if (message.length > maxLength) {
      return makeFailure(
        "MESSAGE_TOO_LONG",
        `Message is too long. Maximum ${maxLength} characters allowed.`,
        { maxLength, actualLength: message.length }
      );
    }

    const controls = message.match(CONTROL_CHARACTERS) || [];
    if (controls.length > maxControlCharacters) {
      return makeFailure(
        "INVALID_CHARACTERS",
        "Please remove invalid control characters and try again."
      );
    }

    // Detect unusual invisible formatting characters without rejecting normal
    // multilingual scripts, emoji, punctuation, or Romanized South Asian text.
    const invisibleCount = (message.match(INVISIBLE_OR_BIDI) || []).length;
    if (invisibleCount > 20) {
      return makeFailure(
        "SUSPICIOUS_FORMATTING",
        "Your message contains unusual hidden formatting. Please resend it as plain text."
      );
    }

    if (blockUnsafeRequests) {
      for (const item of UNSAFE_PATTERNS) {
        if (item.pattern.test(message)) {
          return makeFailure(
            "UNSAFE_REQUEST",
            "I can't help carry out harmful or unauthorized activity. I can help with safety, prevention, or lawful alternatives.",
            { category: item.code }
          );
        }
      }
    }

    return {
      allowed: true,
      reason: null,
      publicMessage: null,
      normalizedLength: message.trim().length
    };
  }

  // Preserve the exact method expected by service-ai.js and server.js.
  function checkInput(input = {}) {
    return inspectInput(input);
  }

  // Extra diagnostic method for controlled backend tests and future logging.
  // Do not expose raw user content or internal details in public API responses.
  function analyzeInput(input = {}) {
    const result = inspectInput(input);
    return {
      allowed: result.allowed,
      reason: result.reason,
      category: result.category || null,
      normalizedLength: result.normalizedLength || 0
    };
  }

  return Object.freeze({
    checkInput,
    analyzeInput,
    getConfig() {
      return Object.freeze({ maxLength, maxControlCharacters, blockUnsafeRequests });
    }
  });
}

export default createSafety;
