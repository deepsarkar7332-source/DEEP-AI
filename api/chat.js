
export default async function handler(req, res) {
  // CORS settings
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  try {
    const { message, language = "bn-IN" } = req.body || {};

    // Validate message
    if (!message || typeof message !== "string") {
      return res.status(400).json({
        error: "Message is required"
      });
    }

    // Cloudflare credentials
    const accountId = process.env.CF_ACCOUNT_ID;
    const apiToken = process.env.CF_API_TOKEN;

    if (!accountId || !apiToken) {
      return res.status(500).json({
        error: "Cloudflare credentials are missing in Vercel"
      });
    }

    // Language selection
    const languageName = {
      "bn-IN": "Bengali",
      "hi-IN": "Hindi",
      "en-US": "English"
    }[language] || "Bengali";

    // Cloudflare AI API
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/zai-org/glm-4.7-flash`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          messages: [
            {
              role: "system",
              content: `You are DEEP AI, a helpful personal AI assistant.
Always reply in ${languageName}.
Be friendly, clear and accurate.
Support the user in a simple and helpful way.`
            },
            {
              role: "user",
              content: message.slice(0, 10000)
            }
          ],
          max_tokens: 1024,
          temperature: 0.7
        })
      }
    );

    const data = await response.json();

    // Handle API errors
    if (!response.ok || !data.success) {
      console.error("Cloudflare API Error:", data);

      return res.status(response.status || 502).json({
        error:
          data.errors?.[0]?.message ||
          "Cloudflare AI service error"
      });
    }

    // Get AI answer
    const answer = data.result?.response;

    if (!answer) {
      return res.status(502).json({
        error: "AI did not return an answer"
      });
    }

    return res.status(200).json({
      answer: answer
    });

  } catch (error) {
    console.error("DEEP AI Server Error:", error);

    return res.status(500).json({
      error: "AI server error. Please try again."
    });
  }
}
