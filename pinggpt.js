import fetch from "node-fetch";
import 'dotenv/config';

async function pingChatGPT(apiKey) {
  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-4o-mini", // or "gpt-4o-mini" if you have access
        messages: [{ role: "user", content: "ping" }]
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("API Error:", response.status, errorText);
      return null;
    }

    const data = await response.json();
    const answer = data.choices?.[0]?.message?.content || "No response";
    console.log("Ping response:", answer);
    return answer;
  } catch (err) {
    console.error("Ping error:", err);
    return null;
  }
}


pingChatGPT(process.env.OPENAI_API_KEY);