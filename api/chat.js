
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
    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "GROQ_API_KEY is missing in Vercel"
      });
    }

    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    const languageName = {
      "bn-IN": "Bengali",
      "hi-IN": "Hindi",
      "en-US": "English"
    }[language] || "Bengali";

    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "openai/gpt-oss-120b",
          messages: [
            {
              role: "system",
              content: `You are DEEP AI, a helpful personal assistant. Reply in ${languageName}.`
            },
            { role: "user", content: message }
          ],
          temperature: 0.7,
          max_tokens: 1024
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || "AI service error"
      });
    }

    return res.status(200).json({
      answer: data.choices?.[0]?.message?.content || "No answer received"
    });

  } catch (error) {
    return res.status(500).json({
      error: error.message || "AI server error"
    });
  }
}
