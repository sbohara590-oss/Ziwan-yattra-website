/**
 * ZIWAN YATTRA AI — Language Engine
 * Version: 1.0.0
 * ESM module for backend/ (backend/package.json uses type: module).
 *
 * Purpose:
 * - Detect supported South Asian languages from native scripts.
 * - Make a best-effort distinction between Hindi, Nepali and Marathi.
 * - Recognize common Roman Hinglish, Roman Nepali, Roman Urdu and Roman Punjabi.
 * - Respect an explicitly selected language.
 * - Return a stable language code; never translate or rewrite user text here.
 *
 * Important: script/short-text detection is probabilistic. Hindi/Nepali and some
 * other languages share scripts, so ambiguous text is marked with lower confidence.
 */

const LANGUAGE_LIST = Object.freeze([
  { code: "en", name: "English", nativeName: "English", script: "Latin" },
  { code: "ne", name: "Nepali", nativeName: "नेपाली", script: "Devanagari" },
  { code: "hi", name: "Hindi", nativeName: "हिन्दी", script: "Devanagari" },
  { code: "hinglish", name: "Hinglish", nativeName: "Hinglish", script: "Latin" },
  { code: "roman-ne", name: "Roman Nepali", nativeName: "Roman Nepali", script: "Latin" },
  { code: "ur", name: "Urdu", nativeName: "اردو", script: "Arabic" },
  { code: "roman-ur", name: "Roman Urdu", nativeName: "Roman Urdu", script: "Latin" },
  { code: "bn", name: "Bengali", nativeName: "বাংলা", script: "Bengali" },
  { code: "as", name: "Assamese", nativeName: "অসমীয়া", script: "Bengali" },
  { code: "pa", name: "Punjabi", nativeName: "ਪੰਜਾਬੀ", script: "Gurmukhi" },
  { code: "roman-pa", name: "Roman Punjabi", nativeName: "Roman Punjabi", script: "Latin" },
  { code: "gu", name: "Gujarati", nativeName: "ગુજરાતી", script: "Gujarati" },
  { code: "mr", name: "Marathi", nativeName: "मराठी", script: "Devanagari" },
  { code: "or", name: "Odia", nativeName: "ଓଡ଼ିଆ", script: "Odia" },
  { code: "ta", name: "Tamil", nativeName: "தமிழ்", script: "Tamil" },
  { code: "te", name: "Telugu", nativeName: "తెలుగు", script: "Telugu" },
  { code: "kn", name: "Kannada", nativeName: "ಕನ್ನಡ", script: "Kannada" },
  { code: "ml", name: "Malayalam", nativeName: "മലയാളം", script: "Malayalam" },
  { code: "sd", name: "Sindhi", nativeName: "سنڌي", script: "Arabic/Devanagari" },
  { code: "ps", name: "Pashto", nativeName: "پښتو", script: "Arabic" },
  { code: "ar", name: "Arabic", nativeName: "العربية", script: "Arabic" }
]);

const ALIASES = Object.freeze({
  english: "en", eng: "en",
  nepali: "ne", नेपाली: "ne", nepal: "ne",
  hindi: "hi", हिन्डी: "hi", हिन्दी: "hi", hindi: "hi",
  hinglish: "hinglish", "roman hindi": "hinglish", "hi-latn": "hinglish",
  "roman nepali": "roman-ne", "ne-latn": "roman-ne",
  urdu: "ur", اردو: "ur",
  "roman urdu": "roman-ur", "ur-latn": "roman-ur",
  bengali: "bn", bangla: "bn", বাংলা: "bn",
  assamese: "as", অসমীয়া: "as",
  punjabi: "pa", ਪੰਜਾਬੀ: "pa", "roman punjabi": "roman-pa",
  gujarati: "gu", ગુજરાતી: "gu",
  marathi: "mr", मराठी: "mr",
  odia: "or", oriya: "or", ଓଡ଼ିଆ: "or",
  tamil: "ta", தமிழ்: "ta",
  telugu: "te", తెలుగు: "te",
  kannada: "kn", ಕನ್ನಡ: "kn",
  malayalam: "ml", മലയാളം: "ml",
  sindhi: "sd", سنڌي: "sd",
  pashto: "ps", پښتو: "ps",
  arabic: "ar", العربية: "ar"
});

const SCRIPT_PATTERNS = [
  ["pa", /[\u0A00-\u0A7F]/u],
  ["gu", /[\u0A80-\u0AFF]/u],
  ["or", /[\u0B00-\u0B7F]/u],
  ["ta", /[\u0B80-\u0BFF]/u],
  ["te", /[\u0C00-\u0C7F]/u],
  ["kn", /[\u0C80-\u0CFF]/u],
  ["ml", /[\u0D00-\u0D7F]/u],
  ["bn", /[\u0980-\u09FF]/u],
  ["ar", /[\u0600-\u06FF\u0750-\u077F]/u],
  ["deva", /[\u0900-\u097F]/u]
];

const WORDS = Object.freeze({
  ne: ["छ", "छु", "छैन", "हुनुहुन्छ", "तपाईं", "तपाइँ", "मलाई", "हामी", "गर्नु", "गर्नुस्", "भयो", "कस्तो", "किन", "धन्यवाद", "नमस्कार", "नेपाल", "होइन", "राम्रो", "यहाँ", "त्यहाँ"],
  hi: ["है", "हैं", "हूँ", "हो", "आप", "मुझे", "मेरा", "मेरी", "हम", "करना", "करो", "बताओ", "क्यों", "कैसे", "क्या", "नहीं", "यहाँ", "वहाँ", "धन्यवाद", "नमस्ते"],
  mr: ["आहे", "आहेत", "नाही", "मला", "तुम्ही", "काय", "कसे", "करा", "माझे", "आम्ही", "धन्यवाद", "मराठी"],
  as: ["আছে", "নাই", "আপুনি", "মই", "কেনে", "কিয়", "ধন্যবাদ"],
  bn: ["আছে", "নেই", "আমি", "আপনি", "কেমন", "কেন", "ধন্যবাদ", "বাংলা"],
  ur: ["ہے", "ہیں", "ہوں", "آپ", "مجھے", "میرا", "کیا", "کیسے", "نہیں", "شکریہ", "اردو"],
  ps: ["دی", "ده", "زه", "تاسو", "څنګه", "مننه"],
  sd: ["آهي", "آهن", "ڇا", "توهان", "مهرباني"]
});

const ROMAN = Object.freeze({
  hinglish: ["bhai", "kya", "kaise", "kaisa", "hai", "hain", "hoon", "mujhe", "mera", "meri", "batao", "chahiye", "karna", "karo", "nahi", "kyun", "accha", "achha", "namaste"],
  "roman-ne": ["chha", "chhaina", "chhu", "tapai", "tapaai", "malai", "hami", "k garnu", "garna", "garnus", "bhayo", "kasto", "kina", "dhanyabad", "namaskar", "ramro", "hoina", "hunuhunchha"],
  "roman-ur": ["aap", "hain", "hain?", "kaise", "kya", "mujhe", "mera", "nahi", "nahin", "shukriya", "meherbani", "janab", "salam", "kaisa haal"],
  "roman-pa": ["tusi", "tuhada", "ki haal", "sat sri akal", "kive", "kiwen", "assi", "sanu", "changa", "theek aa"]
});

function cleanText(value, maxLength = 4000) {
  return typeof value === "string"
    ? value.replace(/\u0000/g, "").trim().slice(0, maxLength)
    : "";
}

function normalizeText(value) {
  return cleanText(value).normalize("NFKC").toLocaleLowerCase().replace(/\s+/g, " ").trim();
}

function normalizeCode(value) {
  const raw = normalizeText(value);
  if (!raw || raw === "auto") return "auto";
  return ALIASES[raw] || (LANGUAGE_LIST.some(item => item.code === raw) ? raw : null);
}

function countMatches(text, words) {
  let score = 0;
  for (const word of words || []) {
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}([^\\p{L}\\p{N}]|$)`, "iu").test(text)) score++;
  }
  return score;
}

function detectScript(text) {
  for (const [code, pattern] of SCRIPT_PATTERNS) {
    if (pattern.test(text)) return code;
  }
  return "latin";
}

function detectDevanagari(text) {
  const scores = Object.fromEntries(["ne", "hi", "mr"].map(code => [code, countMatches(text, WORDS[code])]));
  const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  if (ranked[0][1] > 0 && ranked[0][1] !== ranked[1][1]) {
    return { code: ranked[0][0], confidence: Math.min(0.96, 0.62 + ranked[0][1] * 0.08), candidates: scores };
  }
  return { code: "hi", confidence: 0.38, candidates: scores, ambiguous: true };
}

function detectArabic(text) {
  const scores = Object.fromEntries(["ur", "ps", "sd"].map(code => [code, countMatches(text, WORDS[code])]));
  const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  if (ranked[0][1] > 0 && ranked[0][1] !== ranked[1][1]) {
    return { code: ranked[0][0], confidence: Math.min(0.95, 0.64 + ranked[0][1] * 0.08), candidates: scores };
  }
  return { code: "ur", confidence: 0.4, candidates: scores, ambiguous: true };
}

function detectLatin(text) {
  const scores = Object.fromEntries(Object.entries(ROMAN).map(([code, words]) => [code, countMatches(text, words)]));
  const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  if (ranked[0][1] > 0 && ranked[0][1] !== ranked[1][1]) {
    return { code: ranked[0][0], confidence: Math.min(0.93, 0.58 + ranked[0][1] * 0.07), candidates: scores };
  }
  if (ranked[0][1] > 0) {
    // Roman Hindi and Roman Urdu overlap heavily. Prefer Hinglish unless
    // Urdu-specific vocabulary gives a clearer signal.
    const urduSpecific = ["shukriya", "meherbani", "mehrbani", "janab", "sahab", "salaam", "adaab", "nahin"];
    const hasUrduMarker = urduSpecific.some(word => new RegExp(`(^|\\s)${word}($|\\s)`, "i").test(text));
    return {
      code: hasUrduMarker ? "roman-ur" : "hinglish",
      confidence: 0.48,
      candidates: scores,
      ambiguous: true
    };
  }
  return { code: "en", confidence: 0.55, candidates: scores, ambiguous: true };
}

function detectDetailed(message, options = {}) {
  const text = cleanText(message);
  const requested = normalizeCode(options.language || options.requestedLanguage);
  if (requested && requested !== "auto") {
    return { code: requested, confidence: 1, source: "user_selection", ambiguous: false };
  }
  if (!text) return { code: "en", confidence: 0, source: "empty", ambiguous: true };

  const script = detectScript(text);
  let result;
  if (script === "deva") result = detectDevanagari(text);
  else if (script === "ar") result = detectArabic(text);
  else if (script === "bn") {
    const assameseMarkers = /[ৰৱ৺৻]/u.test(text);
    result = { code: assameseMarkers ? "as" : "bn", confidence: assameseMarkers ? 0.88 : 0.72, ambiguous: !assameseMarkers };
  } else if (script !== "latin") result = { code: script, confidence: 0.94, ambiguous: false };
  else result = detectLatin(normalizeText(text));

  return { ...result, source: "script_and_lexicon", script };
}

function detect(message, options = {}) {
  return detectDetailed(message, options).code;
}

function getLanguageName(code) {
  const normalized = normalizeCode(code);
  return LANGUAGE_LIST.find(item => item.code === normalized)?.name || "English";
}

function getLanguageInfo(code) {
  const normalized = normalizeCode(code);
  return LANGUAGE_LIST.find(item => item.code === normalized) || LANGUAGE_LIST[0];
}

function getSupportedLanguages() {
  return LANGUAGE_LIST.map(item => ({ ...item }));
}

function createLanguage(options = {}) {
  const defaultLanguage = normalizeCode(options.defaultLanguage || "en") || "en";
  return Object.freeze({
    detect: (message, requested) => detect(message, { language: requested }),
    detectDetailed: (message, requested) => detectDetailed(message, { language: requested }),
    normalizeCode,
    getLanguageName,
    getLanguageInfo,
    getSupportedLanguages,
    defaultLanguage
  });
}

export {
  LANGUAGE_LIST,
  cleanText,
  normalizeText,
  normalizeCode,
  detect,
  detectDetailed,
  getLanguageName,
  getLanguageInfo,
  getSupportedLanguages,
  createLanguage
};

export default createLanguage;
