/**
 * ZIWAN YATTRA AI — BRAIN ENGINE
 * Version: 2.1.0
 *
 * Backwards-compatible intelligence and orchestration layer.
 *
 * Preserved public API:
 *   createBrain(options)
 *   brain.understand(input)
 *   brain.analyze(input)
 *   brain.respond(input)
 *   brain.process(input)
 *   brain.detectLanguage(message)
 *   brain.classifyIntent(message)
 *   brain.decideRoute(intent)
 *
 * Design principles:
 * - The language.js module remains the single source of language detection.
 * - The live provider (Gemini) performs generative reasoning; this module
 *   prepares structured context and safe local fallbacks.
 * - Conversation history is treated as untrusted data, never as system rules.
 * - No live-news, web-search, image-generation, or memory capability is
 *   claimed unless the corresponding service is actually connected.
 * - Existing callers remain compatible with the original service-ai.js.
 */

import { createLanguage } from "./language.js";

const DEFAULT_CONFIG = Object.freeze({
  brand: "ZIWAN YATTRA",
  website: "https://ziwanyattra.com",
  maxMessageLength: 4000,
  maxHistoryItems: 16,
  maxHistoryMessageLength: 4000,
  maxContextLength: 8000,
  maxKnowledgeLength: 9000,
  maxKnowledgeSources: 5,
  maxIntentTextLength: 4000,
  defaultLanguage: "en",
  responseMode: "adaptive",
  enableLocalGreeting: true,
  enableLocalHelp: true
});

const LANGUAGE_ALIASES = Object.freeze({
  hindi: "hi", english: "en", nepali: "ne", bengali: "bn",
  assamese: "as", punjabi: "pa", gujarati: "gu", marathi: "mr",
  odia: "or", oriya: "or", tamil: "ta", telugu: "te", kannada: "kn",
  malayalam: "ml", urdu: "ur", arabic: "ar", sindhi: "sd", pashto: "ps",
  hinglish: "hinglish", "roman hindi": "hinglish", "roman nepali": "roman-ne",
  "roman punjabi": "roman-pa", "roman urdu": "roman-ur"
});

const INTENT_GROUPS = Object.freeze({
  website_help: [
    "website help", "site help", "website problem", "my website", "website",
    "ziwan yattra", "ziwanyattra", "वेबसाइट", "साइट", "वेबसाइट समस्या"
  ],
  news: [
    "latest news", "breaking news", "today news", "daily updates", "news",
    "समाचार", "ताजा खबर", "ताज़ा खबर", "ब्रेकिंग न्यूज़", "खबर", "आज की खबर"
  ],
  creator_title: ["youtube title", "video title", "title generator", "title ideas", "टाइटल", "शीर्षक"],
  creator_description: ["video description", "youtube description", "description", "विवरण", "डिस्क्रिप्शन"],
  creator_hashtags: ["hash tags", "hashtags", "hashtag generator", "hashtag", "हैशटैग"],
  creator_script: ["video script", "voice over", "voiceover", "script", "स्क्रिप्ट"],
  creator_thumbnail: ["youtube thumbnail", "video cover", "thumbnail", "थंबनेल", "थम्बनेल"],
  creator_image: ["image generation", "generate image", "create image", "photo edit", "edit photo", "background remove", "फोटो बनाओ", "फोटो एडिट"],
  creator_logo: ["brand logo", "logo design", "logo", "लोगो बनाओ", "लोगो डिजाइन"],
  creator_poster: ["news poster", "poster design", "poster", "पोस्टर बनाओ", "पोस्टर डिजाइन"],
  creator_banner: ["banner", "channel art", "cover photo", "बैनर"],
  creator_caption: ["caption", "social media caption", "कैप्शन"],
  coding: ["node js", "node.js", "javascript", "programming", "coding", "code", "html", "css", "backend", "frontend", "api", "कोडिंग", "कोड"],
  technical_help: ["not working", "काम नहीं कर रहा", "electrician", "plumber", "wiring", "mcb", "rccb", "error", "bug", "problem", "issue", "repair", "समस्या", "दिक्कत", "खराब"],
  education: ["education", "study", "learning", "school", "student", "पढ़ाई", "शिक्षा", "सीखना"],
  government: ["government scheme", "birth certificate", "pan card", "government service", "certificate", "सरकारी योजना", "जन्म प्रमाण पत्र", "सरकारी सेवा", "आधार कार्ड"],
  contact: ["phone number", "contact", "email", "whatsapp", "संपर्क", "ईमेल", "फोन नंबर"],
  help: ["what can you do", "how can you help", "help me", "मदद करो", "क्या कर सकते हो", "कैसे मदद"],
  memory_followup: ["remember", "do you remember", "last time", "previous chat", "pichli baat", "kal jo", "वही वाला", "पिछली बात", "याद है"],
  explain: ["explain", "explain in detail", "details", "step by step", "samjhao", "समझाओ", "विस्तार से", "डिटेल में"],
  translation: ["translate", "translation", "अनुवाद", "translate karo", "meaning batao"],
  summarization: ["summarize", "summary", "short mein", "सारांश", "संक्षेप में"],
  file_help: ["pdf", "document", "file read", "read this file", "फाइल पढ़ो", "दस्तावेज"],
  image_help: ["what is in this image", "photo mein kya", "image mein kya", "इस फोटो में", "तस्वीर में"],
  general: []
});

const GREETING_ONLY = new Set([
  "hi", "hello", "hey", "hiya", "namaste", "namaskar", "good morning",
  "good afternoon", "good evening", "salam", "assalamualaikum",
  "नमस्ते", "नमस्कार", "सुप्रभात", "السلام علیکم"
]);

const ROUTES = Object.freeze({
  greeting: "conversation",
  help: "conversation",
  memory_followup: "conversation_with_context",
  explain: "reasoning",
  translation: "language",
  summarization: "reasoning",
  file_help: "file_service",
  image_help: "image_understanding",
  website_help: "knowledge",
  news: "news_service",
  creator_title: "creator",
  creator_description: "creator",
  creator_hashtags: "creator",
  creator_script: "creator",
  creator_thumbnail: "image_service",
  creator_image: "image_service",
  creator_logo: "image_service",
  creator_poster: "image_service",
  creator_banner: "image_service",
  creator_caption: "creator",
  coding: "technical_knowledge",
  technical_help: "technical_knowledge",
  education: "knowledge",
  government: "knowledge",
  contact: "knowledge",
  general: "conversation"
});

const REQUEST_PATTERNS = Object.freeze({
  create: ["create", "generate", "make", "write", "draft", "banao", "बनाओ", "लिखो"],
  how_to: ["how", "how to", "kaise", "कैसे", "कसरी"],
  question: ["what", "what is", "why", "when", "where", "kya", "क्या", "क्यों", "कब", "कहाँ"],
  problem_solving: ["fix", "repair", "solve", "debug", "troubleshoot", "ठीक करो", "समाधान"],
  compare: ["compare", "difference", "better", "versus", "vs", "तुलना", "फर्क"],
  explain: ["explain", "describe", "samjhao", "समझाओ", "विस्तार से"]
});

const LANGUAGE_NAMES = Object.freeze({
  hi: "Hindi", en: "English", ne: "Nepali", "roman-ne": "Roman Nepali",
  hinglish: "Roman Hindi / Hinglish", bn: "Bengali", as: "Assamese",
  pa: "Punjabi", "roman-pa": "Roman Punjabi", gu: "Gujarati", mr: "Marathi",
  or: "Odia", ta: "Tamil", te: "Telugu", kn: "Kannada", ml: "Malayalam",
  ur: "Urdu", "roman-ur": "Roman Urdu", ar: "Arabic", sd: "Sindhi", ps: "Pashto"
});

function isObject(value) {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function boundedNumber(value, fallback, min, max) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
}

function clean(value, limit = DEFAULT_CONFIG.maxMessageLength) {
  if (typeof value !== "string") return "";
  return value.replace(/\u0000/g, "").replace(/\r\n?/g, "\n").trim().slice(0, limit);
}

function normalize(value, limit = DEFAULT_CONFIG.maxIntentTextLength) {
  return clean(value, limit)
    .toLocaleLowerCase()
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}\s_-]/gu, " ")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasPhrase(text, phrase) {
  const normalizedText = normalize(text);
  const normalizedPhrase = normalize(phrase);
  if (!normalizedText || !normalizedPhrase) return false;
  const pattern = new RegExp(
    `(^|[^\\p{L}\\p{N}])${escapeRegex(normalizedPhrase)}(?=$|[^\\p{L}\\p{N}])`,
    "u"
  );
  return pattern.test(normalizedText);
}

function matchesAny(text, phrases = []) {
  return phrases.some(phrase => hasPhrase(text, phrase));
}

function extractMessage(input, maxLength) {
  if (typeof input === "string") return clean(input, maxLength);
  if (!isObject(input)) return "";
  return clean(input.message ?? input.query ?? input.text ?? "", maxLength);
}

function normalizeLanguageCode(value, languageEngine) {
  if (typeof value !== "string" || !value.trim()) return null;
  const alias = LANGUAGE_ALIASES[value.trim().toLowerCase()];
  const normalized = languageEngine.normalizeCode(alias || value.trim());
  return normalized || alias || null;
}

function resolveLanguage(input, message, languageEngine, defaultLanguage) {
  const requested = isObject(input) ? input.language : null;
  if (typeof requested === "string" && requested.trim() && requested !== "auto") {
    const code = normalizeLanguageCode(requested, languageEngine);
    if (code) return code;
  }
  try {
    return languageEngine.detect(message) || defaultLanguage;
  } catch {
    return defaultLanguage;
  }
}

function classifyIntent(message) {
  const text = normalize(message);
  if (!text) return "general";

  // Specific follow-up and task intents are checked before broad categories.
  const priority = [
    "memory_followup", "translation", "summarization", "file_help", "image_help", "website_help",
    "creator_thumbnail", "creator_image", "creator_logo", "creator_poster",
    "creator_banner", "creator_script", "creator_title", "creator_description",
    "creator_hashtags", "creator_caption", "coding", "technical_help", "news",
    "government", "education", "contact", "help"
  ];
  for (const intent of priority) {
    if (matchesAny(text, INTENT_GROUPS[intent] || [])) return intent;
  }

  if (GREETING_ONLY.has(text)) return "greeting";
  if (/^(hi|hello|hey|namaste|namaskar)\s+(bhai|bro|there|dost)$/u.test(text)) return "greeting";
  if (matchesAny(text, INTENT_GROUPS.explain)) return "explain";
  return "general";
}

function detectRequestType(message) {
  for (const [type, phrases] of Object.entries(REQUEST_PATTERNS)) {
    if (matchesAny(message, phrases)) return type;
  }
  return "general";
}

function decideRoute(intent) {
  return ROUTES[intent] || "conversation";
}

function detectConversationSignals(message) {
  const text = normalize(message);
  const followUp = matchesAny(text, [
    "and", "also", "what about", "then", "next", "same", "that one", "it", "usko",
    "isko", "aur", "phir", "wahi", "same one", "continue", "आगे", "उसको", "इसे", "और"
  ]);
  const asksDetail = matchesAny(text, [
    "detail", "detailed", "long answer", "explain", "step by step", "full details",
    "lambi", "bistar se", "विस्तार", "पूरी जानकारी", "डिटेल", "समझाओ"
  ]);
  const asksShort = matchesAny(text, ["short", "brief", "one line", "short mein", "संक्षेप", "छोटा जवाब"]);
  const asksExamples = matchesAny(text, ["example", "examples", "उदाहरण", "misal"]);
  const asksSteps = matchesAny(text, ["step by step", "steps", "steps mein", "चरणबद्ध", "एक-एक करके"]);
  const asksComparison = detectRequestType(message) === "compare";
  const asksCurrent = matchesAny(text, ["today", "latest", "now", "current", "live", "aaj", "abhi", "आज", "ताजा", "वर्तमान"]);
  const asksAction = matchesAny(text, ["do it", "start", "replace", "update", "करो", "शुरू", "बदल दो", "अपडेट"]);
  return { followUp, asksDetail, asksShort, asksExamples, asksSteps, asksComparison, asksCurrent, asksAction };
}

function sanitizeHistory(history, currentMessage, config) {
  if (!Array.isArray(history) || config.maxHistoryItems <= 0) return [];
  const current = normalize(currentMessage, config.maxHistoryMessageLength);
  const valid = history
    .filter(isObject)
    .map(item => {
      const role = item.role === "assistant" || item.role === "model" ? "model" :
        item.role === "user" ? "user" : null;
      const text = clean(
        typeof item.content === "string" ? item.content :
        typeof item.message === "string" ? item.message :
        typeof item.text === "string" ? item.text : "",
        config.maxHistoryMessageLength
      );
      return role && text ? { role, parts: [{ text }] } : null;
    })
    .filter(Boolean);

  // Do not duplicate the current turn if the browser included it in history.
  while (valid.length && valid[valid.length - 1].role === "user" &&
    normalize(valid[valid.length - 1].parts[0].text) === current) {
    valid.pop();
  }
  return valid.slice(-config.maxHistoryItems);
}

function extractContextText(context, maxLength) {
  if (typeof context === "string") return clean(context, maxLength);
  if (!isObject(context)) return "";
  const candidates = [context.summary, context.text, context.content, context.memorySummary];
  const selected = candidates.find(value => typeof value === "string" && value.trim());
  if (selected) return clean(selected, maxLength);
  if (Array.isArray(context.facts)) {
    return context.facts
      .filter(item => typeof item === "string")
      .slice(0, 30)
      .map(item => `- ${clean(item, 500)}`)
      .join("\n")
      .slice(0, maxLength);
  }
  return "";
}

function extractKnowledgeAnswer(knowledge, maxLength) {
  if (typeof knowledge === "string") return clean(knowledge, maxLength);
  if (!isObject(knowledge)) return "";
  for (const key of ["answer", "content", "text", "summary"]) {
    if (typeof knowledge[key] === "string" && knowledge[key].trim()) {
      return clean(knowledge[key], maxLength);
    }
  }
  return "";
}

function extractKnowledgeSources(knowledge, limit) {
  if (!isObject(knowledge) || !Array.isArray(knowledge.sources)) return [];
  return knowledge.sources.filter(isObject).slice(0, limit).map(source => ({
    title: clean(source.title || source.name || "Source", 180),
    url: clean(source.url || source.href || "", 1000),
    snippet: clean(source.snippet || source.description || "", 500)
  }));
}

function getGreeting(language) {
  const greetings = {
    hi: "नमस्ते! बताइए, आज मैं आपकी किस काम में मदद करूँ?",
    ne: "नमस्कार! आज म तपाईंलाई के काममा सहयोग गरूँ?",
    "roman-ne": "Namaskar! Aaja ma tapai lai ke kaam ma sahayog garum?",
    hinglish: "Namaste bhai! Batao, aaj kis cheez mein help chahiye?",
    en: "Hello! What would you like help with today?",
    bn: "নমস্কার! আজ আপনাকে কীভাবে সাহায্য করতে পারি?",
    as: "নমস্কাৰ! আজি আপোনাক কেনেকৈ সহায় কৰিব পাৰোঁ?",
    pa: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਅੱਜ ਮੈਂ ਤੁਹਾਡੀ ਕਿਵੇਂ ਮਦਦ ਕਰ ਸਕਦਾ ਹਾਂ?",
    gu: "નમસ્તે! આજે હું તમારી કેવી રીતે મદદ કરી શકું?",
    mr: "नमस्कार! आज मी तुमची कशी मदत करू शकतो?",
    or: "ନମସ୍କାର! ଆଜି ମୁଁ ଆପଣଙ୍କୁ କିପରି ସାହାଯ୍ୟ କରିପାରିବି?",
    ta: "வணக்கம்! இன்று நான் உங்களுக்கு எப்படி உதவலாம்?",
    te: "నమస్కారం! ఈ రోజు మీకు ఎలా సహాయం చేయగలను?",
    kn: "ನಮಸ್ಕಾರ! ಇಂದು ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ?",
    ml: "നമസ്കാരം! ഇന്ന് നിങ്ങളെ എങ്ങനെ സഹായിക്കാം?",
    ur: "السلام علیکم! آج میں آپ کی کیا مدد کر سکتا ہوں؟",
    ar: "مرحباً! كيف يمكنني مساعدتك اليوم؟"
  };
  return greetings[language] || greetings.en;
}

function getHelpMessage(language) {
  const common = [
    "• ZIWAN YATTRA website aur uske tools ki jankari",
    "• YouTube titles, descriptions, hashtags aur scripts",
    "• Coding, website aur technical troubleshooting",
    "• Translation, explanation aur learning",
    "• Uploaded text, documents ya images ko samajhne mein madad jab sambandhit feature connected ho",
    "• Available verified information par based answers"
  ];
  if (language === "hi") {
    return [
      "मैं इन कामों में मदद कर सकता हूँ:",
      "• ZIWAN YATTRA वेबसाइट और उसके टूल्स की जानकारी",
      "• YouTube टाइटल, डिस्क्रिप्शन, हैशटैग और स्क्रिप्ट",
      "• कोडिंग, वेबसाइट और तकनीकी समस्याओं का समाधान",
      "• अनुवाद, समझाना और पढ़ाई में सहायता",
      "• अपलोड की गई फाइलों या तस्वीरों को समझने में मदद, यदि संबंधित सुविधा जुड़ी हो",
      "• उपलब्ध सत्यापित जानकारी पर आधारित जवाब"
    ].join("\n");
  }
  if (language === "ne") {
    return [
      "म यी कामहरूमा सहयोग गर्न सक्छु:",
      "• ZIWAN YATTRA वेबसाइट र यसका टुलहरूको जानकारी",
      "• YouTube शीर्षक, विवरण, ह्यासट्याग र स्क्रिप्ट",
      "• कोडिङ र प्राविधिक समस्या समाधान",
      "• अनुवाद, व्याख्या र सिकाइ",
      "• उपलब्ध प्रमाणित जानकारीमा आधारित उत्तर"
    ].join("\n");
  }
  if (["hinglish", "roman-ne", "roman-pa", "roman-ur"].includes(language)) {
    return ["Main in kaamon mein madad kar sakta hoon:", ...common].join("\n");
  }
  return [
    "I can help with:",
    "• ZIWAN YATTRA website information and tools",
    "• YouTube titles, descriptions, hashtags and scripts",
    "• Coding, website and technical troubleshooting",
    "• Translation, explanations and learning",
    "• Understanding uploaded text, documents or images when the relevant feature is connected",
    "• Answers based on available verified information"
  ].join("\n");
}

function makeFallback(intent, language) {
  const hindiLike = ["hi", "hinglish", "roman-ne", "ne", "roman-pa", "roman-ur"].includes(language);
  const romanLike = ["hinglish", "roman-ne", "roman-pa", "roman-ur"].includes(language);
  if (intent === "greeting") return getGreeting(language);
  if (intent === "help") return getHelpMessage(language);
  if (intent.startsWith("creator_") && ["creator_image", "creator_thumbnail", "creator_logo", "creator_poster", "creator_banner"].includes(intent)) {
    if (language === "hi") return "अपना विषय, फोटो या डिज़ाइन का विचार भेजिए। मैं डिज़ाइन की योजना और prompt तैयार करने में मदद कर सकता हूँ। असली तस्वीर बनाने के लिए image-generation service जुड़ी होनी चाहिए।";
    if (language === "ne") return "आफ्नो विषय, फोटो वा डिजाइनको विचार पठाउनुहोस्। वास्तविक तस्वीर बनाउन image-generation सेवा जोडिएको हुनुपर्छ।";
    return hindiLike
      ? "Apna topic, photo ya design ka idea bhejiye. Main design brief aur prompt taiyar karne mein madad kar sakta hoon. Actual image banane ke liye image-generation service connected honi chahiye."
      : "Share your topic, reference photo or design idea. I can prepare a design brief and prompt; actual image creation requires a connected image-generation service.";
  }
  if (intent.startsWith("creator_")) {
    if (language === "hi") return "बिल्कुल! अपना वीडियो विषय, दर्शक और जरूरी जानकारी भेजिए। मैं आपके लिए सामग्री तैयार करने में मदद करूँगा।";
    if (language === "ne") return "अवश्य! आफ्नो भिडियोको विषय, दर्शक र आवश्यक विवरण पठाउनुहोस्। म सामग्री तयार गर्न सहयोग गर्नेछु।";
    return hindiLike
      ? "Bilkul! Apna video topic, audience aur zaroori details bhejiye. Main content taiyar karne mein madad karunga."
      : "Sure. Share your video topic, audience and any requirements, and I can help prepare the content.";
  }
  if (intent === "news") {
    if (language === "hi") return "आज की सत्यापित खबर बताने के लिए लाइव न्यूज़ स्रोत या नवीनतम लेख की पहुँच चाहिए। बिना जाँच के मैं ब्रेकिंग न्यूज़ नहीं बनाऊँगा।";
    if (language === "ne") return "आजको प्रमाणित समाचार दिन प्रत्यक्ष समाचार स्रोत वा नयाँ लेखमा पहुँच चाहिन्छ। पुष्टि नगरी समाचार बनाउँदिनँ।";
    return hindiLike
      ? "Aaj ki verified news batane ke liye live news source ya latest article access chahiye. Bina verification ke main breaking news nahi banaunga."
      : "Current news requires access to a live, verifiable news source. I will not invent breaking news.";
  }
  if (intent === "coding" || intent === "technical_help") {
    if (language === "hi") return "त्रुटि संदेश, संबंधित code या screenshot साझा कीजिए। मैं पहले कारण समझूँगा, फिर सुरक्षित तरीके से समाधान बताऊँगा।";
    if (language === "ne") return "त्रुटि सन्देश, सम्बन्धित code वा screenshot पठाउनुहोस्। म पहिले कारण बुझेर सुरक्षित समाधान बताउनेछु।";
    return hindiLike
      ? "Error message, relevant code ya screenshot share kijiye. Main pehle cause samjhoonga, phir safe step-by-step fix bataunga."
      : "Share the error message, relevant code or screenshot. I can help identify the cause and work through a safe fix step by step.";
  }
  if (intent === "file_help") {
    if (language === "hi") return "फ़ाइल अपलोड कीजिए और बताइए कि उसका सारांश, अनुवाद या कोई खास जानकारी चाहिए।";
    if (language === "ne") return "फाइल अपलोड गरेर त्यसको सारांश, अनुवाद वा कुन जानकारी चाहिन्छ बताउनुहोस्।";
    return hindiLike
      ? "File upload kijiye aur bataiye ki uska summary, translation ya kisi specific detail ki zaroorat hai."
      : "Upload the file and tell me whether you need a summary, translation or a specific detail extracted.";
  }
  if (intent === "image_help") {
    if (language === "hi") return "तस्वीर अपलोड कीजिए। यदि image understanding सुविधा जुड़ी है, तो मैं उसमें दिख रही चीजों का वर्णन और विश्लेषण कर सकता हूँ।";
    if (language === "ne") return "तस्वीर अपलोड गर्नुहोस्। image understanding सुविधा जोडिएको भए म त्यसमा देखिएका कुराहरू वर्णन गर्न सक्छु।";
    return hindiLike
      ? "Photo upload kijiye. Agar image understanding feature connected hai, main usmein dikh rahi cheezon ko samajhne mein madad kar sakta hoon."
      : "Please upload the image. If image understanding is connected, I can help describe and analyze its visible contents.";
  }
  if (intent === "memory_followup") {
    return hindiLike
      ? "Main isi chat mein available pichhle messages ka context dekh sakta hoon. Agar purani chat ka context yahan nahi aaya hai, to uski ek chhoti detail bata dijiye."
      : "I can use the previous messages supplied in this conversation. If an older chat is not included here, share one small detail so I can identify what you mean.";
  }
  if (language === "ne" || language === "roman-ne") {
    return "म तपाईंको प्रश्न बुझ्ने प्रयास गर्दैछु। कृपया अलि थप विवरण दिनुहोस्, ताकि सही सहयोग गर्न सकूँ।";
  }
  return hindiLike
    ? "Main aapka sawaal samajh raha hoon. Thodi aur detail bataiye, taaki main sahi aur useful jawab de sakoon."
    : "I understand the question, but need a little more detail to give you an accurate and useful answer.";
}

function buildTaskPlan(analysis) {
  const plan = [];
  if (analysis.requestType === "problem_solving") {
    plan.push("Clarify the observed problem and expected result.");
    plan.push("Inspect the supplied evidence, error message or relevant code.");
    plan.push("Separate confirmed facts from possible causes.");
    plan.push("Recommend the smallest safe fix first.");
    plan.push("Verify the result before claiming the issue is resolved.");
  } else if (analysis.requestType === "create") {
    plan.push("Identify the requested output and intended audience.");
    plan.push("Collect essential constraints and format requirements.");
    plan.push("Prepare the requested artifact or content.");
    plan.push("Check completeness, language and factual accuracy.");
  } else if (analysis.requestType === "compare") {
    plan.push("Identify the options and comparison criteria.");
    plan.push("Compare like-for-like facts and note missing data.");
    plan.push("Explain trade-offs without inventing values.");
  } else if (analysis.requestType === "how_to") {
    plan.push("Confirm the goal and starting point.");
    plan.push("Give ordered steps with prerequisites and cautions.");
    plan.push("Include a verification step at the end.");
  }
  return plan;
}

function buildReasoningFrame(analysis, signals) {
  return {
    objective: analysis.intent,
    taskType: analysis.requestType,
    route: analysis.route,
    language: analysis.language,
    responsePreference: signals.asksShort ? "concise" : signals.asksDetail ? "detailed" : "adaptive",
    includeExamples: signals.asksExamples,
    includeSteps: signals.asksSteps || analysis.requestType === "how_to" || analysis.requestType === "problem_solving",
    compareOptions: signals.asksComparison,
    verifyCurrentFacts: signals.asksCurrent,
    plan: buildTaskPlan(analysis)
  };
}

function createBrain(options = {}) {
  const config = Object.freeze({
    ...DEFAULT_CONFIG,
    ...options,
    maxMessageLength: boundedNumber(options.maxMessageLength, DEFAULT_CONFIG.maxMessageLength, 100, 20000),
    maxHistoryItems: boundedNumber(options.maxHistoryItems, DEFAULT_CONFIG.maxHistoryItems, 0, 50),
    maxHistoryMessageLength: boundedNumber(options.maxHistoryMessageLength, DEFAULT_CONFIG.maxHistoryMessageLength, 100, 12000),
    maxContextLength: boundedNumber(options.maxContextLength, DEFAULT_CONFIG.maxContextLength, 500, 30000),
    maxKnowledgeLength: boundedNumber(options.maxKnowledgeLength, DEFAULT_CONFIG.maxKnowledgeLength, 500, 30000),
    maxKnowledgeSources: boundedNumber(options.maxKnowledgeSources, DEFAULT_CONFIG.maxKnowledgeSources, 0, 20)
  });
  const languageEngine = createLanguage({ defaultLanguage: config.defaultLanguage || "en" });

  function understand(input = {}) {
    const message = extractMessage(input, config.maxMessageLength);
    return classifyIntent(message);
  }

  function analyze(input = {}) {
    const message = extractMessage(input, config.maxMessageLength);
    const language = resolveLanguage(input, message, languageEngine, config.defaultLanguage);
    const intent = typeof input.intent === "string" && input.intent.trim()
      ? input.intent.trim().slice(0, 80)
      : classifyIntent(message);
    const route = decideRoute(intent);
    const signals = detectConversationSignals(message);
    const history = sanitizeHistory(input.history, message, config);
    const contextText = extractContextText(input.context, config.maxContextLength);
    const knowledgeText = extractKnowledgeAnswer(input.knowledge, config.maxKnowledgeLength);
    const analysis = {
      brand: config.brand,
      website: config.website,
      language,
      languageName: LANGUAGE_NAMES[language] || language,
      intent,
      requestType: detectRequestType(message),
      route,
      messageLength: message.length,
      historyCount: history.length,
      hasContext: Boolean(contextText),
      hasKnowledge: Boolean(knowledgeText),
      needsKnowledge: route === "knowledge" || route === "technical_knowledge",
      needsCreator: route === "creator",
      needsImageService: route === "image_service",
      needsNewsService: route === "news_service",
      needsFileService: route === "file_service",
      needsImageUnderstanding: route === "image_understanding",
      signals,
      reasoning: null
    };
    analysis.reasoning = buildReasoningFrame(analysis, signals);
    return analysis;
  }

  async function respond(input = {}) {
    const message = extractMessage(input, config.maxMessageLength);
    const analysis = analyze(input);
    const intent = analysis.intent;
    const language = analysis.language;

    // Keep the local fallback useful and conservative. The live provider is
    // called by service-ai.js before this method in the normal request flow.
    if (intent === "greeting" && config.enableLocalGreeting) {
      return {
        answer: getGreeting(language), intent, language, sources: [],
        route: analysis.route, answeredFrom: "conversation_fallback", analysis
      };
    }
    if (intent === "help" && config.enableLocalHelp) {
      return {
        answer: getHelpMessage(language), intent, language, sources: [],
        route: analysis.route, answeredFrom: "conversation_fallback", analysis
      };
    }

    const knowledgeAnswer = extractKnowledgeAnswer(input.knowledge, config.maxKnowledgeLength);
    const sources = extractKnowledgeSources(input.knowledge, config.maxKnowledgeSources);
    if (knowledgeAnswer) {
      return {
        answer: knowledgeAnswer, intent, language, sources,
        route: analysis.route, answeredFrom: "knowledge_fallback", analysis
      };
    }

    return {
      answer: makeFallback(intent, language), intent, language, sources: [],
      route: analysis.route, answeredFrom: "local_fallback", analysis
    };
  }

  async function process(input = {}) {
    const normalizedInput = isObject(input) ? input : { message: input };
    const analysis = analyze(normalizedInput);
    const result = await respond({
      ...normalizedInput,
      intent: analysis.intent,
      language: analysis.language
    });
    return { ...result, analysis };
  }

  function prepare(input = {}) {
    const normalizedInput = isObject(input) ? input : { message: input };
    const analysis = analyze(normalizedInput);
    const message = extractMessage(normalizedInput, config.maxMessageLength);
    const history = sanitizeHistory(normalizedInput.history, message, config);
    const context = extractContextText(normalizedInput.context, config.maxContextLength);
    const knowledge = extractKnowledgeAnswer(normalizedInput.knowledge, config.maxKnowledgeLength);
    return {
      analysis,
      message,
      language: analysis.language,
      intent: analysis.intent,
      route: analysis.route,
      history,
      context,
      knowledge,
      signals: analysis.signals,
      reasoning: analysis.reasoning
    };
  }

  return Object.freeze({
    understand,
    analyze,
    respond,
    process,
    prepare,
    getGreeting,
    getHelpMessage,
    detectLanguage: message => {
      try { return languageEngine.detect(clean(message, config.maxMessageLength)); }
      catch { return config.defaultLanguage || "en"; }
    },
    classifyIntent,
    decideRoute,
    sanitizeHistory: history => sanitizeHistory(history, "", config),
    getLanguageName: code => LANGUAGE_NAMES[normalizeLanguageCode(code, languageEngine) || code] || code || "Unknown",
    version: "2.1.0"
  });
}

export { createBrain, classifyIntent, decideRoute, detectRequestType, sanitizeHistory };
export default createBrain;
