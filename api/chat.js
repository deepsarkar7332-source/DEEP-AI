
export default async function handler(req, res) {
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
    const { message, language } = req.body || {};

    if (!message || typeof message !== "string") {
      return res.status(400).json({
        error: "Please enter a message"
      });
    }

    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "AI API key is not configured"
      });
    }

    const lang = {
      "bn-IN": "Bengali",
      "hi-IN": "Hindi",
      "en-US": "English"
    }[language] || "Bengali";

    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          messages: [
            {
              role: "system",
              content: `You are DEEP AI, a helpful personal AI assistant. Always answer in ${lang}. Be friendly and accurate.`
            },
            {
              role: "user",
              content: message.slice(0, 10000)
            }
          ],
          temperature: 0.7,
          max_tokens: 1500
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(502).json({
        error: "AI service error",
        details: data.error?.message || "Request failed"
      });
    }

    return res.status(200).json({
      answer: data.choices?.[0]?.message?.content || "No answer received"
    });

  } catch (error) {
    return res.status(500).json({
      error: "Server error"
    });
  }
}
