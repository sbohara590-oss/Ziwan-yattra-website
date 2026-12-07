/**
 * ZIWAN YATTRA AI — Gemini text provider adapter
 * Uses Google's REST API with the server-side GEMINI_API_KEY environment variable.
 * No API key is ever sent to the browser.
 */

const DEFAULT_MODEL = "gemini-2.5-flash-lite";

export function createGeminiAdapter(options = {}) {
  const apiKey = String(options.apiKey || process.env.GEMINI_API_KEY || "").trim();
  const model = String(options.model || process.env.GEMINI_MODEL || DEFAULT_MODEL).trim();
  const timeoutMs = Math.min(Math.max(Number(options.timeoutMs) || 25000, 5000), 60000);

  return Object.freeze({
    enabled: Boolean(apiKey),
    model,
    async generate(input = {}) {
      if (!apiKey) return null;

      const message = typeof input.message === "string" ? input.message.trim() : "";
      if (!message) return null;

      const language = String(input.language || "auto").slice(0, 30);
      const knowledgeText = input.knowledge?.answer
        ? `\n\nVerified ZIWAN YATTRA website information:\n${String(input.knowledge.answer).slice(0, 5000)}`
        : "";
      const systemInstruction = [
        "You are ZIWAN YATTRA AI, the helpful assistant of https://ziwanyattra.com.",
        "Your public identity and brand name is only ZIWAN YATTRA AI. Do not present yourself as Google or Gemini.",
        "Reply naturally and accurately. Do not invent website features, live facts, or actions you have not performed.",
        "Use the user's language. If the user writes Hinglish, reply in friendly Hinglish; support Hindi, English, Nepali and other languages.",
        "If verified website information is supplied, prioritize it and do not contradict it.",
        `Requested language code: ${language}.`
      ].join(" ");

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey
            },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemInstruction }] },
              contents: [{ role: "user", parts: [{ text: `${message}${knowledgeText}` }] }],
              generationConfig: { temperature: 0.6, maxOutputTokens: 900 }
            }),
            signal: controller.signal
          }
        );

        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          const error = new Error(`Gemini API request failed (${response.status}).`);
          error.status = response.status;
          error.publicMessage = response.status === 429
            ? "Free AI usage limit abhi poori ho gayi hai. Thodi der baad dobara try karein."
            : "ZIWAN YATTRA AI abhi jawab nahi de pa raha. Kripya thodi der baad try karein.";
          throw error;
        }

        const answer = data?.candidates?.[0]?.content?.parts
          ?.map(part => typeof part.text === "string" ? part.text : "")
          .join("\n")
          .trim();

        if (!answer) {
          const error = new Error("Gemini returned an empty response.");
          error.publicMessage = "Is baar AI ka jawab nahi mil paya. Dobara try karein.";
          throw error;
        }

        return { answer, provider: "gemini", model };
      } catch (error) {
        if (error.name === "AbortError") {
          const timeoutError = new Error("Gemini API timed out.");
          timeoutError.publicMessage = "AI ko jawab dene mein zyada samay lag raha hai. Dobara try karein.";
          throw timeoutError;
        }
        throw error;
      } finally {
        clearTimeout(timeout);
      }
    }
  });
}

export default createGeminiAdapter;
