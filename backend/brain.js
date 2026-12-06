/**
 * ZIWAN YATTRA AI — BRAIN ENGINE
 * Version: 1.1.0
 *
 * Compatible with service-ai.js:
 *   brain.understand()
 *   brain.analyze()
 *   brain.respond()
 *   brain.process()
 *
 * Uses the original backend/language.js as the single language engine.
 * Rule-based foundation; a real AI provider can be connected later.
 */

import { createLanguage } from "./language.js";

const BRAIN_CONFIG = Object.freeze({
  brand: "ZIWAN YATTRA",
  website: "https://ziwanyattra.com",
  maxMessageLength: 4000,
  maxKnowledgeSources: 5
});

const languageEngine = createLanguage({ defaultLanguage: "en" });

// ------------------------------------------------------
// 1. TEXT HELPERS
// ------------------------------------------------------

function clean(value, limit = BRAIN_CONFIG.maxMessageLength) {
  if (typeof value !== "string") return "";
  const safeLimit = Number.isFinite(Number(limit))
    ? Math.max(0, Math.min(20000, Number(limit)))
    : BRAIN_CONFIG.maxMessageLength;

  return value.replace(/\u0000/g, "").trim().slice(0, safeLimit);
}

function normalize(value, limit = BRAIN_CONFIG.maxMessageLength) {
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

/**
 * Match whole words/phrases only.
 * Prevents "hi" matching inside "this" and "help" inside "helpful".
 */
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

function extractText(input, maxLength) {
  if (typeof input === "string") return clean(input, maxLength);
  if (!input || typeof input !== "object") return "";
  return clean(input.message ?? input.query ?? "", maxLength);
}

function isObject(value) {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

// ------------------------------------------------------
// 2. LANGUAGE — DELEGATE TO ORIGINAL language.js
// ------------------------------------------------------

function resolveLanguage(input, message) {
  const requested = isObject(input) ? input.language : null;

  if (typeof requested === "string" && requested.trim() && requested !== "auto") {
    const normalized = languageEngine.normalizeCode(requested);
    if (normalized) return normalized;
  }

  return languageEngine.detect(message);
}

// ------------------------------------------------------
// 3. INTENT DICTIONARY
// Specific intents are checked before broad intents.
// Greetings are only used for short greeting-only messages.
// ------------------------------------------------------

const INTENTS = Object.freeze({
  website_help: [
    "website help", "site help", "website", "website problem",
    "ziwan yattra", "ziwanyattra", "वेबसाइट", "साइट"
  ],
  news: [
    "latest news", "breaking news", "daily updates", "news",
    "समाचार", "ताजा खबर", "ब्रेकिंग न्यूज़", "खबर"
  ],
  creator_title: [
    "youtube title", "video title", "title generator",
    "title ideas", "टाइटल", "शीर्षक"
  ],
  creator_description: [
    "video description", "youtube description", "description",
    "विवरण", "डिस्क्रिप्शन"
  ],
  creator_hashtags: [
    "hash tags", "hashtags", "hashtag generator", "hashtag",
    "हैशटैग"
  ],
  creator_script: [
    "video script", "voice over", "script", "स्क्रिप्ट"
  ],
  creator_thumbnail: [
    "youtube thumbnail", "video cover", "thumbnail", "थंबनेल", "थम्बनेल"
  ],
  creator_image: [
    "image generation", "generate image", "create image",
    "photo edit", "edit photo", "background remove",
    "फोटो बनाओ", "फोटो एडिट"
  ],
  creator_logo: [
    "brand logo", "logo design", "logo", "लोगो बनाओ", "लोगो डिजाइन"
  ],
  creator_poster: [
    "news poster", "poster design", "poster", "पोस्टर बनाओ", "पोस्टर डिजाइन"
  ],
  coding: [
    "node js", "node.js", "javascript", "programming", "coding",
    "code", "html", "css", "backend", "frontend", "api",
    "कोडिंग", "कोड"
  ],
  technical_help: [
    "not working", "काम नहीं कर रहा", "electrician", "plumber",
    "wiring", "mcb", "rccb", "error", "bug", "problem",
    "issue", "repair", "समस्या", "दिक्कत"
  ],
  education: [
    "education", "study", "learning", "school", "student",
    "पढ़ाई", "शिक्षा", "सीखना"
  ],
  government: [
    "government scheme", "birth certificate", "pan card",
    "government service", "certificate", "सरकारी योजना",
    "जन्म प्रमाण पत्र", "सरकारी सेवा", "आधार कार्ड"
  ],
  contact: [
    "phone number", "contact", "email", "whatsapp",
    "संपर्क", "ईमेल", "फोन नंबर"
  ],
  help: [
    "what can you do", "how can you help", "help me",
    "मदद करो", "क्या कर सकते हो", "कैसे मदद"
  ]
});

const GREETING_ONLY = [
  "hi", "hello", "hey", "hiya", "namaste", "namaskar",
  "good morning", "good afternoon", "good evening",
  "salam", "assalamualaikum", "नमस्ते", "नमस्कार",
  "सुप्रभात", "السلام علیکم"
];

function classifyIntent(message) {
  const text = normalize(message);
  if (!text) return "general";

  // Do not let a greeting keyword override a real request.
  for (const [intent, phrases] of Object.entries(INTENTS)) {
    if (matchesAny(text, phrases)) return intent;
  }

  if (GREETING_ONLY.some(greeting => normalize(greeting) === text)) {
    return "greeting";
  }

  // A greeting followed only by a person's friendly address remains a greeting.
  if (/^(hi|hello|hey|namaste|namaskar)\s+(bhai|bro|there)$/u.test(text)) {
    return "greeting";
  }

  return "general";
}

// ------------------------------------------------------
// 4. REQUEST TYPE AND ROUTING
// ------------------------------------------------------

function detectRequestType(message) {
  const text = normalize(message);

  if (matchesAny(text, ["create", "generate", "make", "banao", "बनाओ"])) return "create";
  if (matchesAny(text, ["how", "how to", "kaise", "कैसे"])) return "how_to";
  if (matchesAny(text, ["what", "what is", "kya", "क्या"])) return "question";
  if (matchesAny(text, ["fix", "repair", "solve", "ठीक करो"])) return "problem_solving";
  return "general";
}

const ROUTES = Object.freeze({
  greeting: "conversation",
  help: "conversation",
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
  coding: "technical_knowledge",
  technical_help: "technical_knowledge",
  education: "knowledge",
  government: "knowledge",
  contact: "knowledge",
  general: "knowledge"
});

function decideRoute(intent) {
  return ROUTES[intent] || "knowledge";
}

// ------------------------------------------------------
// 5. LANGUAGE-SPECIFIC RESPONSES
// ------------------------------------------------------

function getGreeting(language) {
  const messages = {
    hi: "नमस्ते! मैं ZIWAN YATTRA AI Assistant हूँ। बताइए, मैं आपकी क्या मदद कर सकता हूँ?",
    ne: "नमस्कार! म ZIWAN YATTRA AI Assistant हुँ। म तपाईंलाई कसरी सहयोग गर्न सक्छु?",
    "roman-ne": "Namaskar! Ma ZIWAN YATTRA AI Assistant hoon. Ma tapai lai kasari sahayog garna sakchhu?",
    hinglish: "Namaste bhai! Main ZIWAN YATTRA AI Assistant hoon. Bataiye, main aapki kya madad kar sakta hoon?",
    en: "Hello! I am the ZIWAN YATTRA AI Assistant. How can I help you today?",
    bn: "নমস্কার! আমি ZIWAN YATTRA AI Assistant। আপনাকে কীভাবে সাহায্য করতে পারি?",
    as: "নমস্কাৰ! মই ZIWAN YATTRA AI Assistant। আপোনাক কেনেকৈ সহায় কৰিব পাৰোঁ?",
    pa: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ ZIWAN YATTRA AI Assistant ਹਾਂ। ਮੈਂ ਤੁਹਾਡੀ ਕਿਵੇਂ ਮਦਦ ਕਰ ਸਕਦਾ ਹਾਂ?",
    "roman-pa": "Sat Sri Akal! Main ZIWAN YATTRA AI Assistant haan. Main tuhadi kiven madad kar sakda haan?",
    gu: "નમસ્તે! હું ZIWAN YATTRA AI Assistant છું. હું તમારી કેવી રીતે મદદ કરી શકું?",
    mr: "नमस्कार! मी ZIWAN YATTRA AI Assistant आहे. मी तुमची कशी मदत करू शकतो?",
    or: "ନମସ୍କାର! ମୁଁ ZIWAN YATTRA AI Assistant। ମୁଁ ଆପଣଙ୍କୁ କିପରି ସାହାଯ୍ୟ କରିପାରିବି?",
    ta: "வணக்கம்! நான் ZIWAN YATTRA AI Assistant. உங்களுக்கு எப்படி உதவலாம்?",
    te: "నమస్కారం! నేను ZIWAN YATTRA AI Assistant. మీకు ఎలా సహాయం చేయగలను?",
    kn: "ನಮಸ್ಕಾರ! ನಾನು ZIWAN YATTRA AI Assistant. ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ?",
    ml: "നമസ്കാരം! ഞാൻ ZIWAN YATTRA AI Assistant ആണ്. നിങ്ങളെ എങ്ങനെ സഹായിക്കാം?",
    ur: "السلام علیکم! میں ZIWAN YATTRA AI Assistant ہوں۔ میں آپ کی کیا مدد کر سکتا ہوں؟",
    "roman-ur": "Assalamualaikum! Main ZIWAN YATTRA AI Assistant hoon. Main aapki kya madad kar sakta hoon?",
    ar: "مرحباً! أنا ZIWAN YATTRA AI Assistant. كيف يمكنني مساعدتك؟",
    sd: "سلام! مان ZIWAN YATTRA AI Assistant آهيان. مان توهان جي ڪهڙي مدد ڪري سگهان ٿو؟",
    ps: "سلام! زه د ZIWAN YATTRA AI Assistant یم. څنګه مرسته درسره کولی شم؟"
  };

  return messages[language] || messages.en;
}

function getHelpMessage(language) {
  if (language === "hi" || language === "hinglish" || language === "roman-ne") {
    return [
      "Main in kaamon mein madad kar sakta hoon:",
      "• ZIWAN YATTRA website aur uske tools ki jankari",
      "• YouTube titles, descriptions aur hashtags",
      "• Video scripts aur creative ideas",
      "• Coding aur technical problems",
      "• Available verified information par based answers"
    ].join("\n");
  }

  if (language === "ne") {
    return "म ZIWAN YATTRA वेबसाइट, टुलहरू, YouTube सामग्री, कोडिङ र प्राविधिक समस्यामा सहयोग गर्न सक्छु।";
  }

  if (language === "hi") {
    return [
      "मैं इन कामों में मदद कर सकता हूँ:",
      "• वेबसाइट और उसके टूल्स की जानकारी",
      "• YouTube टाइटल, डिस्क्रिप्शन और हैशटैग",
      "• वीडियो स्क्रिप्ट और क्रिएटिव आइडिया",
      "• कोडिंग और तकनीकी समस्याएँ",
      "• उपलब्ध सत्यापित जानकारी पर आधारित जवाब"
    ].join("\n");
  }

  return [
    "I can help with:",
    "• ZIWAN YATTRA website information and tools",
    "• YouTube titles, descriptions and hashtags",
    "• Video scripts and creative ideas",
    "• Coding and technical troubleshooting",
    "• Answers based on available verified information"
  ].join("\n");
}

// ------------------------------------------------------
// 6. KNOWLEDGE EXTRACTION AND FALLBACKS
// ------------------------------------------------------

function getKnowledgeAnswer(knowledge, maxLength) {
  if (typeof knowledge === "string") return clean(knowledge, maxLength);
  if (!isObject(knowledge)) return "";
  if (typeof knowledge.answer === "string") return clean(knowledge.answer, maxLength);
  if (typeof knowledge.content === "string") return clean(knowledge.content, maxLength);
  return "";
}

function getKnowledgeSources(knowledge, limit) {
  if (!isObject(knowledge) || !Array.isArray(knowledge.sources)) return [];
  return knowledge.sources
    .filter(source => isObject(source))
    .slice(0, limit);
}

function getFallback(intent, language) {
  const isHindiLike = ["hi", "hinglish", "roman-ne", "ne"].includes(language);

  if (intent === "greeting") return getGreeting(language);
  if (intent === "help") return getHelpMessage(language);

  if (["creator_thumbnail", "creator_image", "creator_logo", "creator_poster"].includes(intent)) {
    return isHindiLike
      ? "Apna topic, photo ya design ka idea share kijiye. Main design planning aur prompt banane mein madad kar sakta hoon. Actual image banane ke liye image-generation service connect honi zaroori hai."
      : "Share your topic, photo or design idea. I can help prepare the design brief and prompt. Actual image creation requires a connected image-generation service.";
  }

  if (intent.startsWith("creator_")) {
    return isHindiLike
      ? "Bilkul! Apna video topic ya content bhejiye. Main aapke liye creative content taiyar karne mein madad karunga."
      : "Sure! Share your video topic or content and I can help prepare the creative material.";
  }

  if (intent === "coding" || intent === "technical_help") {
    return isHindiLike
      ? "Main technical problem samajhne mein madad kar sakta hoon. Error message, code ya details share kijiye."
      : "I can help investigate the technical problem. Please share the error message, relevant code or details.";
  }

  if (intent === "news") {
    return isHindiLike
      ? "Latest news batane ke liye verified news source ya website ke latest articles ki access chahiye. Main bina verification ke breaking news nahi bataunga."
      : "To provide current news, I need access to verified news sources or the website's latest articles. I won't invent breaking news.";
  }

  if (language === "ne" || language === "roman-ne") {
    return "म तपाईंको प्रश्न बुझ्ने प्रयास गर्दैछु। कृपया अलि विस्तृत रूपमा बताउनुहोस्।";
  }

  return isHindiLike
    ? "Main aapka sawaal samajhne ki koshish kar raha hoon. Thoda aur detail mein bataiye, taaki main sahi madad kar sakoon."
    : "I need a little more detail to answer accurately. Could you explain what you want to know?";
}

// ------------------------------------------------------
// 7. BRAIN FACTORY
// ------------------------------------------------------

export function createBrain(options = {}) {
  const config = Object.freeze({
    ...BRAIN_CONFIG,
    ...options
  });

  function understand(input = {}) {
    const message = extractText(input, config.maxMessageLength);
    return classifyIntent(message);
  }

  function analyze(input = {}) {
    const message = extractText(input, config.maxMessageLength);
    const language = resolveLanguage(input, message);
    const intent = classifyIntent(message);
    const route = decideRoute(intent);

    return {
      brand: config.brand,
      language,
      intent,
      requestType: detectRequestType(message),
      route,
      messageLength: message.length,
      needsKnowledge: route === "knowledge",
      needsCreator: route === "creator",
      needsImageService: route === "image_service",
      needsNewsService: route === "news_service"
    };
  }

  async function respond(input = {}) {
    const message = extractText(input, config.maxMessageLength);
    const language = resolveLanguage(input, message);
    const intent = typeof input.intent === "string" && input.intent
      ? input.intent
      : classifyIntent(message);

    // Greetings/help are conversational intents: never let unrelated
    // knowledge snippets override these short social messages.
    if (intent === "greeting" || intent === "help") {
      return {
        answer: getFallback(intent, language),
        intent,
        language,
        sources: [],
        route: decideRoute(intent),
        answeredFrom: "conversation"
      };
    }

    const knowledgeAnswer = getKnowledgeAnswer(
      input.knowledge,
      Math.max(config.maxMessageLength, 6000)
    );
    const sources = getKnowledgeSources(
      input.knowledge,
      config.maxKnowledgeSources
    );

    if (knowledgeAnswer) {
      return {
        answer: knowledgeAnswer,
        intent,
        language,
        sources,
        route: decideRoute(intent),
        answeredFrom: "knowledge"
      };
    }

    return {
      answer: getFallback(intent, language),
      intent,
      language,
      sources: [],
      route: decideRoute(intent),
      answeredFrom: "fallback"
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

  return Object.freeze({
    understand,
    analyze,
    respond,
    process,
    detectLanguage: message => languageEngine.detect(message),
    classifyIntent,
    decideRoute
  });
}

export default createBrain;
