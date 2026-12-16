
import express from "express";
import rateLimit from "express-rate-limit";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const cleanEmail = value =>
  typeof value === "string" ? value.trim().toLowerCase() : "";
const validEmail = email => EMAIL_RE.test(email) && email.length <= 254;
const validPassword = value =>
  typeof value === "string" && value.length >= 8 && value.length <= 128;

function publicSession(session) {
  if (!session?.access_token || !session?.refresh_token) return null;

  return {
    access_token: session.access_token,
    refresh_token: session.refresh_token,
    expires_at: session.expires_at,
    expires_in: session.expires_in,
    token_type: session.token_type
  };
}

export function createGrowzaAuthRouter({ supabase, adminSupabase }) {
  if (!supabase || !adminSupabase) {
    throw new Error("GROWZA auth requires Supabase user and admin clients.");
  }

  const router = express.Router();

  const signupLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-7",
    legacyHeaders: false
  });

  const verifyLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-7",
    legacyHeaders: false
  });

  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-7",
    legacyHeaders: false
  });

  async function saveGrowzaProfile(user) {
    const meta = user.user_metadata || {};

    const { error } = await adminSupabase
      .from("growza_profiles")
      .upsert({
        user_id: user.id,
        app_key: "zy_growza",
        display_name:
          meta.full_name ||
          meta.name ||
          user.email?.split("@")[0] ||
          "Creator",
        avatar_url: meta.avatar_url || meta.picture || null,
        updated_at: new Date().toISOString()
      }, { onConflict: "user_id" });

    if (error) throw error;
  }

  // SIGNUP: create account and send signup OTP
  router.post("/email/start", signupLimiter, async (req, res) => {
    const email = cleanEmail(req.body?.email);
    const password = req.body?.password;
    const fullName =
      typeof req.body?.full_name === "string"
        ? req.body.full_name.trim()
        : "";

    if (!validEmail(email)) {
      return res.status(400).json({
        success: false,
        error: "Enter a valid email address."
      });
    }

    if (!validPassword(password)) {
      return res.status(400).json({
        success: false,
        error: "Password must be 8–128 characters."
      });
    }

    if (!fullName || fullName.length > 80) {
      return res.status(400).json({
        success: false,
        error: "Enter your full name."
      });
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            app_key: "zy_growza",
            full_name: fullName,
            name: fullName
          }
        }
      });

      if (error) {
        console.error("GROWZA signup error:", error.message);
        return res.status(400).json({
          success: false,
          error: "Could not create account or send verification code."
        });
      }

      if (data?.session && data?.user) {
        await saveGrowzaProfile(data.user);

        return res.json({
          success: true,
          verified: true,
          session: publicSession(data.session),
          user: {
            id: data.user.id,
            email: data.user.email
          }
        });
      }

      return res.json({
        success: true,
        verified: false,
        message: "Verification code will arrive by email."
      });

    } catch (error) {
      console.error("GROWZA signup failure:", error.message);
      return res.status(503).json({
        success: false,
        error: "Signup is temporarily unavailable."
      });
    }
  });

  // VERIFY 6-DIGIT OTP
  router.post("/email/verify", verifyLimiter, async (req, res) => {
    const email = cleanEmail(req.body?.email);
    const token =
      typeof req.body?.token === "string"
        ? req.body.token.trim()
        : "";

    if (!validEmail(email) || !/^\d{6}$/.test(token)) {
      return res.status(400).json({
        success: false,
        error: "Enter email and 6-digit verification code."
      });
    }

    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email,
        token,
        type: "signup"
      });

      const session = publicSession(data?.session);

      if (error || !data?.user?.id || !session) {
        return res.status(401).json({
          success: false,
          error: "Invalid or expired code. Request a new code."
        });
      }

      await saveGrowzaProfile(data.user);

      return res.json({
        success: true,
        message: "ZY GROWZA email verified.",
        user: {
          id: data.user.id,
          email: data.user.email
        },
        session
      });

    } catch (error) {
      console.error("GROWZA OTP verification error:", error.message);
      return res.status(503).json({
        success: false,
        error: "Verification is temporarily unavailable."
      });
    }
  });

  // RESEND OTP
  router.post("/email/resend", signupLimiter, async (req, res) => {
    const email = cleanEmail(req.body?.email);

    if (!validEmail(email)) {
      return res.status(400).json({
        success: false,
        error: "Enter a valid email address."
      });
    }

    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email
      });

      if (error) {
        console.error("GROWZA resend error:", error.message);
        return res.status(400).json({
          success: false,
          error: "Could not resend verification code."
        });
      }

      return res.json({
        success: true,
        message: "If verification is pending, a new code will arrive shortly."
      });

    } catch (error) {
      console.error("GROWZA resend failure:", error.message);
      return res.status(503).json({
        success: false,
        error: "Resend is temporarily unavailable."
      });
    }
  });

  // EMAIL + PASSWORD LOGIN
  router.post("/password/login", loginLimiter, async (req, res) => {
    const email = cleanEmail(req.body?.email);
    const password = req.body?.password;

    if (
      !validEmail(email) ||
      typeof password !== "string" ||
      !password.length ||
      password.length > 128
    ) {
      return res.status(400).json({
        success: false,
        error: "Enter email and password."
      });
    }

    try {
      const { data, error } =
        await supabase.auth.signInWithPassword({
          email,
          password
        });

      const session = publicSession(data?.session);

      if (error || !data?.user?.id || !session) {
        return res.status(401).json({
          success: false,
          error: "Incorrect login details or email not verified."
        });
      }

      await saveGrowzaProfile(data.user);

      return res.json({
        success: true,
        user: {
          id: data.user.id,
          email: data.user.email
        },
        session
      });

    } catch (error) {
      console.error("GROWZA login error:", error.message);
      return res.status(503).json({
        success: false,
        error: "Login is temporarily unavailable."
      });
    }
  });

  // PROFILE SYNC FOR GOOGLE / FACEBOOK OAUTH
  router.post("/profile/sync", async (req, res) => {
    const authorization = req.headers.authorization || "";

    if (!authorization.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        error: "GROWZA login required."
      });
    }

    try {
      const { data, error } = await supabase.auth.getUser(
        authorization.slice(7)
      );

      if (error || !data?.user?.id) {
        return res.status(401).json({
          success: false,
          error: "Invalid or expired session."
        });
      }

      await saveGrowzaProfile(data.user);

      return res.json({ success: true });

    } catch (error) {
      console.error("GROWZA profile sync error:", error.message);
      return res.status(503).json({
        success: false,
        error: "Could not sync profile."
      });
    }
  });

  // CHECK LOGIN SESSION
  router.get("/session", async (req, res) => {
    const authorization = req.headers.authorization || "";

    if (!authorization.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        error: "GROWZA login required."
      });
    }

    try {
      const { data, error } = await supabase.auth.getUser(
        authorization.slice(7)
      );

      if (error || !data?.user?.id) {
        return res.status(401).json({
          success: false,
          error: "Invalid or expired session."
        });
      }

      const { data: profile, error: profileError } =
        await adminSupabase
          .from("growza_profiles")
          .select("user_id, app_key, display_name, avatar_url, created_at")
          .eq("user_id", data.user.id)
          .eq("app_key", "zy_growza")
          .maybeSingle();

      if (profileError) throw profileError;

      if (!profile) {
        return res.status(403).json({
          success: false,
          error: "No ZY GROWZA profile found."
        });
      }

      return res.json({
        success: true,
        user: {
          id: data.user.id,
          email: data.user.email
        },
        profile
      });

    } catch (error) {
      console.error("GROWZA session error:", error.message);
      return res.status(503).json({
        success: false,
        error: "Could not verify session."
      });
    }
  });

  return router;
        }
