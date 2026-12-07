/**
 * ZIWAN YATTRA AI — Spam Protection
 * Version: 1.0.0
 * Purpose: Lightweight per-user rate, duplicate-message and burst protection.
 *
 * This module is intentionally framework-independent. The caller must supply
 * a stable user/session key; do not trust a client-provided key without
 * authenticating it. This in-memory limiter is per Node process and should be
 * paired with the server's existing express-rate-limit for production scale.
 */

const DEFAULTS = Object.freeze({
  windowMs: 60_000,
  maxRequests: 12,
  burstWindowMs: 10_000,
  maxBurst: 5,
  duplicateWindowMs: 20_000,
  maxDuplicates: 3,
  maxTrackedKeys: 10_000,
  maxMessageLength: 4_000,
  cleanupIntervalMs: 60_000
});

function positiveInteger(value, fallback) {
  return Number.isInteger(value) && value > 0 ? value : fallback;
}

function normalizeMessage(value, maxLength) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLength).replace(/\s+/g, " ").toLowerCase();
}

function hashMessage(value) {
  // A compact non-cryptographic fingerprint is sufficient for duplicate checks.
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}

export function createSpamProtection(options = {}) {
  const config = {
    windowMs: positiveInteger(options.windowMs, DEFAULTS.windowMs),
    maxRequests: positiveInteger(options.maxRequests, DEFAULTS.maxRequests),
    burstWindowMs: positiveInteger(options.burstWindowMs, DEFAULTS.burstWindowMs),
    maxBurst: positiveInteger(options.maxBurst, DEFAULTS.maxBurst),
    duplicateWindowMs: positiveInteger(options.duplicateWindowMs, DEFAULTS.duplicateWindowMs),
    maxDuplicates: positiveInteger(options.maxDuplicates, DEFAULTS.maxDuplicates),
    maxTrackedKeys: positiveInteger(options.maxTrackedKeys, DEFAULTS.maxTrackedKeys),
    maxMessageLength: positiveInteger(options.maxMessageLength, DEFAULTS.maxMessageLength)
  };

  const records = new Map();
  const now = typeof options.now === "function" ? options.now : Date.now;

  function pruneRecord(record, time) {
    record.requests = record.requests.filter(stamp => time - stamp < config.windowMs);
    record.bursts = record.bursts.filter(stamp => time - stamp < config.burstWindowMs);
    record.duplicates = record.duplicates.filter(item => time - item.time < config.duplicateWindowMs);
  }

  function getRecord(key, time) {
    let record = records.get(key);
    if (!record) {
      if (records.size >= config.maxTrackedKeys) {
        const oldestKey = records.keys().next().value;
        if (oldestKey !== undefined) records.delete(oldestKey);
      }
      record = { requests: [], bursts: [], duplicates: [], lastSeen: time };
      records.set(key, record);
    }
    record.lastSeen = time;
    pruneRecord(record, time);
    return record;
  }

  function checkMessage(input = {}) {
    const message = typeof input === "string"
      ? input
      : typeof input.message === "string"
        ? input.message
        : typeof input.query === "string" ? input.query : "";
    const rawKey = typeof input === "object" && input
      ? input.userId ?? input.sessionId ?? input.key
      : null;
    const key = typeof rawKey === "string" && rawKey.trim()
      ? rawKey.trim().slice(0, 200)
      : "anonymous";

    if (!message.trim()) {
      return { allowed: false, reason: "EMPTY_MESSAGE", retryAfterMs: 0,
        publicMessage: "Please enter a message." };
    }
    if (message.length > config.maxMessageLength) {
      return { allowed: false, reason: "MESSAGE_TOO_LONG", retryAfterMs: 0,
        publicMessage: `Message is too long. Maximum ${config.maxMessageLength} characters allowed.` };
    }

    const time = now();
    const record = getRecord(key, time);
    const normalized = normalizeMessage(message, config.maxMessageLength);
    const fingerprint = hashMessage(normalized);

    const duplicateCount = record.duplicates.filter(item => item.fingerprint === fingerprint).length;
    if (duplicateCount >= config.maxDuplicates) {
      const firstMatch = record.duplicates.find(item => item.fingerprint === fingerprint);
      const retryAfterMs = firstMatch
        ? Math.max(0, config.duplicateWindowMs - (time - firstMatch.time))
        : config.duplicateWindowMs;
      return { allowed: false, reason: "REPEATED_MESSAGE", retryAfterMs,
        publicMessage: "You have sent the same message several times. Please wait a moment or change your message." };
    }

    if (record.bursts.length >= config.maxBurst) {
      const retryAfterMs = Math.max(0, config.burstWindowMs - (time - record.bursts[0]));
      return { allowed: false, reason: "TOO_MANY_REQUESTS", retryAfterMs,
        publicMessage: "You are sending messages too quickly. Please wait a moment." };
    }

    if (record.requests.length >= config.maxRequests) {
      const retryAfterMs = Math.max(0, config.windowMs - (time - record.requests[0]));
      return { allowed: false, reason: "RATE_LIMITED", retryAfterMs,
        publicMessage: "You have reached the message limit. Please try again shortly." };
    }

    record.requests.push(time);
    record.bursts.push(time);
    record.duplicates.push({ fingerprint, time });
    return { allowed: true, reason: null, retryAfterMs: 0, publicMessage: null };
  }

  function reset(key = "anonymous") {
    if (typeof key !== "string" || !key.trim()) return false;
    return records.delete(key.trim().slice(0, 200));
  }

  function cleanup() {
    const time = now();
    for (const [key, record] of records) {
      pruneRecord(record, time);
      if (record.requests.length === 0 && record.bursts.length === 0 &&
          record.duplicates.length === 0 && time - record.lastSeen >= config.windowMs) {
        records.delete(key);
      }
    }
    return records.size;
  }

  function getStats() {
    return { trackedKeys: records.size, limits: { ...config } };
  }

  return { checkMessage, checkInput: checkMessage, reset, cleanup, getStats };
}

export default createSpamProtection;

