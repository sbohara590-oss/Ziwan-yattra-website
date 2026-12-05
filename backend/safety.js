
/**
 * ZIWAN YATTRA AI — Safety Engine
 * Version: 1.0.0
 * Purpose: Basic input safety checks
 */

const DEFAULT_MAX_LENGTH = 4000;

const BLOCKED_PATTERNS = [
  /steal\s+(passwords?|credentials?)/i,
  /steal\s+login\s+details/i,
  /deploy\s+malware/i,
  /create\s+ransomware/i,
  /unauthorized\s+access/i,
  /hack\s+someone'?s?\s+account/i,
  /bypass\s+authentication/i
];

export function createSafety(options = {}) {
  const maxLength =
    Number.isInteger(options.maxLength) && options.maxLength > 0
      ? options.maxLength
      : DEFAULT_MAX_LENGTH;

  function checkInput(input = {}) {
    const message =
      typeof input === "string"
        ? input
        : typeof input.message === "string"
          ? input.message
          : "";

    if (!message.trim()) {
      return {
        allowed: false,
        reason: "EMPTY_MESSAGE",
        publicMessage: "Please enter a message."
      };
    }

    if (message.length > maxLength) {
      return {
        allowed: false,
        reason: "MESSAGE_TOO_LONG",
        publicMessage: `Message is too long. Maximum ${maxLength} characters allowed.`
      };
    }

    const controlCharacters = message.match(
      /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g
    );

    if (controlCharacters && controlCharacters.length > 10) {
      return {
        allowed: false,
        reason: "INVALID_CHARACTERS",
        publicMessage: "Please remove invalid characters and try again."
      };
    }

    for (const pattern of BLOCKED_PATTERNS) {
      if (pattern.test(message)) {
        return {
          allowed: false,
          reason: "UNSAFE_REQUEST",
          publicMessage: "I can't help with that request."
        };
      }
    }

    return {
      allowed: true,
      reason: null,
      publicMessage: null
    };
  }

  return {
    checkInput
  };
}

export default createSafety;

