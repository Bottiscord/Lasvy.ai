
import express from "express";
import OpenAI from "openai";
import rateLimit from "express-rate-limit";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "2mb" }));
app.use(express.static("public"));

const limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20
});

app.use("/api/", limiter);

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

app.get("/api/health", (req, res) => {
  res.json({ status: "LASVY AI is running" });
});

app.post("/api/unlock", (req, res) => {
  const { code } = req.body;

  if (code !== process.env.ATTACHMENT_CODE) {
    return res.status(401).json({ error: "Incorrect access code." });
  }

  res.json({ unlocked: true });
});

app.post("/api/chat", async (req, res) => {
  try {
    const { messages } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Please send a message." });
    }

    const safeMessages = messages.slice(-20).map((message) => ({
      role: message.role === "assistant" ? "assistant" : "user",
      content: String(message.content || "").slice(0, 12000)
    }));

    const response = await client.responses.create({
      model: process.env.AI_MODEL || "gpt-6-luna",
      instructions:
        "You are LASVY AI, a helpful, accurate and friendly AI assistant. Explain clearly and help with learning, research and coding.",
      input: safeMessages,
      tools: [{ type: "web_search" }]
    });

    res.json({ reply: response.output_text });
  } catch (error) {
    console.error("Chat error:", error.message);
    res.status(500).json({
      error: "LASVY AI could not respond. Check the API configuration."
    });
  }
});

app.post("/api/image", async (req, res) => {
  try {
    const { prompt } = req.body;

    if (!prompt || typeof prompt !== "string") {
      return res.status(400).json({ error: "Enter an image description." });
    }

    const result = await client.images.generate({
      model: "gpt-image-1",
      prompt: prompt.slice(0, 2000),
      size: "1024x1024"
    });

    res.json({ image: result.data[0].b64_json });
  } catch (error) {
    console.error("Image error:", error.message);
    res.status(500).json({
      error: "Image generation failed. Check your API access."
    });
  }
});

app.listen(PORT, () => {
  console.log(`LASVY AI running on port ${PORT}`);
});
