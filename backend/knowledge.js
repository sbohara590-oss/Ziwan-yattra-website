
/**
 * ZIWAN YATTRA AI — KNOWLEDGE ENGINE
 * Version: 1.0.0
 *
 * Responsibilities:
 * 1. Store official ZIWAN YATTRA information.
 * 2. Search relevant knowledge for user questions.
 * 3. Return answers with source information.
 * 4. Allow admin-controlled add, update and delete operations.
 * 5. Avoid inventing facts or website links.
 *
 * Compatible with service-ai.js:
 *   knowledge.search()
 *   knowledge.findAnswer()
 *
 * IMPORTANT:
 * This version stores entries in memory.
 * Data added at runtime will reset when the server restarts.
 * Database persistence and admin authentication will be added later.
 */

// ------------------------------------------------------
// 1. CONFIGURATION
// ------------------------------------------------------

const CONFIG = Object.freeze({
  brand: "ZIWAN YATTRA",
  website: "https://ziwanyattra.com",
  maxQueryLength: 1000,
  maxAnswerLength: 6000,
  maxResults: 5,
  minimumScore: 3
});

// ------------------------------------------------------
// 2. TEXT HELPERS
// ------------------------------------------------------

function cleanText(value, limit = 6000) {
  if (typeof value !== "string") return "";

  return value
    .replace(/\u0000/g, "")
    .trim()
    .slice(0, limit);
}

function normalize(value) {
  return cleanText(value, 6000)
    .toLocaleLowerCase()
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}\s_-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function makeId() {
  return `zy-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

// ------------------------------------------------------
// 3. OFFICIAL STARTER KNOWLEDGE
// ------------------------------------------------------

const STARTER_KNOWLEDGE = [
  {
    id: "brand-001",
    title: "ZIWAN YATTRA Official Brand",
    category: "brand",
    keywords: [
      "ziwan yattra",
      "ziwanyattra",
      "brand",
      "website",
      "official website",
      "जीवन यात्रा"
    ],
    answer:
      "ZIWAN YATTRA is a digital platform available at https://ziwanyattra.com. Its website provides digital tools, creator-related resources, information and updates.",
    source: "Official brand information",
    verified: true,
    enabled: true
  },

  {
    id: "website-001",
    title: "ZIWAN YATTRA Website",
    category: "website",
    keywords: [
      "website",
      "homepage",
      "site",
      "ziwanyattra.com",
      "वेबसाइट",
      "होम पेज"
    ],
    answer:
      "The official ZIWAN YATTRA website is https://ziwanyattra.com. Users can visit the website to explore its available tools, services and information.",
    source: "Official website",
    verified: true,
    enabled: true
  },

  {
    id: "tools-001",
    title: "Daily Tools",
    category: "tools",
    keywords: [
      "daily tools",
      "word counter",
      "hashtag generator",
      "youtube title helper",
      "text case converter",
      "शब्द गिनना",
      "हैशटैग"
    ],
    answer:
      "ZIWAN YATTRA has a Daily Tools section planned around tools such as Word Counter, Hashtag Idea Generator, YouTube Title Helper and Text Case Converter. Users should check the website to see which tools are currently available.",
    source: "ZIWAN YATTRA website project information",
    verified: true,
    enabled: true
  },

  {
    id: "creator-001",
    title: "Creator Services",
    category: "creator",
    keywords: [
      "creator services",
      "youtube creator",
      "content creation",
      "video title",
      "video description",
      "hashtags",
      "script",
      "creator"
    ],
    answer:
      "ZIWAN YATTRA creator-related assistance is intended to help with YouTube titles, descriptions, hashtags, scripts, captions and content ideas. Actual image creation or editing requires a connected image-generation service.",
    source: "ZIWAN YATTRA website project information",
    verified: true,
    enabled: true
  },

  {
    id: "updates-001",
    title: "Daily Updates",
    category: "updates",
    keywords: [
      "daily updates",
      "news",
      "sports",
      "gaming",
      "general knowledge",
      "breaking news",
      "खबर",
      "समाचार"
    ],
    answer:
      "The ZIWAN YATTRA Daily Updates section is organized around News, Sports/Gaming and General Knowledge. For current headlines and match results, the latest published articles or verified live sources must be checked.",
    source: "ZIWAN YATTRA website project information",
    verified: true,
    enabled: true
  },

  {
    id: "contact-001",
    title: "Official Contact Email",
    category: "contact",
    keywords: [
      "contact",
      "email",
      "contact email",
      "support email",
      "ईमेल",
      "संपर्क"
    ],
    answer:
      "The official contact email provided for ZIWAN YATTRA website pages is sbohara590@gmail.com.",
    source: "Owner-provided official website contact information",
    verified: true,
    enabled: true
  },

  {
    id: "youtube-001",
    title: "ZIWAN YATTRA YouTube Channel",
    category: "social",
    keywords: [
      "youtube",
      "youtube channel",
      "ziwan yattra yt",
      "youtube creator",
      "यूट्यूब चैनल"
    ],
    answer:
      "The associated YouTube channel name is ZIWAN YATTRA YT. For the latest channel information, use the official channel link when it has been added to the knowledge library.",
    source: "Owner-provided brand information",
    verified: true,
    enabled: true
  }
];

// ------------------------------------------------------
// 4. KNOWLEDGE VALIDATION
// ------------------------------------------------------

function validateEntry(entry = {}) {
  const title = cleanText(entry.title, 150);
  const answer = cleanText(entry.answer, CONFIG.maxAnswerLength);

  if (!title) {
    throw new Error("Knowledge title is required.");
  }

  if (!answer) {
    throw new Error("Knowledge answer is required.");
  }

  const keywords = Array.isArray(entry.keywords)
    ? entry.keywords
        .map(item => cleanText(item, 100))
        .filter(Boolean)
        .slice(0, 30)
    : [];

  return {
    id: cleanText(entry.id, 100) || makeId(),
    title,
    category: cleanText(entry.category || "general", 60),
    keywords,
    answer,
    source: cleanText(entry.source || "Admin knowledge entry", 200),
    verified: entry.verified === true,
    enabled: entry.enabled !== false,
    updatedAt: new Date().toISOString()
  };
}

// ------------------------------------------------------
// 5. SEARCH SCORING
// ------------------------------------------------------

function tokenize(value) {
  return normalize(value).split(/\s+/u).filter(Boolean);
}

const CASUAL_ONLY_MESSAGES = new Set([
  "hi", "hello", "hey", "hii", "hiii", "namaste", "नमस्ते",
  "ha", "haan", "han", "हाँ", "हां", "ok", "okay", "okk",
  "thanks", "thank you", "thx", "धन्यवाद", "shukriya",
  "good morning", "good afternoon", "good evening", "good night",
  "ha bhai", "haan bhai", "han bhai", "ok bhai", "okay bhai",
  "theek hai", "thik hai", "ठीक है", "जी", "जी हाँ"
]);

function isCasualOnlyMessage(query) {
  const q = normalize(query);
  return CASUAL_ONLY_MESSAGES.has(q);
}

function containsPhrase(haystack, phrase) {
  const h = ` ${normalize(haystack)} `;
  const p = ` ${normalize(phrase)} `;
  return p.trim().length > 0 && h.includes(p);
}

function calculateScore(query, entry) {
  const q = normalize(query);
  if (!q || isCasualOnlyMessage(q)) return 0;

  const title = normalize(entry.title);
  const category = normalize(entry.category);
  const answer = normalize(entry.answer);
  const keywords = (entry.keywords || []).map(normalize).filter(Boolean);
  const queryWords = tokenize(q).filter(word => word.length > 1);
  if (!queryWords.length) return 0;

  let score = 0;

  // Phrase matches must respect word boundaries. Substrings such as
  // "ha" inside "hashtag" are never considered a match.
  if (title === q) score += 12;
  else if (containsPhrase(title, q)) score += 8;

  if (category && containsPhrase(q, category)) score += 4;

  for (const keyword of keywords) {
    if (keyword === q) score += 10;
    else if (containsPhrase(q, keyword)) score += 7;
    else if (containsPhrase(keyword, q) && queryWords.length >= 2) score += 3;
  }

  const titleTokens = new Set(tokenize(title));
  const keywordTokens = new Set(keywords.flatMap(tokenize));
  const answerTokens = new Set(tokenize(answer));

  for (const word of queryWords) {
    if (titleTokens.has(word)) score += 3;
    if (keywordTokens.has(word)) score += 2;
    if (answerTokens.has(word)) score += 0.25;
  }

  // Avoid returning generic entries from one weak incidental word.
  if (queryWords.length === 1 && !titleTokens.has(queryWords[0]) &&
      !keywordTokens.has(queryWords[0])) return 0;

  return score;
}
// ------------------------------------------------------
// 6. KNOWLEDGE ENGINE FACTORY
// ------------------------------------------------------

export function createKnowledge(options = {}) {
  const entries = new Map();

  // Load starter knowledge.
  for (const item of STARTER_KNOWLEDGE) {
    entries.set(item.id, { ...item });
  }

  // Optional custom entries supplied by the application.
  if (Array.isArray(options.entries)) {
    for (const item of options.entries) {
      const valid = validateEntry(item);
      entries.set(valid.id, valid);
    }
  }

  // ----------------------------------------------------
  // SEARCH
  // ----------------------------------------------------

  function search(input = {}) {
    const query = cleanText(
      typeof input === "string" ? input : input.query,
      CONFIG.maxQueryLength
    );

    if (!query || isCasualOnlyMessage(query)) {
      return {
        answer: "",
        sources: [],
        results: []
      };
    }

    const matches = [];

    for (const entry of entries.values()) {
      if (!entry.enabled) continue;

      const score = calculateScore(query, entry);

      if (score >= CONFIG.minimumScore) {
        matches.push({
          entry,
          score
        });
      }
    }

    matches.sort((a, b) => b.score - a.score);

    const selected = matches.slice(
      0,
      Math.min(
        input.limit || CONFIG.maxResults,
        CONFIG.maxResults
      )
    );

    if (!selected.length) {
      return {
        answer: "",
        sources: [],
        results: []
      };
    }

    const best = selected[0].entry;

    return {
      answer: best.answer,
      sources: selected.map(({ entry }) => ({
        title: entry.title,
        category: entry.category,
        source: entry.source,
        verified: entry.verified
      })),
      results: selected.map(({ entry, score }) => ({
        id: entry.id,
        title: entry.title,
        category: entry.category,
        answer: entry.answer,
        score,
        verified: entry.verified
      }))
    };
  }

  // ----------------------------------------------------
  // FIND ANSWER
  // ----------------------------------------------------

  function findAnswer(query) {
    return search({
      query,
      limit: 1
    });
  }

  // ----------------------------------------------------
  // ADD KNOWLEDGE
  // ----------------------------------------------------

  function addEntry(data) {
    const entry = validateEntry(data);

    if (entries.has(entry.id)) {
      throw new Error("Knowledge ID already exists.");
    }

    entries.set(entry.id, entry);

    return {
      success: true,
      entry: { ...entry }
    };
  }

  // ----------------------------------------------------
  // UPDATE KNOWLEDGE
  // ----------------------------------------------------

  function updateEntry(id, changes = {}) {
    const key = cleanText(id, 100);
    const existing = entries.get(key);

    if (!existing) {
      return {
        success: false,
        error: "Knowledge entry not found."
      };
    }

    const updated = validateEntry({
      ...existing,
      ...changes,
      id: key
    });

    entries.set(key, updated);

    return {
      success: true,
      entry: { ...updated }
    };
  }

  // ----------------------------------------------------
  // DELETE KNOWLEDGE
  // ----------------------------------------------------

  function removeEntry(id) {
    const key = cleanText(id, 100);

    if (!entries.has(key)) {
      return {
        success: false,
        error: "Knowledge entry not found."
      };
    }

    entries.delete(key);

    return {
      success: true,
      deletedId: key
    };
  }

  // ----------------------------------------------------
  // GET ONE ENTRY
  // ----------------------------------------------------

  function getEntry(id) {
    const entry = entries.get(cleanText(id, 100));

    return entry ? { ...entry } : null;
  }

  // ----------------------------------------------------
  // LIST ENTRIES
  // ----------------------------------------------------

  function listEntries(options = {}) {
    const category = cleanText(options.category, 60);
    const includeDisabled = options.includeDisabled === true;

    return [...entries.values()]
      .filter(entry => {
        if (!includeDisabled && !entry.enabled) return false;

        if (category && entry.category !== category) {
          return false;
        }

        return true;
      })
      .map(entry => ({ ...entry }));
  }

  // ----------------------------------------------------
  // ENABLE / DISABLE KNOWLEDGE
  // ----------------------------------------------------

  function setEnabled(id, enabled) {
    const key = cleanText(id, 100);
    const entry = entries.get(key);

    if (!entry) {
      return {
        success: false,
        error: "Knowledge entry not found."
      };
    }

    entry.enabled = enabled === true;
    entry.updatedAt = new Date().toISOString();

    return {
      success: true,
      id: key,
      enabled: entry.enabled
    };
  }

  // ----------------------------------------------------
  // HEALTH / STATISTICS
  // ----------------------------------------------------

  function getStats() {
    const all = [...entries.values()];

    return {
      total: all.length,
      enabled: all.filter(item => item.enabled).length,
      disabled: all.filter(item => !item.enabled).length,
      verified: all.filter(item => item.verified).length,
      categories: unique(all.map(item => item.category))
    };
  }

  return Object.freeze({
    search,
    findAnswer,
    addEntry,
    updateEntry,
    removeEntry,
    getEntry,
    listEntries,
    setEnabled,
    getStats
  });
}

// ------------------------------------------------------
// 7. DEFAULT EXPORT
// ------------------------------------------------------

export default createKnowledge;

