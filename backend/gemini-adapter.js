/**
 * ZIWAN YATTRA AI — Gemini text provider adapter
 * Server-side REST adapter. Never expose GEMINI_API_KEY to the browser.
 */

// Gemini 2.5 access for new projects was restricted; use the current Flash-Lite model.
const DEFAULT_MODEL = "gemini-3.5-flash-lite";

function cleanString(value, maxLength = 4000) {
  return typeof value === "string" ? value.replace(/\u0000/g, "").trim().slice(0, maxLength) : "";
}

function safeProviderMessage(data) {
  const message = data?.error?.message;
  return typeof message === "string" ? message.replace(/[\r\n\t]+/g, " ").slice(0, 500) : "No provider error details returned.";
}

export function createGeminiAdapter(options = {}) {
  const apiKey = String(options.apiKey || process.env.GEMINI_API_KEY || "").trim();
  const model = String(options.model || process.env.GEMINI_MODEL || DEFAULT_MODEL).trim();
  const timeoutMs = Math.min(Math.max(Number(options.timeoutMs) || 30000, 5000), 60000);

  return Object.freeze({
    enabled: Boolean(apiKey),
    model,
    async generate(input = {}) {
      if (!apiKey) return null;

      const message = cleanString(input.message, 4000);
      if (!message) return null;

      const language = cleanString(input.language || "auto", 30);
      const contextText = typeof input.context === "string"
        ? input.context.slice(0, 5000)
        : input.context && typeof input.context === "object"
          ? JSON.stringify(input.context).slice(0, 5000)
          : "";
      const knowledgeText = input.knowledge?.answer
        ? `\n\nVerified ZIWAN YATTRA website information (use when relevant):\n${cleanString(input.knowledge.answer, 5000)}`
        : "";
      const contextBlock = contextText ? `\n\nRelevant conversation context:\n${contextText}` : "";

      const systemInstruction = [
        "You are ZIWAN YATTRA AI, a capable, friendly general-purpose assistant operated by ZIWAN YATTRA.",
        "Your public identity is ZIWAN YATTRA AI. Do not claim to be ChatGPT, Google, or Gemini.",
        "Answer the user's actual question directly. Do not ask for more details when the question is already clear.",
        "You can answer general knowledge, science, education, maths, writing, coding, troubleshooting, daily-life and creator questions using your knowledge.",
        "For simple questions, give a clear useful answer with an example when helpful. For complex questions, explain step by step.",
        "Reply in the same language and script the user uses. If the user writes Hinglish or Roman Hindi, reply in natural Hinglish/Roman Hindi; if they write Hindi, reply in Hindi; if English, reply in English. Do not switch to English unnecessarily.",
        "Use supplied verified website information when relevant, but do not limit yourself to website topics.",
        "Never invent live news, current prices, website actions, or facts that require real-time access. Say when live verification is needed.",
        "If asked what you can do, describe your real capabilities helpfully without claiming unavailable tools such as image generation, live browsing, or photo analysis unless they are connected.",
        `Requested language code: ${language}.`
      ].join(" ");

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents: [{ role: "user", parts: [{ text: `${message}${contextBlock}${knowledgeText}` }] }],
            generationConfig: { temperature: 0.7, maxOutputTokens: 1200 }
          }),
          signal: controller.signal
        });

        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          const providerDetail = safeProviderMessage(data);
          const error = new Error(`Gemini API request failed (${response.status}): ${providerDetail}`);
          error.status = response.status;
          error.publicMessage = response.status === 429
            ? "AI ka free usage limit abhi poora ho gaya hai. Thodi der baad dobara koshish karein."
            : response.status === 404
              ? "AI model abhi available nahi hai. Server par GEMINI_MODEL setting check karein."
              : "ZIWAN YATTRA AI abhi jawab nahi de pa raha. Kripya thodi der baad dobara koshish karein.";
          throw error;
        }

        const answer = data?.candidates?.[0]?.content?.parts
          ?.map(part => typeof part.text === "string" ? part.text : "")
          .join("\n")
          .trim();

        if (!answer) {
          const error = new Error("Gemini returned an empty response.");
          error.publicMessage = "Is baar AI ka jawab nahi mil paya. Dobara koshish karein.";
          throw error;
        }

        return { answer, provider: "gemini", model };
      } catch (error) {
        if (error?.name === "AbortError") {
          const timeoutError = new Error("Gemini API timed out.");
          timeoutError.publicMessage = "AI ko jawab dene mein zyada samay lag raha hai. Dobara koshish karein.";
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
