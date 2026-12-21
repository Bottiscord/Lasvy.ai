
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

app.post("/api/chat", async (req, res) => {
  try {
    const { messages } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Please enter a message." });
    }

    const response = await client.responses.create({
      model: process.env.AI_MODEL || "gpt-6-luna",
      instructions:
        "You are LASVY AI, a helpful, accurate and friendly AI assistant. Answer clearly and explain things when needed.",
      input: messages.slice(-20)
    });

    res.json({ reply: response.output_text });
  } catch (error) {
    console.error("LASVY error:", error.message);
    res.status(500).json({
      error: "LASVY AI could not respond. Please try again."
    });
  }
});

app.listen(PORT, () => {
  console.log(`LASVY AI running on port ${PORT}`);
});
