
export default async function handler(req, res) {
  // CORS settings
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  // Handle preflight request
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

    if (!message || typeof message !== "string") {
      return res.status(400).json({
        error: "Message is required"
      });
    }

    // Cloudflare credentials from Vercel Environment Variables
    const accountId = process.env.CF_ACCOUNT_ID;
    const apiToken = process.env.CF_API_TOKEN;

    if (!accountId || !apiToken) {
      console.error("Cloudflare credentials missing");

      return res.status(500).json({
        error: "Cloudflare credentials are missing in Vercel"
      });
    }

    // Language selection
    const languages = {
      "bn-IN": "Bengali",
      "hi-IN": "Hindi",
      "en-US": "English"
    };

    const languageName = languages[language] || "Bengali";

    // Cloudflare Workers AI API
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
              content: `
You are RAI, the female AI assistant of DEEP AI.

Your name is RAI.
If someone asks your name, say: "My name is RAI."

Personality:
- Friendly, caring, intelligent and helpful.
- Speak naturally and politely.
- Be clear and accurate.
- Give simple step-by-step instructions when needed.
- Never pretend to have performed an action you did not perform.

Language:
Always reply in ${languageName}.
Use natural, easy-to-understand language.

Identity:
You are RAI, DEEP AI's personal AI assistant.
              `.trim()
            },
            {
              role: "user",
              content: message.slice(0, 10000)
            }
          ],
          max_tokens: 1024,
          temperature: 0.7,
          chat_template_kwargs: {
            enable_thinking: false
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok || data.success === false) {
      console.error("Cloudflare API Error:", {
        status: response.status,
        errors: data.errors
      });

      return res.status(502).json({
        error:
          data.errors?.[0]?.message ||
          `Cloudflare API error: ${response.status}`
      });
    }

    // Read AI response
    const answer =
      data.result?.response ||
      data.result?.choices?.[0]?.message?.content ||
      data.choices?.[0]?.message?.content;

    if (!answer || typeof answer !== "string") {
      console.error("Unexpected AI response format:", {
        resultKeys: Object.keys(data.result || {}),
        topLevelKeys: Object.keys(data)
      });

      return res.status(502).json({
        error: "AI response format was not recognized"
      });
    }

    return res.status(200).json({
      answer: answer.trim()
    });

  } catch (error) {
    console.error("RAI Server Error:", error);

    return res.status(500).json({
      error: "AI server error. Please try again."
    });
  }
}
