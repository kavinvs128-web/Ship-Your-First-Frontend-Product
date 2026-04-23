import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Health check (required for deployment)
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

// AI PR Generator
app.post("/generate-pr", async (req, res) => {
  const { diff } = req.body;

  // ✅ Input validation
  if (!diff || diff.trim() === "") {
    return res.status(400).json({ error: "Diff is required" });
  }

  try {
    console.log("📩 Received diff request");

    const aiResponse = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "openai/gpt-4o-mini",
        messages: [
          {
            role: "system",
            content:
              "You are a senior developer. Convert git diffs into clear, structured PR descriptions with title, summary, and bullet points."
          },
          {
            role: "user",
            content: `Generate a clean PR description for this diff:\n${diff}`
          }
        ]
      })
    });

    // ✅ Check if API failed
    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error("❌ OpenRouter API error:", errorText);
      return res.status(500).json({ error: "AI service failed" });
    }

    const data = await aiResponse.json();

    // ✅ Safe extraction
    const output = data?.choices?.[0]?.message?.content;

    if (!output) {
      console.error("❌ Invalid AI response:", data);
      return res.status(500).json({ error: "Invalid AI response" });
    }

    console.log("✅ AI response generated");

    res.json({ result: output });

  } catch (err) {
    console.error("❌ Server error:", err.message);
    res.status(500).json({ error: "Something went wrong on server" });
  }
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});