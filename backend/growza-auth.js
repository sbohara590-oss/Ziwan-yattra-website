import express from "express";
import rateLimit from "express-rate-limit";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function createGrowzaAuthRouter({ supabase, adminSupabase }) {
  if (!supabase || !adminSupabase) {
    throw new Error("GROWZA auth requires Supabase user and admin clients.");
  }

  const router = express.Router();
  const otpLimiter = rateLimit({
    windowMs: 15 *  60 * 1000,
    limit: 5,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { success: false, error: "Too many OTP requests. Please try again later." }
  });
  const verifyLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { success: false, error: "Too many verification attempts. Please try again later." }
  });

  // POST /api/growza/auth/email/start
  router.post("/email/start", otpLimiter, async (req, res) => {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    if (!EMAIL_RE.test(email) || email.length > 254) {
      return res.status(400).json({ success: false, error: "Enter a valid email address." });
    }

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: true,
          data: { app_key: "zy_growza" }
        }
      });
      if (error) {
        console.error("GROWZA OTP start error:", error.message);
        return res.status(400).json({ success: false, error: "Could not send verification code. Check email settings and try again." });
      }
      return res.json({ success: true, message: "If the address can receive a code, an email will arrive shortly." });
    } catch (error) {
      console.error("GROWZA OTP start failure:", error.message);
      return res.status(503).json({ success: false, error: "Email verification is temporarily unavailable." });
    }
  });

  // POST /api/growza/auth/email/verify
  router.post("/email/verify", verifyLimiter, async (req, res) => {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const token = typeof req.body?.token === "string" ? req.body.token.trim() : "";
    if (!EMAIL_RE.test(email) || email.length > 254 || !/^\d{6}$/.test(token)) {
      return res.status(400).json({ success: false, error: "Enter the email address and 6-digit verification code." });
    }

    try {
      const { data, error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
      const user = data?.user;
      const session = data?.session;
      if (error || !user?.id || !session?.access_token || !session?.refresh_token) {
        return res.status(401).json({ success: false, error: "The code is invalid or expired. Request a new code." });
      }

      const { error: profileError } = await adminSupabase
        .from("growza_profiles")
        .upsert({
          user_id: user.id,
          app_key: "zy_growza",
          display_name: user.user_metadata?.full_name || user.user_metadata?.name || null,
          avatar_url: user.user_metadata?.avatar_url || null,
          updated_at: new Date().toISOString()
        }, { onConflict: "user_id" });

      if (profileError) {
        console.error("GROWZA profile creation error:", profileError.message);
        // Do not return tokens until the GROWZA app profile exists.
        return res.status(503).json({ success: false, error: "Your account was verified, but profile setup failed. Please contact support." });
      }

      return res.json({
        success: true,
        message: "ZY GROWZA email verified.",
        user: { id: user.id, email: user.email },
        session: {
          access_token: session.access_token,
          refresh_token: session.refresh_token,
          expires_at: session.expires_at,
          expires_in: session.expires_in,
          token_type: session.token_type
        }
      });
    } catch (error) {
      console.error("GROWZA OTP verification failure:", error.message);
      return res.status(503).json({ success: false, error: "Verification is temporarily unavailable." });
    }
  });

  // Check a bearer token and require an app-specific GROWZA profile.
  router.get("/session", async (req, res) => {
    const authorization = req.headers.authorization || "";
    if (!authorization.startsWith("Bearer ")) {
      return res.status(401).json({ success: false, error: "GROWZA login required." });
    }
    try {
      const { data, error } = await supabase.auth.getUser(authorization.slice(7));
      if (error || !data?.user?.id) {
        return res.status(401).json({ success: false, error: "Invalid or expired session." });
      }
      const { data: profile, error: profileError } = await adminSupabase
        .from("growza_profiles")
        .select("user_id, app_key, display_name, avatar_url, created_at")
        .eq("user_id", data.user.id)
        .eq("app_key", "zy_growza")
        .maybeSingle();
      if (profileError) throw profileError;
      if (!profile) return res.status(403).json({ success: false, error: "This account has no ZY GROWZA profile." });
      return res.json({ success: true, user: { id: data.user.id, email: data.user.email }, profile });
    } catch (error) {
      console.error("GROWZA session check error:", error.message);
      return res.status(503).json({ success: false, error: "Could not verify GROWZA session." });
    }
  });

  return router;
}
