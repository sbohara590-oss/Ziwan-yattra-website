/**
 * ZIWAN YATTRA AI — Response Engine
 * Version: 1.0.0
 *
 * Purpose:
 * - Detect the response format the user explicitly requested.
 * - Build concise, provider-neutral response instructions.
 * - Preserve the user's requested language, length and structure.
 * - Return safe action metadata for a future frontend response renderer.
 *
 * This module does not generate AI text, fetch URLs, or render HTML.
 * It returns plain text/Markdown plus metadata. The frontend must render
 * Markdown safely and implement the advertised actions in a later update.
 */

const DEFAULTS = Object.freeze({
  maxMessageLength: 4000,
  maxAnswerLength: 12000,
  maxActions: 6,
  brandName: "ZIWAN YATTRA AI"
});

const ACTIONS = Object.freeze([
  "copy",
  "share",
  "like",
  "dislike",
  "listen"
]);

function cleanText(value, limit = 4000) {
  if (typeof value !== "string") return "";
  return value.replace(/\u0000/g, "").trim().slice(0, limit);
}

function normalize(value) {
  return cleanText(value, 12000)
    .toLocaleLowerCase()
    .normalize("NFKC")
    .replace(/[’‘`]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function hasAny(text, patterns) {
  return patterns.some(pattern => pattern.test(text));
}

/**
 * Infer only explicit presentation requests. Do not force a format when the
 * user has not asked for one; natural conversational prose remains the default.
 */
export function detectResponsePreferences(message, options = {}) {
  const text = normalize(message);
  const requestedLanguage = cleanText(options.language, 32) || "auto";

  const wantsNumericOnly = hasAny(text, [
    /\b(only the number|just the number|sirf number|keval number|number only)\b/i,
    /सिर्फ नंबर|केवल नंबर|केवल संख्या/u
  ]);

  const numberedRange = text.match(/(?:\b(\d{1,2})\s*(?:se|to|tak|through)\s*(\d{1,2})\b)/i);
  const explicitCount = text.match(/\b(exactly|total|give me)\s+(\d{1,2})\s+(?:points?|items?|steps?|reasons?)\b/i);
  const requestedCount = numberedRange
    ? Math.min(50, Math.max(1, Number(numberedRange[2]) - Number(numberedRange[1]) + 1))
    : explicitCount ? Math.min(50, Number(explicitCount[2])) : null;

  const wantsNumbered = !wantsNumericOnly && hasAny(text, [
    /\b(numbered|serial|number wise|ek ek number|number line|number mein|number me|numbering mein)\b/i,
    /\b(points? mein|points? me|point wise)\b/i,
    /क्रमांक|नंबर में|अंक में|बिंदुवार|क्रम से/u,
    /क्रमांकमा|नम्बरमा|बुँदागत|क्रमसँग/u
  ]) || Boolean(numberedRange || explicitCount);

  const wantsBullets = !wantsNumbered && hasAny(text, [
    /\b(bullet points?|bullets|list mein|list me|in a list)\b/i,
    /बुलेट|सूची में|लिस्ट में/u
  ]);

  const wantsTable = hasAny(text, [
    /\b(table|tabular|comparison table)\b/i,
    /तालिका|टेबल में|तालिकामा/u
  ]);

  const wantsOneLine = hasAny(text, [
    /\b(one line|single line|in one sentence|short answer|just answer|only answer)\b/i,
    /एक लाइन|एक वाक्य|एक लाइन में|छोटा जवाब|सिर्फ जवाब|केवल उत्तर|ek line mein|ek line me/u
  ]);

  const wantsDetailed = hasAny(text, [
    /\b(in detail|detailed|full details|explain fully|step by step|complete explanation)\b/i,
    /विस्तार से|पूरी जानकारी|स्टेप बाय स्टेप|चरणबद्ध/u
  ]);

  const wantsCopyText = hasAny(text, [
    /\b(copy|copyable|copy paste|copy-paste|paste karne)\b/i,
    /कॉपी|कॉपी करने लायक/u
  ]);

  const wantsLink = hasAny(text, [
    /\b(link|url|website address|official website|direct link)\b/i,
    /लिंक|वेबसाइट का पता|आधिकारिक वेबसाइट/u
  ]);

  const wantsCode = hasAny(text, [
    /\b(code|coding|html|css|javascript|python|sql|json|command)\b/i,
    /कोड|कोडिंग/u
  ]);

  const wantsTranslation = hasAny(text, [
    /\b(translate|translation|meaning in|convert into|in hindi|in nepali|in kannada|in english)\b/i,
    /अनुवाद|ترجم|ترجمة/u
  ]);

  const wantsSummary = hasAny(text, [
    /\b(summary|summarize|in short|short summary|tl;dr)\b/i,
    /सारांश|संक्षेप में/u
  ]);

  let format = "natural";
  if (wantsNumericOnly) format = "numeric_only";
  else if (wantsCode) format = "code";
  else if (wantsTable) format = "table";
  else if (wantsNumbered) format = "numbered_list";
  else if (wantsBullets) format = "bullet_list";
  else if (wantsOneLine) format = "one_line";
  else if (wantsSummary) format = "summary";
  else if (wantsDetailed) format = "detailed";
  else if (wantsCopyText) format = "copy_ready";
  else if (wantsLink) format = "link_focused";

  return Object.freeze({
    format,
    requestedCount,
    language: requestedLanguage,
    explicitLanguage: requestedLanguage !== "auto",
    wantsNumbered,
    wantsBullets,
    wantsTable,
    wantsOneLine,
    wantsDetailed,
    wantsCopyText,
    wantsLink,
    wantsCode,
    wantsTranslation,
    wantsSummary
  });
}

/** Build a compact instruction to append to the provider's system instruction. */
export function buildResponseInstruction(preferences = {}, options = {}) {
  const brand = cleanText(options.brandName, 80) || DEFAULTS.brandName;
  const lines = [
    `You are responding as ${brand}.`,
    "Answer the user's actual request directly. Follow the exact format, quantity, language and length the user asks for.",
    "If the user asks for a specific number of items, provide exactly that number and number them in order.",
    "If the user asks for only a name, number, link, translation or one-line answer, provide only that requested output without an unnecessary introduction or conclusion.",
    "If no format is requested, use clean, natural conversational prose. Do not add headings, lists or tables unless they improve clarity or were requested.",
    "Use the user's detected/requested language and script. For Roman Hinglish, Roman Nepali or Roman Kannada, reply in the same writing style when confidently detected.",
    "Use Markdown for headings, bold text, lists, tables and fenced code. Do not expose raw Markdown markers as literal text.",
    "Only provide links that are supplied in trusted context or that you can verify. Never invent URLs. Explain briefly when a requested link cannot be verified.",
    "Do not claim to copy, share, open, play audio, browse or perform an action unless the application actually performed it.",
    "Do not invent facts, citations, sources, dates or tool results. State uncertainty when needed."
  ];

  const format = preferences.format || "natural";
  const formatRules = {
    numbered_list: "FORMAT REQUIRED: numbered list. Match the exact requested count; each item gets its own paragraph.",
    bullet_list: "FORMAT REQUIRED: concise bullet list. Each bullet gets its own line/paragraph.",
    table: "FORMAT REQUIRED: a readable Markdown table. Keep columns concise and do not add unrelated prose.",
    one_line: "FORMAT REQUIRED: one line or one sentence only, unless safety or correctness requires a brief qualification.",
    summary: "FORMAT REQUIRED: concise summary; preserve the key facts and omit unnecessary detail.",
    detailed: "FORMAT REQUIRED: detailed, well-structured explanation with useful steps/examples only where relevant.",
    copy_ready: "FORMAT REQUIRED: provide clean, ready-to-copy text. Avoid commentary before or after the requested text.",
    link_focused: "FORMAT REQUIRED: provide the relevant verified clickable URL(s), with a short label. Never fabricate a link.",
    code: "FORMAT REQUIRED: put requested source code in a fenced code block with the correct language label; explain only if requested or necessary.",
    numeric_only: "FORMAT REQUIRED: return only the requested number/value, with no explanation unless necessary to disambiguate."
  };

  if (formatRules[format]) lines.push(formatRules[format]);
  if (preferences.requestedCount) {
    lines.push(`The user requested exactly ${preferences.requestedCount} numbered item(s). Return exactly this count; do not add or omit items.`);
  }
  if (preferences.wantsTranslation) {
    lines.push("For translation requests, translate faithfully and preserve meaning, names, numbers and requested formatting.");
  }
  if (preferences.explicitLanguage && preferences.language) {
    lines.push(`The explicitly requested response language is: ${preferences.language}.`);
  }

  return lines.join("\n");
}

/**
 * Build action metadata for the frontend. These are suggestions only until
 * ai-knowledge.html implements the matching controls and callbacks.
 */
export function createResponseActions(options = {}) {
  const requested = Array.isArray(options.actions) ? options.actions : ACTIONS;
  const allowed = new Set(ACTIONS);
  const max = Math.max(0, Math.min(6, Number(options.maxActions) || DEFAULTS.maxActions));
  return [...new Set(requested.filter(action => allowed.has(action)))].slice(0, max);
}

/** Normalize provider/local output without converting Markdown into unsafe HTML. */
export function formatResponse(answer, options = {}) {
  const text = cleanText(answer, options.maxAnswerLength || DEFAULTS.maxAnswerLength);
  const preferences = options.preferences || {};

  return Object.freeze({
    answer: text,
    format: preferences.format || "natural",
    language: cleanText(options.language, 32) || preferences.language || "auto",
    actions: createResponseActions(options),
    sources: Array.isArray(options.sources) ? options.sources.slice(0, 8) : []
  });
}

export function createResponseEngine(options = {}) {
  const config = { ...DEFAULTS, ...options };

  function prepare(message, context = {}) {
    const preferences = detectResponsePreferences(message, {
      language: context.language || "auto"
    });
    return Object.freeze({
      preferences,
      instruction: buildResponseInstruction(preferences, {
        brandName: config.brandName
      }),
      actions: createResponseActions({ maxActions: config.maxActions })
    });
  }

  function render(answer, context = {}) {
    const preferences = context.preferences || detectResponsePreferences(
      context.message || "",
      { language: context.language || "auto" }
    );
    return formatResponse(answer, {
      preferences,
      language: context.language,
      sources: context.sources,
      actions: context.actions,
      maxActions: config.maxActions,
      maxAnswerLength: config.maxAnswerLength
    });
  }

  return Object.freeze({
    prepare,
    render,
    detect: detectResponsePreferences,
    buildInstruction: buildResponseInstruction,
    createActions: createResponseActions
  });
}

export default createResponseEngine;
