
export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { message, language = "bn-IN" } = req.body || {};

    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "Message is required" });
    }

    const accountId = process.env.CF_ACCOUNT_ID;
    const apiToken = process.env.CF_API_TOKEN;

    if (!accountId || !apiToken) {
      return res.status(500).json({
        error: "Cloudflare credentials are missing in Vercel"
      });
    }

    const languageName = {
      "bn-IN": "Bengali",
      "hi-IN": "Hindi",
      "en-US": "English"
    }[language] || "Bengali";

    const prompt = `You are DEEP AI, a helpful personal AI assistant.
Always reply in ${languageName}.
Be friendly, clear and accurate.

User: ${message.slice(0, 10000)}
DEEP AI:`;

    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/meta/llama-3.1-8b-instruct`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          prompt,
          max_tokens: 1024
        })
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      return res.status(response.status || 502).json({
        error: data.errors?.[0]?.message || "Cloudflare AI service error"
      });
    }

    return res.status(200).json({
      answer: data.result?.response || "No answer received"
    });

  } catch (error) {
    return res.status(500).json({
      error: error.message || "AI server error"
    });
  }
}
