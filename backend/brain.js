
/**
 * ZIWAN YATTRA AI — BRAIN ENGINE
 * Version: 1.0.0
 *
 * Main responsibilities:
 * 1. Understand user messages.
 * 2. Identify user intent.
 * 3. Detect creator, website, technical and general questions.
 * 4. Decide which system should handle the request.
 * 5. Use verified knowledge when available.
 * 6. Avoid inventing facts, URLs or website features.
 *
 * Compatible with service-ai.js:
 *   brain.understand()
 *   brain.respond()
 *   brain.process()
 *
 * This is a rule-based foundation, not a replacement for an
 * advanced language model. An AI API can be connected later.
 */

const BRAIN_CONFIG = Object.freeze({
  brand: "ZIWAN YATTRA",
  website: "https://ziwanyattra.com",
  maxMessageLength: 4000,
  maxKnowledgeSources: 5
});

// ------------------------------------------------------
// 1. TEXT HELPERS
// ------------------------------------------------------

function clean(value, limit = 4000) {
  if (typeof value !== "string") return "";

  return value
    .replace(/\u0000/g, "")
    .trim()
    .slice(0, limit);
}

function normalize(value) {
  return clean(value)
    .toLocaleLowerCase()
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}\s_-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function matchesAny(message, words) {
  const text = normalize(message);

  return words.some(word =>
    text.includes(normalize(word))
  );
}

// ------------------------------------------------------
// 2. LANGUAGE DETECTION
// ------------------------------------------------------

function detectLanguage(message) {
  const text = clean(message);

  if (/[\u0900-\u097F]/u.test(text)) {
    return "hi";
  }

  if (/[\u0980-\u09FF]/u.test(text)) {
    return "bn";
  }

  if (/[\u0C80-\u0CFF]/u.test(text)) {
    return "kn";
  }

  if (/[\u0B80-\u0BFF]/u.test(text)) {
    return "ta";
  }

  if (/[\u0C00-\u0C7F]/u.test(text)) {
    return "te";
  }

  if (/[\u0D00-\u0D7F]/u.test(text)) {
    return "ml";
  }

  if (/[\u0600-\u06FF]/u.test(text)) {
    return "ar";
  }

  // Roman Hindi / Hinglish detection is approximate.
  const hinglishWords = [
    "bhai", "kya", "kaise", "kaisa", "hai",
    "hain", "mujhe", "mera", "meri", "batao",
    "chahiye", "karna", "karo", "nahi",
    "kyun", "ka", "ki", "ke", "acha"
  ];

  if (matchesAny(text, hinglishWords)) {
    return "hinglish";
  }

  return "en";
}

// ------------------------------------------------------
// 3. INTENT DICTIONARY
// ------------------------------------------------------

const INTENTS = {
  greeting: [
    "hello", "hi", "hey", "namaste",
    "नमस्ते", "नमस्कार", "salam",
    "good morning", "good evening"
  ],

  website_help: [
    "website", "website help", "site help",
    "ziwan yattra", "ziwanyattra",
    "वेबसाइट", "साइट", "वेबसाइट में मदद"
  ],

  news: [
    "news", "latest news", "breaking news",
    "daily updates", "समाचार", "खबर",
    "ताजा खबर", "ब्रेकिंग न्यूज़"
  ],

  creator_title: [
    "youtube title", "video title",
    "title generator", "टाइटल", "शीर्षक"
  ],

  creator_description: [
    "description", "video description",
    "youtube description", "विवरण",
    "डिस्क्रिप्शन"
  ],

  creator_hashtags: [
    "hashtag", "hashtags", "hash tags",
    "टैग", "हैशटैग"
  ],

  creator_script: [
    "script", "video script", "voice over",
    "स्क्रिप्ट", "वीडियो स्क्रिप्ट"
  ],

  creator_thumbnail: [
    "thumbnail", "youtube thumbnail",
    "थंबनेल", "थम्बनेल", "video cover"
  ],

  creator_image: [
    "image generation", "generate image",
    "create image", "photo edit",
    "edit photo", "background remove",
    "फोटो बनाओ", "फोटो एडिट"
  ],

  creator_logo: [
    "logo", "brand logo", "लोगो बनाओ",
    "लोगो डिजाइन"
  ],

  creator_poster: [
    "poster", "news poster", "पोस्टर बनाओ",
    "पोस्टर डिजाइन"
  ],

  coding: [
    "coding", "code", "html", "css",
    "javascript", "node js", "node.js",
    "backend", "frontend", "api",
    "programming", "कोड", "कोडिंग"
  ],

  technical_help: [
    "error", "bug", "problem", "issue",
    "not working", "काम नहीं कर रहा",
    "repair", "electrician", "plumber",
    "wiring", "mc b", "mcb"
  ],

  education: [
    "education", "study", "learning",
    "school", "student", "पढ़ाई",
    "शिक्षा", "सीखना"
  ],

  government: [
    "government", "government scheme",
    "certificate", "birth certificate",
    "aadhaar", "pan card", "सरकारी योजना",
    "जन्म प्रमाण पत्र", "सरकारी सेवा"
  ],

  contact: [
    "contact", "email", "phone number",
    "whatsapp", "संपर्क", "ईमेल"
  ],

  help: [
    "help", "what can you do",
    "how can you help", "मदद",
    "क्या कर सकते हो", "कैसे मदद"
  ]
};

// ------------------------------------------------------
// 4. INTENT CLASSIFICATION
// ------------------------------------------------------

function classifyIntent(message) {
  const text = clean(message);

  for (const [intent, keywords] of Object.entries(INTENTS)) {
    if (matchesAny(text, keywords)) {
      return intent;
    }
  }

  return "general";
}

// ------------------------------------------------------
// 5. REQUEST TYPE
// ------------------------------------------------------

function detectRequestType(message) {
  const text = normalize(message);

  if (
    text.includes("create") ||
    text.includes("generate") ||
    text.includes("banao") ||
    text.includes("बनाओ")
  ) {
    return "create";
  }

  if (
    text.includes("how") ||
    text.includes("kaise") ||
    text.includes("कैसे")
  ) {
    return "how_to";
  }

  if (
    text.includes("what") ||
    text.includes("kya") ||
    text.includes("क्या")
  ) {
    return "question";
  }

  if (
    text.includes("fix") ||
    text.includes("repair") ||
    text.includes("solve") ||
    text.includes("ठीक")
  ) {
    return "problem_solving";
  }

  return "general";
}

// ------------------------------------------------------
// 6. ROUTING DECISION
// ------------------------------------------------------

function decideRoute(intent) {
  const routes = {
    greeting: "conversation",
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
    help: "conversation",
    general: "knowledge"
  };

  return routes[intent] || "knowledge";
}

// ------------------------------------------------------
// 7. LANGUAGE RESPONSE HELPERS
// ------------------------------------------------------

function getGreeting(language) {
  if (language === "hi") {
    return "नमस्ते! मैं ZIWAN YATTRA AI Assistant हूँ। बताइए, मैं आपकी क्या मदद कर सकता हूँ?";
  }

  if (language === "hinglish") {
    return "Namaste bhai! Main ZIWAN YATTRA AI Assistant hoon. Bataiye, main aapki kya madad kar sakta hoon?";
  }

  if (language === "ne") {
    return "नमस्कार! म ZIWAN YATTRA AI Assistant हुँ। म तपाईंलाई कसरी सहयोग गर्न सक्छु?";
  }

  return "Hello! I am the ZIWAN YATTRA AI Assistant. How can I help you today?";
}

function getHelpMessage(language) {
  if (language === "hi") {
    return [
      "मैं इन कामों में मदद कर सकता हूँ:",
      "• वेबसाइट और उसके टूल्स की जानकारी",
      "• YouTube टाइटल, डिस्क्रिप्शन और हैशटैग",
      "• वीडियो स्क्रिप्ट और क्रिएटिव आइडिया",
      "• कोडिंग और वेबसाइट की समस्याएँ",
      "• उपलब्ध जानकारी के आधार पर सामान्य सवाल"
    ].join("\n");
  }

  if (language === "hinglish") {
    return [
      "Main in kaamon mein help kar sakta hoon:",
      "• Website aur tools ki information",
      "• YouTube title, description aur hashtags",
      "• Video script aur creative ideas",
      "• Coding aur website problems",
      "• Available knowledge ke basis par questions"
    ].join("\n");
  }

  return [
    "I can help with:",
    "• ZIWAN YATTRA website information and tools",
    "• YouTube titles, descriptions and hashtags",
    "• Video scripts and creative ideas",
    "• Coding and website troubleshooting",
    "• Questions using available verified knowledge"
  ].join("\n");
}

// ------------------------------------------------------
// 8. SAFE KNOWLEDGE EXTRACTION
// ------------------------------------------------------

function getKnowledgeAnswer(knowledge) {
  if (!knowledge) return "";

  if (typeof knowledge === "string") {
    return clean(knowledge, 6000);
  }

  if (typeof knowledge.answer === "string") {
    return clean(knowledge.answer, 6000);
  }

  if (typeof knowledge.content === "string") {
    return clean(knowledge.content, 6000);
  }

  return "";
}

function getKnowledgeSources(knowledge) {
  if (!knowledge || !Array.isArray(knowledge.sources)) {
    return [];
  }

  return knowledge.sources
    .slice(0, BRAIN_CONFIG.maxKnowledgeSources)
    .filter(source => source && typeof source === "object");
}

// ------------------------------------------------------
// 9. FALLBACK RESPONSES
// ------------------------------------------------------

function getFallback(intent, language) {
  if (intent === "greeting") {
    return getGreeting(language);
  }

  if (intent === "help") {
    return getHelpMessage(language);
  }

  if (intent === "creator_thumbnail" ||
      intent === "creator_image" ||
      intent === "creator_logo" ||
      intent === "creator_poster") {

    if (language === "hi" || language === "hinglish") {
      return "Aap apna topic, photo ya design ka idea share kijiye. Main design ke liye prompt aur planning mein madad kar sakta hoon. Actual image banane ke liye image-generation service connect honi zaroori hai.";
    }

    return "Share your topic, photo or design idea. I can help prepare the design brief and image prompt. Actual image creation requires a connected image-generation service.";
  }

  if (intent.startsWith("creator_")) {
    if (language === "hi" || language === "hinglish") {
      return "Bilkul! Apna video topic ya content bhejiye. Main aapke liye creative content taiyar karne mein madad karunga.";
    }

    return "Sure! Share your video topic or content and I can help prepare the creative material.";
  }

  if (intent === "coding" || intent === "technical_help") {
    if (language === "hi" || language === "hinglish") {
      return "Main technical problem samajhne mein madad kar sakta hoon. Error message, code ya screenshot ka detail share kijiye.";
    }

    return "I can help investigate the technical problem. Please share the error message, relevant code or details.";
  }

  if (intent === "news") {
    if (language === "hi" || language === "hinglish") {
      return "News ke liye mujhe verified news source ya website ke latest articles ki access chahiye. Main bina verification ke breaking news nahi bataunga.";
    }

    return "To provide current news, I need access to verified news sources or the website's latest articles. I won't invent breaking news.";
  }

  if (language === "hi" || language === "hinglish") {
    return "Main aapka sawaal samajhne ki koshish kar raha hoon. Thoda aur detail mein bataiye, taaki main sahi madad kar sakoon.";
  }

  if (language === "ne") {
    return "म तपाईंको प्रश्न बुझ्ने प्रयास गर्दैछु। कृपया अलि विस्तृत रूपमा बताउनुहोस्।";
  }

  return "I need a little more detail to answer accurately. Could you explain what you want to know?";
}

// ------------------------------------------------------
// 10. BRAIN FACTORY
// ------------------------------------------------------

export function createBrain(options = {}) {
  const config = {
    ...BRAIN_CONFIG,
    ...options
  };

  /**
   * Understand the message and return a stable intent string.
   * service-ai.js uses this result for tool matching.
   */
  function understand(input = {}) {
    const message = clean(input.message || input.query);

    const language =
      input.language && input.language !== "auto"
        ? input.language
        : detectLanguage(message);

    const intent = classifyIntent(message);
    const requestType = detectRequestType(message);
    const route = decideRoute(intent);

    return intent;
  }

  /**
   * Detailed analysis for future modules and debugging.
   */
  function analyze(input = {}) {
    const message = clean(input.message || input.query);
    const language =
      input.language && input.language !== "auto"
        ? input.language
        : detectLanguage(message);

    const intent = classifyIntent(message);

    return {
      brand: config.brand,
      language,
      intent,
      requestType: detectRequestType(message),
      route: decideRoute(intent),
      messageLength: message.length,
      needsKnowledge: decideRoute(intent) === "knowledge",
      needsCreator: decideRoute(intent) === "creator",
      needsImageService: decideRoute(intent) === "image_service",
      needsNewsService: decideRoute(intent) === "news_service"
    };
  }

  /**
   * Prepare a response using knowledge supplied by service-ai.js.
   * The brain does not invent facts when verified knowledge is missing.
   */
  async function respond(input = {}) {
    const message = clean(input.message);
    const language =
      input.language && input.language !== "auto"
        ? input.language
        : detectLanguage(message);

    const intent =
      typeof input.intent === "string"
        ? input.intent
        : classifyIntent(message);

    const knowledgeAnswer = getKnowledgeAnswer(input.knowledge);
    const sources = getKnowledgeSources(input.knowledge);

    // Prefer a real answer from the verified knowledge module.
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

    // No verified answer? Return a transparent fallback.
    return {
      answer: getFallback(intent, language),
      intent,
      language,
      sources: [],
      route: decideRoute(intent),
      answeredFrom: "fallback"
    };
  }

  /**
   * Compatibility method for service-ai.js.
   */
  async function process(input = {}) {
    const analysis = analyze(input);
    const result = await respond({
      ...input,
      intent: analysis.intent,
      language: analysis.language
    });

    return {
      ...result,
      analysis
    };
  }

  return Object.freeze({
    understand,
    analyze,
    respond,
    process,
    detectLanguage,
    classifyIntent,
    decideRoute
  });
}

// ------------------------------------------------------
// 11. DEFAULT EXPORT
// ------------------------------------------------------

export default createBrain;

