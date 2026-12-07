/**
 * ZIWAN YATTRA AI — South Asian Language & Romanized Conversation Engine
 * Version: 2.0.0
 * ESM module. Backward-compatible with the existing Brain and service-ai.js.
 *
 * Goals:
 * - Read native scripts and Romanized everyday messages (Hinglish, Roman Nepali,
 *   Roman Urdu, Roman Punjabi, and common Romanized Indian languages).
 * - Recognize mixed-language/code-switched messages without rewriting user text.
 * - Return stable language codes for the existing service-ai.js contract.
 * - Expose confidence, script, candidate scores and segment hints for future use.
 *
 * Important:
 * Language identification from short Roman text is probabilistic. Words such as
 * "hai", "kya", "na", "yes" and "ok" are shared across communities. We prefer a
 * safe mixed/Hinglish label when evidence is weak rather than pretending certainty.
 */

const LANGUAGE_LIST = Object.freeze([
  { code: "en", name: "English", nativeName: "English", script: "Latin", region: "Global" },
  { code: "hi", name: "Hindi", nativeName: "हिन्दी", script: "Devanagari", region: "India" },
  { code: "hinglish", name: "Hinglish / Roman Hindi mix", nativeName: "Hinglish", script: "Latin", region: "India / South Asia" },
  { code: "ne", name: "Nepali", nativeName: "नेपाली", script: "Devanagari", region: "Nepal" },
  { code: "roman-ne", name: "Roman Nepali", nativeName: "Roman Nepali", script: "Latin", region: "Nepal" },
  { code: "ur", name: "Urdu", nativeName: "اردو", script: "Arabic", region: "Pakistan / India" },
  { code: "roman-ur", name: "Roman Urdu", nativeName: "Roman Urdu", script: "Latin", region: "Pakistan / India" },
  { code: "pa", name: "Punjabi", nativeName: "ਪੰਜਾਬੀ", script: "Gurmukhi", region: "India / Pakistan" },
  { code: "roman-pa", name: "Roman Punjabi", nativeName: "Roman Punjabi", script: "Latin", region: "India / Pakistan" },
  { code: "bn", name: "Bengali", nativeName: "বাংলা", script: "Bengali", region: "India / Bangladesh" },
  { code: "as", name: "Assamese", nativeName: "অসমীয়া", script: "Bengali", region: "India" },
  { code: "gu", name: "Gujarati", nativeName: "ગુજરાતી", script: "Gujarati", region: "India" },
  { code: "mr", name: "Marathi", nativeName: "मराठी", script: "Devanagari", region: "India" },
  { code: "or", name: "Odia", nativeName: "ଓଡ଼ିଆ", script: "Odia", region: "India" },
  { code: "ta", name: "Tamil", nativeName: "தமிழ்", script: "Tamil", region: "India / Sri Lanka" },
  { code: "te", name: "Telugu", nativeName: "తెలుగు", script: "Telugu", region: "India" },
  { code: "kn", name: "Kannada", nativeName: "ಕನ್ನಡ", script: "Kannada", region: "India" },
  { code: "ml", name: "Malayalam", nativeName: "മലയാളം", script: "Malayalam", region: "India" },
  { code: "sd", name: "Sindhi", nativeName: "سنڌي", script: "Arabic / Devanagari", region: "Pakistan / India" },
  { code: "ps", name: "Pashto", nativeName: "پښتو", script: "Arabic", region: "Pakistan / Afghanistan" },
  { code: "ar", name: "Arabic", nativeName: "العربية", script: "Arabic", region: "Global" }
]);

const LANGUAGE_BY_CODE = new Map(LANGUAGE_LIST.map((item) => [item.code, item]));

const ALIASES = Object.freeze({
  english: "en", eng: "en",
  hindi: "hi", हिन्दी: "hi", "हिंदी": "hi",
  hinglish: "hinglish", "roman hindi": "hinglish", "roman-hindi": "hinglish",
  "hi-latn": "hinglish", "hindi english mix": "hinglish",
  nepali: "ne", nepal: "ne", नेपाली: "ne",
  "roman nepali": "roman-ne", "roman-nepali": "roman-ne", "ne-latn": "roman-ne",
  urdu: "ur", اردو: "ur", "roman urdu": "roman-ur", "ur-latn": "roman-ur",
  punjabi: "pa", ਪੰਜਾਬੀ: "pa", پنجابی: "pa",
  "roman punjabi": "roman-pa", "pa-latn": "roman-pa",
  bengali: "bn", bangla: "bn", বাংলা: "bn",
  assamese: "as", অসমীয়া: "as",
  gujarati: "gu", ગુજરાતી: "gu",
  marathi: "mr", मराठी: "mr",
  odia: "or", oriya: "or", ଓଡ଼ିଆ: "or",
  tamil: "ta", தமிழ்: "ta", "roman tamil": "roman-ta",
  telugu: "te", తెలుగు: "te", "roman telugu": "roman-te",
  kannada: "kn", ಕನ್ನಡ: "kn", "roman kannada": "roman-kn",
  malayalam: "ml", മലയാളം: "ml", "roman malayalam": "roman-ml",
  sindhi: "sd", سنڌي: "sd",
  pashto: "ps", پښتو: "ps",
  arabic: "ar", العربية: "ar",
  auto: "auto"
});

const SCRIPT_PATTERNS = Object.freeze([
  ["pa", /[\u0A00-\u0A7F]/u],
  ["gu", /[\u0A80-\u0AFF]/u],
  ["or", /[\u0B00-\u0B7F]/u],
  ["ta", /[\u0B80-\u0BFF]/u],
  ["te", /[\u0C00-\u0C7F]/u],
  ["kn", /[\u0C80-\u0CFF]/u],
  ["ml", /[\u0D00-\u0D7F]/u],
  ["bn", /[\u0980-\u09FF]/u],
  ["ar", /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/u],
  ["deva", /[\u0900-\u097F]/u]
]);

const NATIVE_WORDS = Object.freeze({
  hi: ["है", "हैं", "हूँ", "हो", "आप", "मुझे", "मेरा", "मेरी", "हम", "करना", "करो", "बताओ", "क्यों", "कैसे", "क्या", "नहीं", "यहाँ", "वहाँ", "धन्यवाद", "नमस्ते", "चाहिए"],
  ne: ["छ", "छु", "छैन", "हुनुहुन्छ", "तपाईं", "तपाइँ", "मलाई", "हामी", "गर्नु", "गर्नुस्", "भयो", "कस्तो", "किन", "धन्यवाद", "नमस्कार", "नेपाल", "होइन", "राम्रो", "यहाँ", "त्यहाँ"],
  mr: ["आहे", "आहेत", "नाही", "मला", "तुम्ही", "काय", "कसे", "करा", "माझे", "आम्ही", "धन्यवाद", "मराठी"],
  bn: ["আছে", "নেই", "আমি", "আপনি", "কেমন", "কেন", "ধন্যবাদ", "বাংলা"],
  as: ["আছে", "নাই", "আপুনি", "মই", "কেনে", "কিয়", "ধন্যবাদ"],
  ur: ["ہے", "ہیں", "ہوں", "آپ", "مجھے", "میرا", "کیا", "کیسے", "نہیں", "شکریہ", "اردو"],
  ps: ["دی", "ده", "زه", "تاسو", "څنګه", "مننه"],
  sd: ["آهي", "آهن", "ڇا", "توهان", "مهرباني"]
});

/*
 * Roman vocabulary is intentionally phrase-based. It is a best-effort detector,
 * not a full language model or transliterator. Distinctive words score more.
 */
const ROMAN_WORDS = Object.freeze({
  hinglish: [
    "bhai", "kya", "kaise", "kaisa", "hai", "hain", "hoon", "hu", "mujhe",
    "mera", "meri", "mere", "aap", "tum", "hum", "batao", "chahiye", "karna",
    "karo", "kar raha", "kar rahi", "nahi", "nahin", "kyun", "kyu", "accha",
    "achha", "theek", "thik", "haan", "han", "matlab", "abhi", "kal", "aaj",
    "yahan", "wahan", "kaam", "kuch", "bahut", "bohot", "wala", "wali"
  ],
  "roman-ne": [
    "chha", "chhaina", "chhu", "chhau", "tapai", "tapaai", "timi", "malai",
    "hami", "hamro", "mero", "timro", "k garnu", "ke garne", "garna", "garnus",
    "bhayo", "kasto", "kina", "dhanyabad", "namaskar", "ramro", "hoina",
    "hunuhunchha", "cha ni", "gardai chhu", "gardai chu", "k cha", "sanchai",
    "mitho", "paisa", "bholi", "aja", "ahile"
  ],
  "roman-ur": [
    "shukriya", "meherbani", "mehrbani", "janab", "sahab", "salaam", "salam",
    "adaab", "aap hazrat", "aap kaise", "aap kaisay", "mujhay", "mujhe",
    "mera", "meri", "nahin", "nahi", "kyun", "kya", "hai", "hain", "theek hai",
    "aap bataiye", "khuda hafiz", "inshallah", "mashallah"
  ],
  "roman-pa": [
    "tusi", "tuhada", "tuhadi", "ki haal", "sat sri akal", "kive", "kiwen",
    "assi", "sanu", "changa", "theek aa", "kar reha", "kar rahi", "kithe",
    "kithon", "veere", "pra", "ji ayan nu", "shukrana"
  ],
  "roman-ta": [
    "enna", "epdi", "eppadi", "enna panra", "naan", "ungal", "unga", "irukku",
    "illa", "seri", "vanakkam", "romba", "saptiya", "sapten", "pannunga",
    "pannuren", "enna venum", "nandri"
  ],
  "roman-te": [
    "meeru", "nenu", "naaku", "neeku", "bagunnara", "ela unnaru", "em chestunnav",
    "ledu", "undi", "unnanu", "cheppandi", "avunu", "kaadu", "dhanyavadalu"
  ],
  "roman-kn": [
    "neevu", "neenu", "nanu", "nanage", "hegiddira", "hegide", "enu madtiya",
    "maadtini", "illa", "ide", "beku", "beda", "haudu", "dhanyavada", "namaskara"
  ],
  "roman-bn": [
    "kemon acho", "kemon achen", "ami", "tumi", "apni", "bhalo", "bhalobashi",
    "ki korcho", "korbo", "hobe", "nei", "dhonnobad"
  ],
  "roman-gu": [
    "tame", "kem cho", "majama", "mane", "mare", "maru", "shu", "su che",
    "nathi", "chhe", "karu chhu", "aabhar"
  ],
  "roman-mr": [
    "kay mhantos", "kasa ahes", "kashi ahes", "mi", "mala", "majha", "mazi",
    "ahe", "aahe", "nahi", "kuthe", "kaay", "karat aahe", "dhanyavad"
  ],
  "roman-ml": [
    "sukhamano", "sughamano", "ningal", "njan", "enikku", "ente", "aanu",
    "alla", "evide", "entha", "sheri", "nanni", "namaskaram"
  ]
});

const ROMAN_CODE_SET = new Set(Object.keys(ROMAN_WORDS));
const SOUTH_ASIAN_ROMAN_CODES = new Set([
  "hinglish", "roman-ne", "roman-ur", "roman-pa", "roman-ta", "roman-te",
  "roman-kn", "roman-bn", "roman-gu", "roman-mr", "roman-ml"
]);

const URDU_MARKERS = new Set([
  "shukriya", "meherbani", "mehrbani", "janab", "sahab", "salaam",
  "salam", "adaab", "khuda", "khuda hafiz", "mujhay", "aap kaisay"
]);

const DEVANAGARI_NE_MARKERS = new Set([
  "छु", "छैन", "तपाईं", "तपाइँ", "मलाई", "हामी", "गर्नु", "गर्नुस्",
  "भयो", "कस्तो", "किन", "राम्रो", "होइन"
]);

const DEVANAGARI_MR_MARKERS = new Set([
  "आहे", "आहेत", "नाही", "मला", "तुम्ही", "काय", "कसे", "माझे", "आम्ही"
]);

function cleanText(value, maxLength = 4000) {
  if (typeof value !== "string") return "";
  const limit = Number.isFinite(Number(maxLength))
    ? Math.max(0, Math.min(20000, Number(maxLength)))
    : 4000;
  return value.replace(/\u0000/g, "").replace(/\r\n?/g, "\n").trim().slice(0, limit);
}

function normalizeText(value) {
  return cleanText(value)
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeCode(value) {
  const raw = normalizeText(value).replace(/[_]+/g, "-");
  if (!raw || raw === "auto") return "auto";
  return ALIASES[raw] || (LANGUAGE_BY_CODE.has(raw) || ROMAN_CODE_SET.has(raw) ? raw : null);
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function countMatches(text, words) {
  let score = 0;
  const hits = [];
  for (const word of words || []) {
    const normalizedWord = normalizeText(word);
    if (!normalizedWord) continue;
    const pattern = new RegExp(
      `(^|[^\\p{L}\\p{N}])${escapeRegex(normalizedWord)}(?=$|[^\\p{L}\\p{N}])`,
      "iu"
    );
    if (pattern.test(text)) {
      score += normalizedWord.includes(" ") ? 2 : 1;
      hits.push(normalizedWord);
    }
  }
  return { score, hits };
}

function detectScript(text) {
  const counts = {};
  for (const [code, pattern] of SCRIPT_PATTERNS) {
    const matches = text.match(new RegExp(pattern.source, "gu"));
    if (matches?.length) counts[code] = matches.length;
  }
  const ranked = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  return ranked.length ? ranked[0][0] : "latin";
}

function detectDevanagari(text) {
  const scores = Object.fromEntries(["ne", "hi", "mr"].map((code) => [
    code, countMatches(text, NATIVE_WORDS[code]).score
  ]));
  const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  if (ranked[0][1] > 0 && ranked[0][1] > ranked[1][1]) {
    return {
      code: ranked[0][0],
      confidence: Math.min(0.97, 0.65 + ranked[0][1] * 0.07),
      candidates: scores,
      ambiguous: false
    };
  }
  return { code: "hi", confidence: 0.42, candidates: scores, ambiguous: true };
}

function detectArabic(text) {
  const scores = Object.fromEntries(["ur", "ps", "sd"].map((code) => [
    code, countMatches(text, NATIVE_WORDS[code]).score
  ]));
  const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  if (ranked[0][1] > 0 && ranked[0][1] > ranked[1][1]) {
    return {
      code: ranked[0][0],
      confidence: Math.min(0.96, 0.66 + ranked[0][1] * 0.07),
      candidates: scores,
      ambiguous: false
    };
  }
  return { code: "ur", confidence: 0.43, candidates: scores, ambiguous: true };
}

function detectRomanCandidates(text) {
  const scores = {};
  const hits = {};
  for (const [code, words] of Object.entries(ROMAN_WORDS)) {
    const result = countMatches(text, words);
    scores[code] = result.score;
    hits[code] = result.hits;
  }
  return { scores, hits };
}

function rankScores(scores) {
  return Object.entries(scores).sort((a, b) => b[1] - a[1]);
}

function tokenizeLatin(text) {
  return normalizeText(text)
    .split(/[^\p{L}\p{N}']+/u)
    .filter(Boolean);
}

function detectLatin(text) {
  const { scores, hits } = detectRomanCandidates(text);
  const ranked = rankScores(scores);
  const [bestCode, bestScore] = ranked[0] || ["en", 0];
  const secondScore = ranked[1]?.[1] || 0;
  const tokens = tokenizeLatin(text);
  const distinctive = (hits[bestCode] || []).filter((word) => word.includes(" ") || word.length >= 5);
  const englishSignals = countMatches(text, [
    "the", "this", "that", "what", "when", "where", "why", "please", "thanks",
    "could you", "would you", "how are you", "i am", "we are", "because"
  ]).score;

  if (bestScore === 0) {
    return {
      code: "en",
      confidence: englishSignals ? 0.82 : 0.52,
      candidates: scores,
      ambiguous: true,
      hits,
      mixed: false
    };
  }

  // Urdu-specific vocabulary must win over shared Hindi/Urdu words such as
  // "aap", "kya" and "nahi"; otherwise an Urdu sentence can be mislabeled mixed.
  if (scores["roman-ur"] >= 2 && (hits["roman-ur"] || []).some((word) => URDU_MARKERS.has(word))) {
    return {
      code: "roman-ur",
      confidence: Math.min(0.91, 0.61 + scores["roman-ur"] * 0.055),
      candidates: scores,
      ambiguous: false,
      hits,
      mixed: false
    };
  }

  // If two regional-language profiles have meaningful evidence, preserve the
  // mixed conversational style. service-ai.js treats this as Hinglish-style
  // Roman South Asian text, and the provider is instructed to mirror the user.
  const closeCompetitors = ranked.filter(([code, score]) =>
    code !== bestCode && score >= Math.max(2, bestScore * 0.55)
  );
  const strongRomanEvidence = bestScore >= 2 || distinctive.length > 0;

  if (closeCompetitors.length > 0 && strongRomanEvidence) {
    return {
      code: "hinglish",
      confidence: Math.min(0.78, 0.48 + bestScore * 0.035),
      candidates: scores,
      ambiguous: true,
      hits,
      mixed: true,
      dominantCode: bestCode,
      detectedCodes: [bestCode, ...closeCompetitors.map(([code]) => code)]
    };
  }

  if (bestCode === "hinglish" && bestScore < 2 && !strongRomanEvidence) {
    return { code: "hinglish", confidence: 0.46, candidates: scores, ambiguous: true, hits };
  }

  const confidence = Math.min(0.94, 0.56 + bestScore * 0.055 + Math.max(0, bestScore - secondScore) * 0.025);
  return {
    code: bestCode,
    confidence,
    candidates: scores,
    ambiguous: confidence < 0.68,
    hits,
    mixed: false
  };
}

function detectNative(message, script) {
  if (script === "deva") return detectDevanagari(message);
  if (script === "ar") return detectArabic(message);
  if (script === "bn") {
    const assameseMarkers = /[ৰৱ৺৻]/u.test(message);
    return {
      code: assameseMarkers ? "as" : "bn",
      confidence: assameseMarkers ? 0.9 : 0.72,
      ambiguous: !assameseMarkers
    };
  }
  return { code: script, confidence: 0.94, ambiguous: false };
}

function detectDetailed(message, options = {}) {
  const text = cleanText(message);
  const requested = normalizeCode(
    typeof options === "string" ? options : (options.language || options.requestedLanguage)
  );

  if (requested && requested !== "auto") {
    return {
      code: requested,
      confidence: 1,
      source: "user_selection",
      script: LANGUAGE_BY_CODE.get(requested)?.script || "Latin",
      ambiguous: false,
      mixed: false
    };
  }

  if (!text) {
    return { code: "en", confidence: 0, source: "empty", script: "latin", ambiguous: true, mixed: false };
  }

  const script = detectScript(text);
  const nativeCount = (text.match(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\u0900-\u0D7F]/gu) || []).length;
  const latinCount = (text.match(/[A-Za-z]/gu) || []).length;

  if (script !== "latin" && nativeCount >= Math.max(2, latinCount * 0.35)) {
    const native = detectNative(text, script);
    return { ...native, source: "native_script", script, mixed: latinCount > 0 };
  }

  const roman = detectLatin(text);
  return {
    ...roman,
    source: "roman_lexicon",
    script: "latin",
    mixed: Boolean(roman.mixed || (nativeCount > 0 && latinCount > 0))
  };
}

function detect(message, options = {}) {
  return detectDetailed(message, options).code;
}

function getLanguageName(code) {
  const normalized = normalizeCode(code);
  if (normalized && LANGUAGE_BY_CODE.has(normalized)) return LANGUAGE_BY_CODE.get(normalized).name;
  const roman = {
    "roman-ta": "Roman Tamil",
    "roman-te": "Roman Telugu",
    "roman-kn": "Roman Kannada",
    "roman-bn": "Roman Bengali",
    "roman-gu": "Roman Gujarati",
    "roman-mr": "Roman Marathi",
    "roman-ml": "Roman Malayalam"
  };
  return roman[normalized] || (normalized === "auto" ? "Auto" : "English");
}

function getLanguageInfo(code) {
  const normalized = normalizeCode(code);
  if (normalized && LANGUAGE_BY_CODE.has(normalized)) return { ...LANGUAGE_BY_CODE.get(normalized) };
  const roman = {
    "roman-ta": { code: "roman-ta", name: "Roman Tamil", nativeName: "Roman Tamil", script: "Latin" },
    "roman-te": { code: "roman-te", name: "Roman Telugu", nativeName: "Roman Telugu", script: "Latin" },
    "roman-kn": { code: "roman-kn", name: "Roman Kannada", nativeName: "Roman Kannada", script: "Latin" },
    "roman-bn": { code: "roman-bn", name: "Roman Bengali", nativeName: "Roman Bengali", script: "Latin" },
    "roman-gu": { code: "roman-gu", name: "Roman Gujarati", nativeName: "Roman Gujarati", script: "Latin" },
    "roman-mr": { code: "roman-mr", name: "Roman Marathi", nativeName: "Roman Marathi", script: "Latin" },
    "roman-ml": { code: "roman-ml", name: "Roman Malayalam", nativeName: "Roman Malayalam", script: "Latin" }
  };
  return roman[normalized] || { ...LANGUAGE_BY_CODE.get("en") };
}

function getSupportedLanguages() {
  const base = LANGUAGE_LIST.map((item) => ({ ...item }));
  for (const code of ["roman-ta", "roman-te", "roman-kn", "roman-bn", "roman-gu", "roman-mr", "roman-ml"]) {
    base.push(getLanguageInfo(code));
  }
  return base;
}

function detectMixed(message) {
  const result = detectDetailed(message);
  return {
    code: result.code,
    mixed: Boolean(result.mixed),
    dominantCode: result.dominantCode || result.code,
    detectedCodes: result.detectedCodes || [result.code],
    confidence: result.confidence,
    candidates: result.candidates || {}
  };
}

function createLanguage(options = {}) {
  const defaultLanguage = normalizeCode(options.defaultLanguage || "en") || "en";
  return Object.freeze({
    // Existing API used by brain.js and service-ai.js — keep unchanged.
    detect: (message, requested) => detect(message, { language: requested }),
    detectDetailed: (message, requested) => detectDetailed(message, { language: requested }),
    normalizeCode,
    getLanguageName,
    getLanguageInfo,
    getSupportedLanguages,
    detectMixed,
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
  detectMixed,
  getLanguageName,
  getLanguageInfo,
  getSupportedLanguages,
  createLanguage
};

export default createLanguage;
