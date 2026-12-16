import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { createAiService } from './service-ai.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
require("dotenv").config({
  path: require("path").join(__dirname, ".env")
});

const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const { createClient } = require("@supabase/supabase-js");
const crypto = require("crypto");
const app = express();app.use(express.static(path.join(__dirname, "public")));
app.use((req, res, next) => {
  console.log("REQUEST CHECK:", {
    path: req.originalUrl,
    method: req.method,
    userAgent: req.headers["user-agent"],
cfRay: req.headers["cf-ray"] || null,
rndrId: req.headers["rndr-id"] || null,
ip: req.ip
  });

  res.on("finish", () => {
  console.log("RESPONSE CHECK:", {
    path: req.originalUrl,
    status: res.statusCode,
    cfRay: req.headers["cf-ray"] || null,
    rndrId: req.headers["rndr-id"] || null
  });
});

  next();
});
app.set('trust proxy', 1);
const PORT = Number(process.env.PORT) || 3000;
const enquiriesFile = path.join(__dirname, "enquiries.json");

const rawSupabaseUrl = process.env.SUPABASE_URL?.trim();
const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY?.trim();

if (!rawSupabaseUrl || !supabaseKey) {
  console.error(
    "Missing SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY in backend/.env"
  );
  process.exit(1);
}

// Yeh naya code automatically base URL nikal lega, chahe tumne galti se
// /rest/v1/ ya kuch aur extra laga diya ho.
let supabaseUrl;
try {
  const parsedUrl = new URL(rawSupabaseUrl);
  supabaseUrl = parsedUrl.origin; 
  console.log("✅ DEBUG: Final Supabase URL is:", supabaseUrl);
} catch (error) {
  console.error("❌ Supabase URL configuration error:", error.message);
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);
const adminSecretKey = process.env.SUPABASE_SECRET_KEY?.trim();

if (!adminSecretKey) {
  console.error("Missing SUPABASE_SECRET_KEY in backend/.env");
  process.exit(1);
}

const adminSupabase = createClient(supabaseUrl, adminSecretKey);


// ===== FACEBOOK PAGE AUTO-PUBLISH =====
async function publishToFacebookPage(post) {
  const pageId = process.env.META_PAGE_ID?.trim();
  const pageAccessToken = process.env.META_PAGE_ACCESS_TOKEN?.trim();
  const graphVersion = (process.env.META_GRAPH_API_VERSION || "v27.0").trim();

  if (!pageId || !pageAccessToken) {
    console.warn("Facebook publishing skipped: Meta Page credentials are missing.");
    return;
  }

  const endpoint = post.image_url
    ? `https://graph.facebook.com/${graphVersion}/${pageId}/photos`
    : `https://graph.facebook.com/${graphVersion}/${pageId}/feed`;

  const body = new URLSearchParams({ access_token: pageAccessToken });
  if (post.image_url) {
    body.set("url", post.image_url);
    body.set("caption", `${post.title}\n\n${post.description || ""}\n\nhttps://share.ziwanyattra.com/share/${post.slug}`);
  } else {
    body.set("message", `${post.title}\n\n${post.description || ""}`);
    body.set("link", `https://share.ziwanyattra.com/share/${post.slug}`);
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body
  });
  const result = await response.json().catch(() => ({}));

  if (!response.ok || result.error) {
    throw new Error(result.error?.message || `Facebook API returned HTTP ${response.status}`);
  }

  console.log("Facebook Page post published:", result.id || result.post_id || "success");
}
// ===== END FACEBOOK PAGE AUTO-PUBLISH =====
// ===== FIREBASE PUSH NOTIFICATIONS =====
const firebaseAdmin = require("firebase-admin");

const serviceAccountPath =
  process.env.FIREBASE_SERVICE_ACCOUNT_PATH ||
  "/etc/secrets/firebase-service-account.json";

const serviceAccount = JSON.parse(
  fs.readFileSync(serviceAccountPath, "utf8")
);

if (!firebaseAdmin.apps.length) {
  firebaseAdmin.initializeApp({
    credential: firebaseAdmin.credential.cert(serviceAccount)
  });
}

const firebaseMessaging = firebaseAdmin.messaging();
app.disable("x-powered-by");
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "20mb" })); // AI attachments: max 14 MiB raw + base64/JSON overhead

// ZY GROWZA auth is isolated under its own API namespace.
// Existing ZIWAN YATTRA AI authentication and routes remain unchanged.
const { createGrowzaAuthRouter } = await import("./growza-auth.js");

const allowedOrigins = new Set([
    'https://sbohara590-oss.github.io',
    "https://ziwanyattra.com",
    "https://www.ziwanyattra.com",
    "https://share.ziwanyattra.com",
    'http://127.0.0.1:5500',
    'http://localhost:5500',
    'http://127.0.0.1:5501',
    'http://localhost:5501',
    'http://localhost:3000'
]);


app.use((req, res, next) => {
  // CORS restrictions only for API routes
  if (req.path.startsWith("/api")) {
    const origin = req.headers.origin;

    if (origin && !allowedOrigins.has(origin)) {
      return res.status(403).json({
        success: false,
        error: "Origin not allowed."
      });
    }

    if (origin) {
      res.setHeader("Access-Control-Allow-Origin", origin);
    }

    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

    if (req.method === "OPTIONS") {
      return res.sendStatus(204);
    }
  }

  next();
});
app.use("/api", rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    error: "Too many requests. Please try again later."
  }
}));
app.use("/api/growza/auth", createGrowzaAuthRouter({ supabase, adminSupabase }));

// ===== ZIWAN YATTRA AI SERVICE CONNECTION =====
// Optional modules are loaded only when present. This keeps the existing
// website/backend operational even if a future AI module has not been deployed.
async function loadOptionalAiModule(candidates) {
  for (const relativePath of candidates) {
    try {
      return await import(new URL(relativePath, `file://${__filename}`).href);
    } catch (error) {
      if (error.code !== "ERR_MODULE_NOT_FOUND" && error.code !== "MODULE_NOT_FOUND") {
        console.error(`AI module load warning (${relativePath}):`, error.message);
      }
    }
  }
  return null;
}

function getAiFactory(moduleObject, names = []) {
  if (!moduleObject) return null;
  for (const name of names) {
    if (typeof moduleObject[name] === "function") return moduleObject[name];
  }
  if (typeof moduleObject.default === "function") return moduleObject.default;
  return null;
}

async function createOptionalAiAdapter(moduleObject, names, options = {}) {
  const factory = getAiFactory(moduleObject, names);
  if (!factory) return moduleObject?.default || moduleObject?.adapter || null;
  try {
    return await factory(options);
  } catch (error) {
    console.error("AI adapter initialization warning:", error.message);
    return null;
  }
}

const [brainModule, knowledgeModule, toolsModule, languageModule, safetyModule, geminiModule] = await Promise.all([
  loadOptionalAiModule(["./ai/brain.js", "./brain.js"]),
  loadOptionalAiModule(["./ai/knowledge.js", "./knowledge.js"]),
  loadOptionalAiModule(["./ai/tools.js", "./tools.js"]),
  loadOptionalAiModule(["./ai/language.js", "./language.js"]),
  loadOptionalAiModule(["./ai/safety.js", "./safety.js"]),
  loadOptionalAiModule(["./gemini-adapter.js", "./ai/gemini-adapter.js"])
]);

const aiKnowledge = await createOptionalAiAdapter(
  knowledgeModule,
  ["createKnowledge"],
  { brandName: "ZIWAN YATTRA", websiteUrl: "https://ziwanyattra.com" }
);
const aiTools = await createOptionalAiAdapter(
  toolsModule,
  ["createTools"],
  { websiteUrl: "https://ziwanyattra.com", apiBaseUrl: "https://ziwan-yattra-backend.onrender.com" }
);
const aiBrain = await createOptionalAiAdapter(
  brainModule,
  ["createBrain"],
  { knowledge: aiKnowledge, tools: aiTools, brandName: "ZIWAN YATTRA" }
);
const aiLanguage = await createOptionalAiAdapter(
  languageModule,
  ["createLanguage"],
  { defaultLanguage: "en" }
);
const aiSafety = await createOptionalAiAdapter(
  safetyModule,
  ["createSafety"],
  { maxMessageLength: 4000 }
);
const aiGemini = await createOptionalAiAdapter(
  geminiModule,
  ["createGeminiAdapter"],
  { model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite" }
);

console.log("ZIWAN YATTRA AI modules:", {
  brain: Boolean(aiBrain),
  knowledge: Boolean(aiKnowledge),
  tools: Boolean(aiTools),
  language: Boolean(aiLanguage),
  safety: Boolean(aiSafety),
  gemini: Boolean(aiGemini?.enabled)
});

const aiService = createAiService({
  brain: aiBrain,
  knowledge: aiKnowledge,
  tools: aiTools,
  language: aiLanguage,
  safety: aiSafety,
  apiAdapter: aiGemini,
  logger: console
}, {
  brandName: "ZIWAN YATTRA",
  websiteUrl: "https://ziwanyattra.com",
  maxMessageLength: 4000,
  maxHistoryItems: 12,
  allowMemoryByDefault: false
});

const aiChatLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    error: "Bahut jaldi requests aa rahi hain. Kripya ek minute baad dobara try karein."
  }
});

// Verify every AI request against Supabase Auth. Never trust a user ID
// supplied by the browser; identity comes only from the validated access token.
async function requireSupabaseUser(req, res, next) {
  const authorization = req.headers.authorization || "";
  if (!authorization.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      error: "Please log in to use ZIWAN YATTRA AI."
    });
  }

  const accessToken = authorization.slice(7).trim();
  if (!accessToken || accessToken.length > 8192) {
    return res.status(401).json({
      success: false,
      error: "Invalid login session. Please log in again."
    });
  }

  try {
    // getUser(token) validates the JWT with Supabase Auth rather than merely
    // decoding it locally. The publishable-key client is safe for this check.
    const { data, error } = await supabase.auth.getUser(accessToken);
    const user = data?.user;

    if (error || !user?.id) {
      return res.status(401).json({
        success: false,
        error: "Your login session is invalid or expired. Please log in again."
      });
    }

    if (user.banned_until && Date.parse(user.banned_until) > Date.now()) {
      return res.status(403).json({
        success: false,
        error: "This account is temporarily restricted."
      });
    }

    req.supabaseUser = user;
    next();
  } catch (error) {
    console.error("Supabase token verification error:", error.message);
    return res.status(503).json({
      success: false,
      error: "Login verification is temporarily unavailable. Please try again."
    });
  }
}

const AI_MAX_ATTACHMENTS = 5;
const AI_MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
const AI_MAX_TOTAL_ATTACHMENT_BYTES = 14 * 1024 * 1024;
const AI_ALLOWED_ATTACHMENT_TYPES = new Set([
  "image/jpeg", "image/png", "image/webp", "image/gif",
  "application/pdf",
  "text/plain", "text/markdown", "text/csv",
  "audio/wav", "audio/x-wav", "audio/mpeg", "audio/mp3",
  "audio/aiff", "audio/aac", "audio/ogg", "audio/flac",
  "audio/webm", "audio/mp4"
]);

function validateAiAttachments(attachments) {
  if (attachments == null) return { ok: true, attachments: [] };
  if (!Array.isArray(attachments)) {
    return { ok: false, status: 400, error: "Attachment format is invalid." };
  }
  if (attachments.length > AI_MAX_ATTACHMENTS) {
    return { ok: false, status: 413, error: "Ek message mein maximum 5 files attach kar sakte hain." };
  }

  let totalBytes = 0;
  const cleaned = [];

  for (const item of attachments) {
    if (!item || typeof item !== "object") {
      return { ok: false, status: 400, error: "An attachment is invalid. Please select it again." };
    }

    const mimeType = String(item.mimeType || item.mime_type || item.type || "")
      .split(";")[0].trim().toLowerCase();
    if (!AI_ALLOWED_ATTACHMENT_TYPES.has(mimeType)) {
      return { ok: false, status: 415, error: "Unsupported file type. Send a photo, PDF, text or supported audio file." };
    }

    let data = item.data || item.base64 || "";
    if (typeof data !== "string") {
      return { ok: false, status: 400, error: "File data is invalid." };
    }
    data = data.replace(/^data:[^,]*;base64,/i, "").replace(/\\s+/g, "");
    if (!data || data.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(data)) {
      return { ok: false, status: 400, error: "File upload is incomplete. Please upload it again." };
    }

    const bytes = Buffer.from(data, "base64");
    if (!bytes.length || bytes.toString("base64") !== data) {
      return { ok: false, status: 400, error: "File data could not be read. Please select it again." };
    }
    if (bytes.length > AI_MAX_ATTACHMENT_BYTES) {
      return { ok: false, status: 413, error: "Each photo, PDF or audio file must be 10 MB or smaller." };
    }

    totalBytes += bytes.length;
    if (totalBytes > AI_MAX_TOTAL_ATTACHMENT_BYTES) {
      return { ok: false, status: 413, error: "Combined file size must be 14 MB or smaller." };
    }

    cleaned.push({
      name: typeof item.name === "string" ? item.name.replace(/[\\u0000-\\u001f]/g, "").slice(0, 180) : "attachment",
      mimeType,
      data
    });
  }

  return { ok: true, attachments: cleaned };
}

app.post("/api/ai/chat", aiChatLimiter, requireSupabaseUser, async (req, res) => {
  try {
    const payload = req.body && typeof req.body === "object" ? req.body : {};
    const message = typeof payload.message === "string" ? payload.message.trim() : "";
    const attachmentResult = validateAiAttachments(payload.attachments);

    if (!attachmentResult.ok) {
      return res.status(attachmentResult.status).json({
        success: false,
        error: attachmentResult.error
      });
    }

    if (!message && attachmentResult.attachments.length === 0) {
      return res.status(400).json({ success: false, error: "Please enter a message or attach a file." });
    }
    if (message.length > 4000) {
      return res.status(413).json({ success: false, error: "Message is too long. Maximum 4000 characters are allowed." });
    }

    const history = Array.isArray(payload.history)
      ? payload.history.slice(-12).map(item => {
          if (!item || typeof item !== "object") return null;
          const role = String(item.role || "").toLowerCase();
          const content = item.content ?? item.text ?? item.message;
          if (!["user", "assistant", "model"].includes(role) || typeof content !== "string") return null;
          return { role, content: content.slice(0, 4000) };
        }).filter(Boolean)
      : [];

    const result = await aiService.handleChat({
      message,
      language: payload.language,
      conversationId: payload.conversationId,
      requestId: payload.requestId,
      history,
      attachments: attachmentResult.attachments,
      // Memory remains off unless the user explicitly opts in.
      allowMemory: payload.allowMemory === true,
      // This ID is taken only from the user returned by Supabase Auth.
      userId: req.supabaseUser.id
    });

    return res.status(result.success ? 200 : (result.statusCode || 500)).json(result);
  } catch (error) {
    console.error("AI chat route error:", error.message);
    return res.status(500).json({
      success: false,
      error: "AI assistant is temporarily unavailable. Please try again shortly."
    });
  }
});
// Natural AI voice (Gemini TTS). Uses the same server-side GEMINI_API_KEY;
// the browser never receives the provider key.
const aiTtsLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 12,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { success: false, error: "Voice requests bahut jaldi aa rahi hain. Ek minute baad try karein." }
});

app.post("/api/ai/tts", aiTtsLimiter, requireSupabaseUser, async (req, res) => {
  try {
    const payload = req.body && typeof req.body === "object" ? req.body : {};
    const text = typeof payload.text === "string" ? payload.text.trim() : "";
    if (!text || text.length > 4000) {
      return res.status(400).json({ success: false, error: "Voice text is empty or longer than 4000 characters." });
    }
    if (!aiGemini || typeof aiGemini.synthesizeSpeech !== "function") {
      return res.status(503).json({ success: false, error: "Natural voice service is not configured." });
    }
    const result = await aiGemini.synthesizeSpeech({
      text,
      languageCode: payload.languageCode,
      voice: payload.voice,
      style: payload.style
    });
    return res.json({ success: true, audio: result.audio, mimeType: result.mimeType, model: result.model, voice: result.voice });
  } catch (error) {
    console.error("AI TTS route error:", error.message);
    return res.status(error.status || 500).json({
      success: false,
      error: error.publicMessage || "Natural voice is temporarily unavailable."
    });
  }
});

// ===== END ZIWAN YATTRA AI SERVICE CONNECTION =====

// Render health check: support both GET / and HEAD / without changing existing API routes.
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    service: "ZIWAN YATTRA backend",
    status: "running"
  });
});
app.head("/", (req, res) => {
  res.sendStatus(200);
});

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "ZIWAN YATTRA backend is running."
  });
});
// Save browser push subscription
app.post("/api/push/subscribe", async (req, res) => {
  const token = req.body?.token;

  if (typeof token !== "string" || token.length < 50 || token.length > 4096) {
    return res.status(400).json({
      success: false,
      error: "Invalid notification token."
    });
  }

  try {
    const { error } = await adminSupabase
      .from("push_subscriptions")
      .upsert({ token }, { onConflict: "token" });

    if (error) throw error;

    return res.json({ success: true });
  } catch (error) {
    console.error("Push subscription error:", error.message);
    return res.status(500).json({
      success: false,
      error: "Could not save notification subscription."
    });
  }
});

app.post("/api/enquiries", async (req, res) => {
  const { category, helpType, details, email = "" } = req.body || {};

  if (
    typeof category !== "string" ||
    !category.trim() ||
    typeof helpType !== "string" ||
    !helpType.trim() ||
    typeof details !== "string" ||
    !details.trim()
  ) {
    return res.status(400).json({
      success: false,
      error: "Category, type of help, and requirements are required."
    });
  }

  if (
    category.length > 100 ||
    helpType.length > 100 ||
    details.length > 3000 ||
    typeof email !== "string" ||
    email.length > 254
  ) {
    return res.status(400).json({
      success: false,
      error: "One or more fields are too long or invalid."
    });
  }

  const enquiry = {
  "Category": category.trim(),
  "Help type": helpType.trim(),
  "Details": details.trim(),
  "Email": email.trim()
};

  try {
    const { error } = await supabase
      .from("enquiries")
      .insert(enquiry);

    if (error) {
      console.error("SUPABASE INSERT ERROR:", {
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint
      });

      return res.status(500).json({
        success: false,
        error: "Supabase could not save the enquiry.",
        code: error.code || "SUPABASE_ERROR"
      });
    }

    // Local backup is best-effort; Supabase is the primary database.
    try {
      let entries = [];

      if (fs.existsSync(enquiriesFile)) {
        const saved = JSON.parse(
          fs.readFileSync(enquiriesFile, "utf8")
        );

        if (Array.isArray(saved)) {
          entries = saved;
        }
      }

      entries.push({
        ...enquiry,
        saved_at: new Date().toISOString()
      });

      fs.writeFileSync(
        enquiriesFile,
        JSON.stringify(entries, null, 2),
        "utf8"
      );
    } catch (backupError) {
      console.error("Local backup failed:", backupError.message);
    }

    return res.status(201).json({
      success: true,
      message: "Enquiry saved successfully."
    });
  } catch (error) {
    console.error("Unexpected enquiry error:", error.message);

    return res.status(500).json({
      success: false,
      error: "Server error while saving enquiry."
    });
  }
});
function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const aa = Buffer.from(a);
  const bb = Buffer.from(b);
  return aa.length === bb.length && crypto.timingSafeEqual(aa, bb);
}

function createAdminToken() {
  const payload = Buffer.from(JSON.stringify({
    exp: Date.now() + 2 * 60 * 60 * 1000
  })).toString("base64url");

  const signature = crypto
    .createHmac("sha256", process.env.ADMIN_SESSION_SECRET)
    .update(payload)
    .digest("base64url");

  return `${payload}.${signature}`;
}

function requireAdmin(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const parts = token.split(".");

  if (parts.length !== 2) {
    return res.status(401).json({
      success: false,
      error: "Please log in."
    });
  }

  const [payload, signature] = parts;
  const expected = crypto
    .createHmac("sha256", process.env.ADMIN_SESSION_SECRET)
    .update(payload)
    .digest("base64url");

  if (!safeEqual(signature, expected)) {
    return res.status(401).json({
      success: false,
      error: "Invalid session."
    });
  }

  try {
    const data = JSON.parse(
      Buffer.from(payload, "base64url").toString()
    );

    if (!Number.isFinite(data.exp) || data.exp < Date.now()) {
      return res.status(401).json({
        success: false,
        error: "Session expired."
      });
    }
  } catch {
    return res.status(401).json({
      success: false,
      error: "Invalid session."
    });
  }

  next();
}

app.post("/api/admin/login", (req, res) => {
  const password = req.body?.password;

  if (!safeEqual(password, process.env.ADMIN_PASSWORD)) {
    return res.status(401).json({
      success: false,
      error: "Incorrect password."
    });
  }

  return res.json({
    success: true,
    token: createAdminToken()
  });
});

app.post("/api/admin/posts", requireAdmin, async (req, res) => {
  const {
    title,
    category,
    description,
    content,
    image_url = "",
    internal_links = [],
    seo_title = "",
    meta_description = "",
    focus_keywords = "",
    seo_slug = "",
    status = "draft"
  } = req.body || {};

  const categories = [
    "News",
    "National",
    "International",
    "Local",
    "Sports",
    "Gaming",
    "Entertainment"
  ];

  if (
    typeof title !== "string" || !title.trim() || title.trim().length > 180 ||
    !categories.includes(category) ||
    typeof description !== "string" || !description.trim() || description.trim().length > 500 ||
    typeof content !== "string" || !content.trim() ||
    typeof image_url !== "string" || image_url.length > 2000 ||
    !Array.isArray(internal_links) ||
    !internal_links.every(x => typeof x === "string" && x.length <= 500) ||
    typeof seo_title !== "string" || seo_title.length > 180 ||
    typeof meta_description !== "string" || meta_description.length > 300 ||
    typeof focus_keywords !== "string" || focus_keywords.length > 500 ||
    typeof seo_slug !== "string" || seo_slug.length > 180 ||
    !["draft", "published"].includes(status)
  ) {
    return res.status(400).json({
      success: false,
      error: "Please check all post and SEO fields."
    });
  }

  const makeSlug = value => value.trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 150);

  const slug = seo_slug.trim() ? makeSlug(seo_slug) : makeSlug(title);

  if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return res.status(400).json({
      success: false,
      error: "Invalid SEO URL slug. Use lowercase letters, numbers and hyphens."
    });
  }

  try {
    const now = new Date().toISOString();

    const { data, error } = await adminSupabase
      .from("daily_posts")
      .insert({
        title: title.trim(),
        slug,
        category,
        description: description.trim(),
        content: content.trim(),
        image_url: image_url.trim(),
        internal_links,
        seo_title: seo_title.trim(),
        meta_description: meta_description.trim(),
        focus_keywords: focus_keywords.trim(),
        status,
        updated_at: now,
        published_at: status === "published" ? now : null
      })
      .select()
      .single();

    if (error) {
      console.error("Admin post insert error:", error.code, error.message);
      return res.status(500).json({
        success: false,
        error: error.code === "23505"
          ? "This URL slug already exists. Please choose another SEO URL slug."
          : "Could not save the post. Check server logs and database settings."
      });
    }

    // ===== SEND PUSH NOTIFICATION AFTER PUBLISH =====
    if (status === "published") {
      try {
        const { data: subscribers, error: tokenError } = await adminSupabase
          .from("push_subscriptions")
          .select("token");

        if (tokenError) throw tokenError;

        const tokens = (subscribers || []).map(item => item.token).filter(Boolean);

        for (let i = 0; i < tokens.length; i += 500) {
          const batch = tokens.slice(i, i + 500);
          const result = await firebaseMessaging.sendEachForMulticast({
            tokens: batch,
            notification: {
              title: "ZIWAN YATTRA",
              body: title.trim()
            },
            data: {
              title: "ZIWAN YATTRA",
              body: title.trim(),
              url: `https://ziwanyattra.com/article.html?slug=${slug}`
            }
          });

          const invalidTokens = [];
          result.responses.forEach((response, index) => {
            if (
              !response.success &&
              [
                "messaging/registration-token-not-registered",
                "messaging/invalid-registration-token"
              ].includes(response.error?.code)
            ) {
              invalidTokens.push(batch[index]);
            }
          });

          if (invalidTokens.length) {
            await adminSupabase
              .from("push_subscriptions")
              .delete()
              .in("token", invalidTokens);
          }
        }

        console.log("ZIWAN YATTRA push notification completed.");
      } catch (pushError) {
        console.error("Push notification error:", pushError.message);
      }
    }

    // ===== PUBLISH TO FACEBOOK AFTER WEBSITE POST IS SAVED =====
    if (status === "published") {
      try {
        await publishToFacebookPage(data);
      } catch (facebookError) {
        // A Facebook failure must not undo a successful website publish.
        console.error("Facebook Page publishing error:", facebookError.message);
      }
    }

    return res.status(201).json({ success: true, post: data });
  } catch (error) {
    console.error("Admin post error:", error.message);
    return res.status(500).json({ success: false, error: "Server error." });
  }
});

// Daily Updates: fetch published posts with view counts
app.get("/api/daily-posts", async (req, res) => {
  try {
    const { data: posts, error: postsError } = await supabase
      .from("daily_posts")
      .select("*")
      .eq("status", "published")
      .order("created_at", { ascending: false });

    if (postsError) throw postsError;

    const postRows = posts || [];
    const postIds = postRows
      .map(post => post.id)
      .filter(id => id !== null && id !== undefined);

    let statsRows = [];

    if (postIds.length > 0) {
      const { data: stats, error: statsError } = await adminSupabase
        .from("daily_post_stats")
        .select("post_id, views")
        .in("post_id", postIds);

      if (statsError) throw statsError;
      statsRows = stats || [];
    }

    const viewsByPostId = new Map(
      statsRows.map(row => [
        String(row.post_id),
        Number(row.views) || 0
      ])
    );

    const updatedPosts = postRows.map(post => ({
      ...post,
      views: viewsByPostId.get(String(post.id)) || 0
    }));

    return res.json({
      success: true,
      posts: updatedPosts
    });

  } catch (error) {
    console.error("Daily posts fetch error:", error.message);

    return res.status(500).json({
      success: false,
      error: "Could not load daily posts."
    });
  }
});

// ===== SINGLE ARTICLE GET API =====

// Fetch one published article by slug
app.get("/api/daily-posts/by-slug/:slug", async (req, res) => {
  try {
    const slug = String(req.params.slug || "").trim();

    if (!slug || slug.length > 250) {
      return res.status(400).json({
        success: false,
        error: "Invalid article slug."
      });
    }

    const { data: post, error } = await supabase
      .from("daily_posts")
      .select("*")
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();

    if (error) throw error;

    if (!post) {
      return res.status(404).json({
        success: false,
        error: "Article not found."
      });
    }

    return res.json({
      success: true,
      post
    });
  } catch (error) {
    console.error("Single article fetch error:", error.message);
    return res.status(500).json({
      success: false,
      error: "Could not load article."
    });
  }
});

// Fetch one published article by ID
app.get("/api/daily-posts/by-id/:id", async (req, res) => {
  try {
    const postId = Number(req.params.id);

    if (!Number.isSafeInteger(postId) || postId <= 0) {
      return res.status(400).json({
        success: false,
        error: "Invalid article ID."
      });
    }

    const { data: post, error } = await supabase
      .from("daily_posts")
      .select("*")
      .eq("id", postId)
      .eq("status", "published")
      .maybeSingle();

    if (error) throw error;

    if (!post) {
      return res.status(404).json({
        success: false,
        error: "Article not found."
      });
    }

    return res.json({
      success: true,
      post
    });
  } catch (error) {
    console.error("Single article fetch by ID error:", error.message);
    return res.status(500).json({
      success: false,
      error: "Could not load article."
    });
  }
});


// ===== ZIWAN YATTRA DYNAMIC NEWS SITEMAP =====
app.get("/sitemap.xml", async (req, res) => {
  try {
    const { data: posts, error } = await supabase
      .from("daily_posts")
      .select("slug, updated_at, published_at, created_at")
      .eq("status", "published")
      .order("created_at", { ascending: false });

    if (error) throw error;

    const staticUrls = [
      "https://ziwanyattra.com/",
      "https://ziwanyattra.com/daily-updates.html",
      "https://ziwanyattra.com/article.html",
      "https://ziwanyattra.com/daily-tools.html",
      "https://ziwanyattra.com/mobile-help.html",
      "https://ziwanyattra.com/creator-services.html",
      "https://ziwanyattra.com/ai-knowledge.html",
      "https://ziwanyattra.com/privacy-policy.html",
      "https://ziwanyattra.com/technician.html",
      "https://ziwanyattra.com/gaming.html",
      "https://ziwanyattra.com/education.html",
      "https://ziwanyattra.com/government-services.html",
      "https://ziwanyattra.com/shopping.html",
      "https://ziwanyattra.com/ziwan-yattra-rewards-promo-1.html",
      "https://ziwanyattra.com/ZIWAN-YATTRA-Computer-Tech-Book-Language-Fix.html"
    ];

    const escapeXml = (value) =>
      String(value).replace(/[<>&"']/g, (char) => ({
        "<": "&lt;",
        ">": "&gt;",
        "&": "&amp;",
        '"': "&quot;",
        "'": "&apos;"
      })[char]);

    const staticXml = staticUrls.map((url) =>
      `<url><loc>${escapeXml(url)}</loc></url>`
    ).join("");

    const articleXml = (posts || [])
      .filter((post) => post.slug)
      .map((post) => {
        const url = `https://ziwanyattra.com/article.html?slug=${encodeURIComponent(post.slug)}`;
        const date = post.updated_at || post.published_at || post.created_at;
        const lastmod = date && !Number.isNaN(Date.parse(date))
          ? `<lastmod>${new Date(date).toISOString().slice(0, 10)}</lastmod>`
          : "";

        return `<url><loc>${escapeXml(url)}</loc>${lastmod}</url>`;
      }).join("");

    res.type("application/xml").send(
      `<?xml version="1.0" encoding="UTF-8"?>` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">` +
      staticXml + articleXml + `</urlset>`
    );
  } catch (error) {
    console.error("Sitemap error:", error.message);
    res.status(500).type("text/plain").send("Could not generate sitemap.");
  }
});
// ===== END NEWS SITEMAP =====
// ===== META CRAWLER ROBOTS.TXT =====
app.get("/robots.txt", (req, res) => {
  res.status(200).type("text/plain").send(
    "User-agent: *\nAllow: /\n"
  );
});
// ===== END ROBOTS.TXT =====
// ===== REQUEST ERROR HANDLER =====
app.use((error, req, res, next) => {
  console.error("Request error:", error.message);

  if (res.headersSent) {
    return next(error);
  }

  res.status(400).json({
    success: false,
    error: "Invalid request."
  });
});

app.get("/share/:slug", async (req, res) => {
  const slug = String(req.params.slug || "")
  .replace(/[\u200B-\u200D\u2060\uFEFF]/g, "")
  .trim();

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(slug)) {
    return res.status(400).send("Invalid article link.");
  }

  try {
    const { data: post, error } = await adminSupabase
      .from("daily_posts")
      .select("title, slug, description, content, image_url, status, seo_title, meta_description, focus_keywords, published_at, created_at")
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();

    if (error) throw error;
    if (!post) return res.status(404).send("Article not found.");

    const esc = (value) =>
      String(value ?? "").replace(/[&<>"']/g, (c) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      })[c]);

    const title = String(post.seo_title || post.title || "Latest News").trim();
    const description = String(
      post.meta_description || post.description || post.content || "Read the latest news on ZIWAN YATTRA."
    ).replace(/\s+/g, " ").trim().slice(0, 300);
const author = "ZIWAN YATTRA News Desk";

const publishedDate = post.published_at || post.created_at || "";

const dateOnly = publishedDate
  ? new Date(publishedDate).toISOString().slice(0, 10)
  : "";
    const articleUrl =
      "https://ziwanyattra.com/article.html?slug=" +
      encodeURIComponent(post.slug);

    
    const shareUrl =
      "https://share.ziwanyattra.com/share/" +
      encodeURIComponent(post.slug);
    
    let imageUrl = "https://ziwanyattra.com/icons/icon-512.png";

    if (post.image_url) {
      try {
        const image = new URL(post.image_url);
        if (image.protocol === "https:" || image.protocol === "http:") {
          imageUrl = image.href;
        }
      } catch (e) {
        console.error("Invalid article image URL:", e.message);
      }
    }

    res.set("Cache-Control", "public, max-age=300");
    res.type("html").send(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} | ZIWAN YATTRA</title>
<meta name="author" content="${esc(author)}">
<meta name="date" content="${esc(dateOnly)}">
<meta property="article:author" content="${esc(author)}">
<meta property="article:published_time" content="${esc(publishedDate)}">
<meta property="og:locale" content="en_IN">
<meta name="keywords" content="${esc(post.focus_keywords || "")}">
<meta property="og:site_name" content="ZIWAN YATTRA">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(imageUrl)}">
<meta property="og:image:secure_url" content="${esc(imageUrl)}">
<meta property="og:image:alt" content="${esc(title)}">
<meta property="og:url" content="${esc(shareUrl)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(imageUrl)}">
</head>
<body>
<p>Opening <a href="${esc(articleUrl)}">${esc(title)}</a> on ZIWAN YATTRA...</p>
<script>
window.location.replace(${JSON.stringify(articleUrl)});
</script>
</body>
</html>`);
  } catch (error) {
    console.error("Social share route error:", error);
    res.status(500).send("Could not load this article.");
  }
});
// ==========================================
// FACEBOOK / WHATSAPP SHARE PREVIEW (DYNAMIC)
// ==========================================
app.get('/share/news', async (req, res) => {
    try {
        const newsId = req.query.id;

        let newsTitle = "ZIWAN YATTRA - News Article";
        let newsImage = "https://ziwanyattra.com/icons/icon-512.png";
        let newsDesc = "Read the latest news and updates on ZIWAN YATTRA.";

        if (newsId) {
            const { data: newsData, error } = await supabase
                .from('daily_posts')
                .select('title, image_url, summary')
                .eq('id', newsId)
                .single();

            if (newsData) {
                newsTitle = newsData.title || newsTitle;

                if (newsData.image_url) {
                    newsImage = newsData.image_url;
                }

                if (newsData.summary) {
                    newsDesc = newsData.summary;
                }
            }
        }

        let html = fs.readFileSync(
            path.join(process.cwd(), 'article.html'),
            'utf-8'
        );

        html = html.replace(
            '<!-- OG_IMAGE_TAG -->',
            `<meta property="og:image" content="${newsImage}" />`
        );

        html = html.replace(
            '<!-- OG_TITLE_TAG -->',
            `<meta property="og:title" content="${newsTitle}" />`
        );

        html = html.replace(
            '<!-- OG_DESC_TAG -->',
            `<meta property="og:description" content="${newsDesc}" />`
        );

        res.send(html);
    } catch (error) {
        console.error("Share error:", error);
        res.status(500).send("Internal Server Error");
    }
});
/* ===== ZIWAN YATTRA NEWS VIEWS & LIKES API ===== */

// Get views and likes for a published article
app.get("/api/daily-posts/:id/stats", async (req, res) => {
  const postId = Number(req.params.id);

  if (!Number.isSafeInteger(postId) || postId <= 0) {
    return res.status(400).json({
      success: false,
      error: "Invalid article ID."
    });
  }

  try {
    const { data: post, error: postError } = await supabase
      .from("daily_posts")
      .select("id")
      .eq("id", postId)
      .eq("status", "published")
      .maybeSingle();

    if (postError) throw postError;
    if (!post) {
      return res.status(404).json({
        success: false,
        error: "Article not found."
      });
    }

    const { data: stats, error: statsError } = await adminSupabase
      .from("daily_post_stats")
      .select("views, likes")
      .eq("post_id", postId)
      .maybeSingle();

    if (statsError) throw statsError;
    console.log("ARTICLE STATS DEBUG:", { postId, stats, statsError });
    const { count, error: likesError } = await adminSupabase
      .from("daily_post_likes")
      .select("*", { count: "exact", head: true })
      .eq("post_id", postId);

    if (likesError) throw likesError;

    return res.json({
      success: true,
      views: stats?.views || 0,
      likes: count || 0
    });
  } catch (error) {
    console.error("Article stats error:", error.message);
    return res.status(500).json({
      success: false,
      error: "Could not load article stats."
    });
  }
});

// Count a view when a published article is opened
app.post("/api/daily-posts/:id/view", async (req, res) => {
  const postId = Number(req.params.id);

  if (!Number.isSafeInteger(postId) || postId <= 0) {
    return res.status(400).json({
      success: false,
      error: "Invalid article ID."
    });
  }

  try {
    const { data: post, error: postError } = await supabase
      .from("daily_posts")
      .select("id")
      .eq("id", postId)
      .eq("status", "published")
      .maybeSingle();

    if (postError) throw postError;
    if (!post) {
      return res.status(404).json({
        success: false,
        error: "Article not found."
      });
    }

    const { data, error } = await adminSupabase.rpc(
      "increment_daily_post_view",
      { p_post_id: postId }
    );

    if (error) throw error;

    return res.json({
      success: true,
      views: data
    });
  } catch (error) {
    console.error("Article view error:", error.message);
    return res.status(500).json({
      success: false,
      error: "Could not record article view."
    });
  }
});

// Like or unlike an article
app.post("/api/daily-posts/:id/like", async (req, res) => {
  const postId = Number(req.params.id);
  const voterToken = req.body?.voter_token;

  if (
    !Number.isSafeInteger(postId) ||
    postId <= 0 ||
    typeof voterToken !== "string" ||
    voterToken.length < 16 ||
    voterToken.length > 200
  ) {
    return res.status(400).json({
      success: false,
      error: "Invalid article ID or voter token."
    });
  }

  try {
    const { data: post, error: postError } = await supabase
      .from("daily_posts")
      .select("id")
      .eq("id", postId)
      .eq("status", "published")
      .maybeSingle();

    if (postError) throw postError;
    if (!post) {
      return res.status(404).json({
        success: false,
        error: "Article not found."
      });
    }

    const voterHash = crypto
      .createHmac("sha256", process.env.ADMIN_SESSION_SECRET)
      .update("like:" + postId + ":" + voterToken)
      .digest("hex");

    const { data: existing, error: findError } = await adminSupabase
      .from("daily_post_likes")
      .select("post_id")
      .eq("post_id", postId)
      .eq("voter_hash", voterHash)
      .maybeSingle();

    if (findError) throw findError;

    let liked;

    if (existing) {
      const { error } = await adminSupabase
        .from("daily_post_likes")
        .delete()
        .eq("post_id", postId)
        .eq("voter_hash", voterHash);

      if (error) throw error;
      liked = false;
    } else {
      const { error } = await adminSupabase
        .from("daily_post_likes")
        .insert({ post_id: postId, voter_hash: voterHash });

      if (error) throw error;
      liked = true;
    }

    const { count, error: countError } = await adminSupabase
      .from("daily_post_likes")
      .select("*", { count: "exact", head: true })
      .eq("post_id", postId);

    if (countError) throw countError;

    const { error: statsError } = await adminSupabase
      .from("daily_post_stats")
      .upsert({
        post_id: postId,
        likes: count || 0,
        updated_at: new Date().toISOString()
      }, { onConflict: "post_id" });

    if (statsError) throw statsError;

    return res.json({
      success: true,
      liked,
      likes: count || 0
    });
  } catch (error) {
    console.error("Article like error:", error.message);
    return res.status(500).json({
      success: false,
      error: "Could not update like."
    });
  }
});

const server = app.listen(PORT, () => {
  console.log(`🚀 ZIWAN YATTRA backend running at http://localhost:${PORT}`);
});

server.on("error", (error) => {
  console.error("Backend startup failed:", error.message);
  process.exitCode = 1;
});
