
/**
 * ZIWAN YATTRA AI — VERIFIED WEBSITE TOOLS DIRECTORY
 * Version: 2.0.0
 * Source: Original ZIWAN YATTRA website ZIP
 *
 * Daily Tools: 128 (8 categories)
 * Creator cards: 12
 * Mobile Help categories: 5
 * Technician cards: 16
 * Gaming cards: 3
 * Government portals: 12
 * Shopping products: 4
 *
 * Dynamic news:
 * GET https://ziwan-yattra-backend.onrender.com/api/daily-posts
 *
 * Compatible with service-ai.js:
 * tools.findForMessage()
 * tools.find()
 */

const WEBSITE = "https://ziwanyattra.com";
const BACKEND = "https://ziwan-yattra-backend.onrender.com";
const NEWS_ENDPOINT = `${BACKEND}/api/daily-posts`;

// ------------------------------------------------------
// 1. ALL 128 DAILY TOOLS — ORIGINAL ZIP
// ------------------------------------------------------

const DAILY_TOOL_CATEGORIES = {
  "Text Tools": [
    "Word Counter", "Character Counter", "Text Case Converter",
    "Text Cleaner", "Reverse Text", "Lorem Ipsum",
    "Remove Duplicate Lines", "Sort Lines", "Find & Replace",
    "Line Counter", "Reading Time", "Slug Generator",
    "Hashtag Generator", "YouTube Title Ideas",
    "Text to Binary", "Binary to Text"
  ],

  "Calculator Tools": [
    "Basic Calculator", "Percentage Calculator",
    "Discount Calculator", "GST Calculator", "EMI Calculator",
    "Simple Interest", "Compound Interest", "Tip Calculator",
    "Average Calculator", "Ratio Simplifier", "Fraction Calculator",
    "Unit Price", "Profit & Loss", "Salary Calculator",
    "Square & Cube", "Area Calculator"
  ],

  "Image Tools": [
    "Image Compressor", "Image Resizer", "PNG to JPG",
    "JPG to PNG", "Grayscale Image", "Image Rotator",
    "Image Cropper", "Image Dimensions", "Image to Data URL",
    "Image Color Info", "Image Preview", "Image Flip",
    "Image Brightness", "Image Contrast", "Image Format Info",
    "Text Watermark"
  ],

  "PDF Tools": [
    "Image to PDF", "Merge PDFs", "Extract PDF Pages",
    "Re-save PDF", "PDF Page Count", "PDF File Info",
    "Text to PDF", "Rotate PDF Pages", "PDF Page Range Check",
    "PDF Metadata", "PDF Duplicate Copy", "PDF Size Checker",
    "PDF Split by Range", "PDF Merge Check",
    "PDF Library Check", "PDF Help"
  ],

  "QR & Security Tools": [
    "QR Code Generator", "Password Generator",
    "Password Strength", "UUID Generator", "URL Encoder",
    "URL Decoder", "Base64 Encoder", "Base64 Decoder",
    "HTML Escape", "HTML Unescape", "SHA-256 Hash",
    "JWT Decoder", "Random Number", "PIN Generator",
    "Text to Hex", "Hex to Text"
  ],

  "Date & Time Tools": [
    "Age Calculator", "Date Difference", "Add Days to Date",
    "Weekday Finder", "Days in Month", "Leap Year Checker",
    "Countdown Date", "Time Duration", "Unix Timestamp",
    "Timestamp to Date", "UTC Clock", "Month Calendar",
    "Workday Counter", "Date Formatter",
    "12/24 Hour Converter", "Birthday Countdown"
  ],

  "Developer Tools": [
    "JSON Formatter", "JSON Minifier", "JSON to CSV",
    "CSV to JSON", "HTML Formatter", "CSS Minifier",
    "JS Whitespace Cleaner", "URL Parser", "Query Parser",
    "HEX/RGB Converter", "Regex Tester",
    "Markdown Text Preview", "SQL Formatter",
    "Code Line Counter", "ASCII Codes", "HTML Preview Text"
  ],

  "Education Tools": [
    "Math Practice", "Multiplication Table", "Prime Checker",
    "Prime Factors", "GCD & LCM", "Number to Words",
    "Roman Numerals", "Grade Calculator", "Focus Timer",
    "Flashcard Maker", "Random Number Picker",
    "Linear Equation Solver", "Pythagorean Calculator",
    "Scientific Notation", "Mean Median Mode",
    "Vocabulary Notes"
  ]
};

// ------------------------------------------------------
// 2. MAIN WEBSITE CARDS AND PAGES
// ------------------------------------------------------

const WEBSITE_PAGES = [
  {
    id: "home",
    name: "Home",
    path: "/",
    keywords: ["home", "homepage", "main page", "मुख्य पेज"]
  },
  {
    id: "daily-tools",
    name: "Daily Tools",
    path: "/daily-tools.html",
    keywords: ["daily tools", "all tools", "online tools", "free tools"]
  },
  {
    id: "mobile-help",
    name: "Mobile Help",
    path: "/mobile-help.html",
    keywords: ["mobile help", "phone help", "android help", "mobile problem"]
  },
  {
    id: "ai-assistant",
    name: "AI Jankari / AI Assistant",
    path: "/ai-knowledge.html",
    keywords: ["ai jankari", "ai assistant", "ai chat", "chat assistant"]
  },
  {
    id: "creator-services",
    name: "Creator Services",
    path: "/creator-services.html",
    keywords: ["creator services", "youtube creator", "content creator"]
  },
  {
    id: "technician",
    name: "Technician Help",
    path: "/technician.html",
    keywords: ["technician", "electrical help", "electrician", "repair"]
  },
  {
    id: "computer-tech-book",
    name: "Computer & Tech Book",
    path: "/ZIWAN-YATTRA-Computer-Tech-Book-Language-Fix.html",
    keywords: ["computer book", "tech book", "computer technology"]
  },
  {
    id: "gaming",
    name: "Gaming Center",
    path: "/gaming.html",
    keywords: ["gaming", "gaming center", "bgmi", "pubg", "free fire"]
  },
  {
    id: "education",
    name: "Education",
    path: "/education.html",
    keywords: ["education", "study", "learning"]
  },
  {
    id: "government-services",
    name: "Government Services",
    path: "/government-services.html",
    keywords: ["government services", "government schemes", "सरकारी सेवा"]
  },
  {
    id: "shopping",
    name: "Shopping",
    path: "/shopping.html",
    keywords: ["shopping", "products", "gadgets", "online deals"]
  },
  {
    id: "daily-updates",
    name: "Daily Updates / News",
    path: "/daily-updates.html",
    keywords: ["daily updates page", "news page", "open news page"]
  },
  {
    id: "article",
    name: "News Article Page",
    path: "/article.html",
    keywords: ["article page", "news article"]
  },
  {
    id: "rewards",
    name: "Rewards Promotion",
    path: "/ziwan-yatra-rewards-promo-1.html",
    keywords: ["rewards", "rewards promotion"]
  },
  {
    id: "about",
    name: "About Us",
    path: "/about.html",
    keywords: ["about", "about us"]
  },
  {
    id: "contact",
    name: "Contact Us",
    path: "/contact.html",
    keywords: ["contact", "contact us", "support"]
  },
  {
    id: "privacy",
    name: "Privacy Policy",
    path: "/privacy-policy.html",
    keywords: ["privacy", "privacy policy"]
  },
  {
    id: "disclaimer",
    name: "Disclaimer",
    path: "/disclaimer.html",
    keywords: ["disclaimer"]
  }
];

// ------------------------------------------------------
// 3. CREATOR SERVICES CARDS
// ------------------------------------------------------

const CREATOR_CARDS = [
  {
    id: "creator-growth",
    name: "Creator Growth Guides",
    path: "/creator-services.html#growth",
    keywords: ["growth guides", "creator growth", "youtube growth"]
  },
  {
    id: "creator-library",
    name: "Ready-to-Post Content Library",
    path: "/creator-services.html#library",
    keywords: ["content library", "shayari", "status", "captions"]
  },
  {
    id: "creator-thumbnail",
    name: "Thumbnail Design",
    path: "/creator-services.html#old-services",
    keywords: ["thumbnail design", "youtube thumbnail"]
  },
  {
    id: "creator-title-seo",
    name: "Title & SEO Service",
    path: "/creator-services.html#old-services",
    keywords: ["title seo", "youtube seo", "keywords hashtags"]
  },
  {
    id: "creator-reels",
    name: "Reels / Shorts Editing",
    path: "/creator-services.html#old-services",
    keywords: ["reels editing", "shorts editing"]
  },
  {
    id: "creator-video",
    name: "Video Editing",
    path: "/creator-services.html#old-services",
    keywords: ["video editing", "youtube editing"]
  },
  {
    id: "creator-social",
    name: "Social Media Setup",
    path: "/creator-services.html#old-services",
    keywords: ["social media setup", "profile setup"]
  },
  {
    id: "creator-monthly",
    name: "Monthly Creator Package",
    path: "/creator-services.html#old-services",
    keywords: ["monthly creator package", "monthly support"]
  },
  {
    id: "creator-website",
    name: "Website Making",
    path: "/creator-services.html#old-services",
    keywords: ["website making", "business website", "portfolio"]
  },
  {
    id: "creator-app",
    name: "App Making",
    path: "/creator-services.html#old-services",
    keywords: ["app making", "app prototype", "app development"]
  },
  {
    id: "creator-logo",
    name: "Logo & Graphic Design",
    path: "/creator-services.html#old-services",
    keywords: ["logo design", "graphic design", "banner", "poster"]
  },
  {
    id: "creator-enquiry",
    name: "Creator Service Enquiry",
    path: "/creator-services.html#helpForm",
    keywords: ["creator enquiry", "service enquiry"]
  }
];

// ------------------------------------------------------
// 4. MOBILE HELP CATEGORIES
// ------------------------------------------------------

const MOBILE_HELP_CARDS = [
  {
    id: "mobile-security",
    name: "Hacking & Security",
    path: "/mobile-help.html#security",
    keywords: ["phone hacked", "hacking", "security", "spyware", "virus"]
  },
  {
    id: "mobile-ai",
    name: "AI & Smart Features",
    path: "/mobile-help.html#ai",
    keywords: ["mobile ai", "smart features"]
  },
  {
    id: "mobile-battery",
    name: "Battery & Charging",
    path: "/mobile-help.html#battery",
    keywords: ["battery", "charging", "battery drain"]
  },
  {
    id: "mobile-camera",
    name: "Camera, Display & Performance",
    path: "/mobile-help.html#camera",
    keywords: ["camera", "display", "screen", "slow phone"]
  },
  {
    id: "mobile-repair",
    name: "Common Problems & Repair",
    path: "/mobile-help.html#repair",
    keywords: ["mobile repair", "phone problems", "phone fix"]
  }
];

// ------------------------------------------------------
// 5. TECHNICIAN CARDS — ORIGINAL ANCHORS
// ------------------------------------------------------

const TECHNICIAN_CARDS = [
  ["MCB / RCCB Trip & Leakage", "mcbrcc", ["mcb trip", "rccb", "leakage"]],
  ["Light / Fan", "lightfan", ["light problem", "fan problem", "regulator"]],
  ["Switch / Socket", "switchsocket", ["switch", "socket", "plug"]],
  ["Sparking / Heating", "sparking", ["sparking", "wire heating"]],
  ["Motor Starter", "motor", ["motor starter", "single phase motor", "three phase motor"]],
  ["Contactor / Relay", "contactor", ["contactor", "relay", "overload"]],
  ["Auto Water Level", "waterlevel", ["water level", "float switch"]],
  ["Timer / Auto Switch", "timer", ["timer switch", "auto switch"]],
  ["Motion / Light Sensor", "sensor", ["motion sensor", "pir sensor", "photocell"]],
  ["Smart Switch", "smart", ["smart switch", "wifi switch"]],
  ["Auto Changeover / ATS", "changeover", ["ats", "auto changeover"]],
  ["Voltage Protection", "voltage", ["high voltage", "low voltage"]],
  ["Inverter / UPS", "ups", ["inverter", "ups", "backup"]],
  ["Earthing / Safety", "earthing", ["earthing", "earth fault", "electric shock"]],
  ["Fuse / Supply Fault", "supply", ["fuse", "no power", "supply fault"]],
  ["Other Electrical Issues", "other", ["electrical issue", "electrical fault"]]
].map(([name, anchor, keywords], index) => ({
  id: `technician-${index + 1}`,
  name,
  path: `/technician.html#${anchor}`,
  type: "technician_help",
  keywords
}));

// ------------------------------------------------------
// 6. GAMING CARDS
// ------------------------------------------------------

const GAMING_CARDS = [
  {
    id: "game-cricket",
    name: "Cricket Updates",
    path: "/gaming.html#cricket",
    keywords: ["cricket", "cricket match", "cricket update"]
  },
  {
    id: "game-bgmi",
    name: "BGMI / PUBG Updates",
    path: "/gaming.html#bgmi",
    keywords: ["bgmi", "pubg", "bgmi update"]
  },
  {
    id: "game-freefire",
    name: "Free Fire Updates",
    path: "/gaming.html#freefire",
    keywords: ["free fire", "freefire"]
  }
];

// ------------------------------------------------------
// 7. GOVERNMENT PORTALS — ACTUAL ZIP LINKS
// ------------------------------------------------------

const GOVERNMENT_PORTALS = [
  ["Aadhaar / UIDAI", "https://uidai.gov.in/", ["aadhaar", "aadhar", "uidai"]],
  ["PAN / Income Tax", "https://www.incometax.gov.in/", ["pan card", "income tax", "pan"]],
  ["Voter ID", "https://voters.eci.gov.in/", ["voter id", "voter card"]],
  ["Driving Licence / Parivahan", "https://parivahan.gov.in/", ["driving licence", "driving license", "parivahan"]],
  ["Passport Seva", "https://www.passportindia.gov.in/", ["passport", "passport seva"]],
  ["DigiLocker", "https://www.digilocker.gov.in/", ["digilocker", "digital documents"]],
  ["EPFO", "https://www.epfindia.gov.in/", ["epfo", "pf", "provident fund"]],
  ["e-Shram", "https://eshram.gov.in/", ["e shram", "esharm", "labour card", "labor card"]],
  ["Ayushman Bharat PM-JAY", "https://pmjay.gov.in/", ["ayushman", "pmjay", "health card"]],
  ["PM-KISAN", "https://pmkisan.gov.in/", ["pm kisan", "pm-kisan"]],
  ["Karnataka Seva Sindhu", "https://sevasindhu.karnataka.gov.in/", ["seva sindhu", "karnataka services"]],
  ["National Portal of India", "https://www.india.gov.in/", ["india portal", "national portal"]]
].map(([name, url, keywords], index) => ({
  id: `government-${index + 1}`,
  name,
  url,
  external: true,
  type: "government_portal",
  category: "Government Services",
  keywords
}));

// ------------------------------------------------------
// 8. SHOPPING PRODUCT CARDS — ORIGINAL ZIP
// ------------------------------------------------------

const SHOPPING_PRODUCTS = [
  {
    id: "shop-redmi-turbo-5",
    name: "REDMI Turbo 5 5G",
    url: "https://www.amazon.in/MediaTek-Dimensity-7540mAh-Battery-HyperCharge/dp/B0H293SFTR?content-id=amzn1.sym.6e35d58e-d276-4d9c-918a-3d084949b530%3Aamzn1.sym.6e35d58e-d276-4d9c-918a-3d084949b530&crid=9UM6PK9C95XA&cv_ct_cx=iqooz11+lite&keywords=iqooz11+lite&pd_rd_i=B0H293SFTR&pd_rd_r=e1325331-3759-428d-89cb-3b228877ae9c&pd_rd_w=R7Pdg&pd_rd_wg=bKR3x&pf_rd_p=6e35d58e-d276-4d9c-918a-3d084949b530&pf_rd_r=92SKHEVWS5WFCSWPEB9A&qid=1793521578&sbo=RZvfv%2F%2FHxDF%2BO5021pAnSA%3D%3D&sprefix=IQOOZ11%2Caps%2C1135&sr=1-2-66673dcf-083f-43ba-b782-d4a436cc5cfb-spons&aref=cSLhhq7Aty&sp_csd=d2lkZ2V0TmFtZT1zcF9zZWFyY2hfdGhlbWF0aWM&psc=1&linkCode=ll2&tag=ziwanyattra-21&linkId=95da609589346c146cf0fc19e111f13d&ref_=as_li_ss_tl",
    keywords: ["redmi turbo 5", "redmi phone"]
  },
  {
    id: "shop-oneplus-nord-6",
    name: "OnePlus Nord 6",
    url: "https://www.amazon.in/OnePlus-Snapdragon-Segments-Complete-Personalized/dp/B0GRBBPBGQ?pd_rd_w=WIEZx&content-id=amzn1.sym.d1406b44-aa69-47e4-9270-f613e12d52dc&pf_rd_p=d1406b44-aa69-47e4-9270-f613e12d52dc&pf_rd_r=HJGCV01VTHA5B42GT5V5&pd_rd_wg=oLF9J&pd_rd_r=75065c70-42c3-4b3e-8dec-fdd966f3df4d&pd_rd_i=B0GRBBPBGQ&psc=1&linkCode=ll2&tag=ziwanyattra-21&linkId=2256a5e9c401c245c25c836dd6a58f45&ref_=as_li_ss_tl",
    keywords: ["oneplus nord 6", "oneplus"]
  },
  {
    id: "shop-samsung-s25-ultra",
    name: "Samsung Galaxy S25 Ultra 5G",
    url: "https://www.amazon.in/dp/B0DSKNKCYX?psc=1&pd_rd_i=B0DSKNKCYX&pd_rd_w=vubZs&content-id=amzn1.sym.9a67d0ba-b3d8-41ee-8e29-a3d839054b56&pf_rd_p=9a67d0ba-b3d8-41ee-8e29-a3d839054b56&pf_rd_r=HJGCV01VTHA5B42GT5V5&pd_rd_wg=oLF9J&pd_rd_r=75065c70-42c3-4b3e-8dec-fdd966f3df4d&aref=njAVNlLzIx&sp_csd=d2lkZ2V0TmFtZT1zcF9kZXRhaWwy&linkCode=ll2&tag=ziwanyattra-21&linkId=1b646de252de38bd2b5bcd05b6b484e1&ref_=as_li_ss_tl",
    keywords: ["samsung galaxy s25 ultra", "samsung s25 ultra"]
  },
  {
    id: "shop-motorola-g57",
    name: "Motorola G57 Power 5G",
    url: "https://www.amazon.in/s?k=motorola+g57+power+5g&crid=3705LKGLNNH5U&sprefix=motorola+G%2Caps%2C356&linkCode=ll2&tag=ziwanyattra-21&linkId=e7835870e3333e311c4b1ff8a6793a86&ref_=as_li_ss_tl",
    keywords: ["motorola g57 power", "motorola g57"]
  }
];

// ------------------------------------------------------
// 9. HELPERS AND URL SECURITY
// ------------------------------------------------------

function clean(value, max = 1200) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function normalize(value) {
  return clean(value)
    .toLocaleLowerCase()
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}\s_-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function safeUrl(value, allowedHosts = []) {
  try {
    const url = new URL(value);

    if (url.protocol !== "https:") return null;

    if (
      allowedHosts.length &&
      !allowedHosts.includes(url.hostname)
    ) {
      return null;
    }

    return url.href;
  } catch {
    return null;
  }
}

function internalUrl(path) {
  if (!path || !path.startsWith("/")) return null;

  return safeUrl(
    new URL(path, WEBSITE).href,
    ["ziwanyattra.com", "www.ziwanyattra.com"]
  );
}

function scoreItem(query, item) {
  const q = normalize(query);
  if (!q || q.length < 3) return 0;

  const name = normalize(item.name || "");
  const keywords = (item.keywords || []).map(normalize).filter(Boolean);
  const paddedQuery = ` ${q} `;
  const paddedName = ` ${name} `;
  let score = 0;

  // Exact matches and whole-phrase matches only. Never match a short
  // message merely because its letters occur inside another word.
  if (q === name) return 100;
  if (paddedQuery.includes(paddedName)) score += 85;
  else if (q.length >= 4 && paddedName.includes(paddedQuery)) score += 65;

  for (const keyword of keywords) {
    const paddedKeyword = ` ${keyword} `;
    if (q === keyword) score = Math.max(score, 95);
    else if (paddedQuery.includes(paddedKeyword)) score += 70;
    else if (q.length >= 4 && paddedKeyword.includes(paddedQuery)) score += 55;
  }

  // Multi-word requests can still match by meaningful whole words.
  // Ignore tiny tokens such as "hi", "is", or "to".
  const queryWords = q.split(" ").filter(word => word.length >= 3);
  const nameWords = new Set(name.split(" "));
  const keywordWords = new Set(keywords.flatMap(word => word.split(" ")));

  for (const word of queryWords) {
    if (nameWords.has(word)) score += 8;
    else if (keywordWords.has(word)) score += 6;
  }

  return score;
}

function toResult(item, score = 0) {
  const url = item.url || internalUrl(item.path);

  const allowedHosts = item.external
    ? [new URL(item.url).hostname]
    : ["ziwanyattra.com", "www.ziwanyattra.com"];

  const verifiedUrl = safeUrl(url, allowedHosts);

  if (!verifiedUrl) return null;

  return {
    id: item.id,
    name: item.name,
    description: item.description || "",
    category: item.category || item.type || "website",
    type: item.type || "website_page",
    url: verifiedUrl,
    available: item.available !== false,
    score
  };
}

// ------------------------------------------------------
// 10. DYNAMIC NEWS ARTICLE URL
// ------------------------------------------------------

function makeArticleUrl(post) {
  // Use the real slug returned by the published-news API.
  if (post && typeof post.slug === "string" && post.slug.trim()) {
    return `${WEBSITE}/article.html?slug=${encodeURIComponent(post.slug.trim())}`;
  }

  // Fallback only if the actual API row has an ID.
  if (post && post.id !== undefined && post.id !== null) {
    return `${WEBSITE}/article.html?id=${encodeURIComponent(String(post.id))}`;
  }

  return null;
}

// ------------------------------------------------------
// 11. MAIN TOOLS FACTORY
// ------------------------------------------------------

export function createTools(options = {}) {
  const fetchImpl = options.fetch || globalThis.fetch;

  const apiBase = clean(options.apiBase || BACKEND, 500)
    .replace(/\/$/, "");

  const newsEndpoint = `${apiBase}/api/daily-posts`;

  const dailyTools = Object.entries(DAILY_TOOL_CATEGORIES)
    .flatMap(([category, names]) =>
      names.map((name, index) => ({
        id: `daily-${index + 1}-${category}`,
        name,
        category,
        description: `${name} opens inside the Daily Tools page.`,
        path: "/daily-tools.html",
        type: "daily_tool",
        keywords: [name]
      }))
    );

  const pages = WEBSITE_PAGES.map(item => ({
    ...item,
    type: "website_page"
  }));

  const creatorCards = CREATOR_CARDS.map(item => ({
    ...item,
    type: "creator_service"
  }));

  const mobileCards = MOBILE_HELP_CARDS.map(item => ({
    ...item,
    type: "mobile_help"
  }));

  const gamingCards = GAMING_CARDS.map(item => ({
    ...item,
    type: "gaming_card"
  }));

  const governmentCards = GOVERNMENT_PORTALS.map(item => ({
    ...item,
    external: true,
    category: "Government Services",
    type: "government_portal"
  }));

  const shoppingCards = SHOPPING_PRODUCTS.map(item => ({
    ...item,
    external: true,
    category: "Shopping",
  
    type: "shopping_product"
  }));

  const directory = [
    ...pages,
    ...dailyTools,
    ...creatorCards,
    ...mobileCards,
    ...TECHNICIAN_CARDS,
    ...gamingCards,
    ...governmentCards,
    ...shoppingCards
  ];

  // ----------------------------------------------------
  // SEARCH ALL DIRECTORY ITEMS
  // ----------------------------------------------------

  function search(query, searchOptions = {}) {
    const q = clean(query, 1200);
    if (!q) return [];

    const limit = Math.min(
      Math.max(Number(searchOptions.limit) || 5, 1),
      25
    );

    return directory
      .map(item => ({
        item,
        score: scoreItem(q, item)
      }))
      .filter(row => row.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(row => toResult(row.item, row.score))
      .filter(Boolean);
  }

  // ----------------------------------------------------
  // FIND ONE TOOL OR PAGE
  // ----------------------------------------------------

  function find(query) {
    const q = normalize(query);
    if (!q) return null;

    const exact = directory.find(
      item => normalize(item.name) === q
    );

    if (exact) return toResult(exact, 100);

    return search(query, { limit: 1 })[0] || null;
  }

  // ----------------------------------------------------
  // MATCH A USER MESSAGE
  // ----------------------------------------------------

  async function findForMessage({
    message = "",
    intent = ""
  } = {}) {
    const text = normalize(message);
    const requestedIntent = normalize(intent);

    // Short greetings and acknowledgements are not tool searches.
    // This also prevents "hi" from matching inside "whitespace".
    if (!text || text.length < 3) return null;

    const isNewsRequest =
      /\b(news|breaking|latest|headline|समाचार|खबर)\b/u.test(text) ||
      requestedIntent === "news";

    const asksToOpenNewsPage =
      /(open|visit|link|page|खोल|लिंक)/u.test(text);

    if (isNewsRequest && !asksToOpenNewsPage) {
      return null;
    }

    if (isNewsRequest && asksToOpenNewsPage) {
      return find("Daily Updates / News");
    }

    return search(message, { limit: 1 })[0] ||
      find(intent) ||
      null;
  }

  // ----------------------------------------------------
  // FETCH LATEST PUBLISHED NEWS
  // ----------------------------------------------------

  async function getLatestNews(newsOptions = {}) {
    if (typeof fetchImpl !== "function") {
      return {
        success: false,
        error: "Fetch is not available.",
        posts: []
      };
    }

    const limit = Math.min(
      Math.max(Number(newsOptions.limit) || 10, 1),
      50
    );

    try {
      const response = await fetchImpl(newsEndpoint, {
        method: "GET",
        headers: { Accept: "application/json" },
        signal: newsOptions.signal
      });

      if (!response.ok) {
        return {
          success: false,
          error: `News API returned HTTP ${response.status}.`,
          posts: []
        };
      }

      const data = await response.json();

      if (
        !data ||
        data.success !== true ||
        !Array.isArray(data.posts)
      ) {
        return {
          success: false,
          error: "News response format was not recognized.",
          posts: []
        };
      }

      const posts = data.posts.slice(0, limit).map(post => ({
        id: post.id ?? null,
        title: clean(
          post.seo_title || post.title || "Untitled news",
          300
        ),
        description: clean(
          post.meta_description ||
          post.description ||
          post.summary || "",
          600
        ),
        category: clean(post.category || post.type || "News", 80),
        publishedAt: post.published_at || post.created_at || null,
        slug: clean(post.slug || "", 250),
        url: makeArticleUrl(post),
        source: "ZIWAN YATTRA published news"
      }));

      return {
        success: true,
        count: posts.length,
        posts,
        pageUrl: `${WEBSITE}/daily-updates.html`
      };

    } catch (error) {
      return {
        success: false,
        error: "Could not retrieve published news right now.",
        detail: clean(error.message, 200),
        posts: []
      };
    }
  }

  // ----------------------------------------------------
  // SEARCH PUBLISHED NEWS
  // ----------------------------------------------------

  async function searchNews(query, newsOptions = {}) {
    const q = normalize(query);

    const result = await getLatestNews({
      limit: newsOptions.fetchLimit || 50,
      signal: newsOptions.signal
    });

    if (!result.success) return result;

    if (!q) {
      return {
        ...result,
        posts: result.posts.slice(0, newsOptions.limit || 10)
      };
    }

    const words = q.split(" ").filter(word => word.length > 1);

    const matches = result.posts
      .map(post => {
        const text = normalize(
          `${post.title} ${post.description} ${post.category} ${post.slug}`
        );

        const score = words.reduce(
          (total, word) =>
            total + (text.includes(word) ? 1 : 0),
          0
        );

        return { post, score };
      })
      .filter(row => row.score > 0)
      .sort((a, b) => b.score - a.score);

    return {
      success: true,
      count: matches.length,
      posts: matches
        .slice(0, newsOptions.limit || 10)
        .map(row => row.post),
      pageUrl: `${WEBSITE}/daily-updates.html`
    };
  }

  // ----------------------------------------------------
  // LIST DIRECTORY CONTENT
  // ----------------------------------------------------

  function listDailyTools(category = null) {
    const selected = category
      ? dailyTools.filter(
          item => normalize(item.category) === normalize(category)
        )
      : dailyTools;

    return selected
      .map(item => toResult(item))
      .filter(Boolean);
  }

  function listPages() {
    return [
      ...pages,
      ...creatorCards,
      ...mobileCards,
      ...TECHNICIAN_CARDS,
      ...gamingCards
    ]
      .map(item => toResult(item))
      .filter(Boolean);
  }

  function listGovernmentPortals() {
    return governmentCards
      .map(item => toResult(item))
      .filter(Boolean);
  }

  function listShoppingProducts() {
    return shoppingCards
      .map(item => toResult(item))
      .filter(Boolean);
  }

  function getCategories() {
    return Object.keys(DAILY_TOOL_CATEGORIES);
  }

  // ----------------------------------------------------
  // DIRECTORY STATISTICS
  // ----------------------------------------------------

  function getStats() {
    return {
      dailyTools: dailyTools.length,
      dailyToolCategories:
        Object.keys(DAILY_TOOL_CATEGORIES).length,
      mainWebsitePages: pages.length,
      creatorCards: creatorCards.length,
      mobileHelpCategories: mobileCards.length,
      technicianCards: TECHNICIAN_CARDS.length,
      gamingCards: gamingCards.length,
      governmentPortals: governmentCards.length,
      shoppingProducts: shoppingCards.length,
      totalDirectoryItems: directory.length,
      newsEndpoint,
      newsMode: "Dynamic published posts from backend API"
    };
  }

  return Object.freeze({
    find,
    findForMessage,
    search,
    listDailyTools,
    listPages,
    listGovernmentPortals,
    listShoppingProducts,
    getCategories,
    getStats,
    getLatestNews,
    searchNews,
    makeArticleUrl
  });
}

// ------------------------------------------------------
// DEFAULT EXPORT
// ------------------------------------------------------

export default createTools;
