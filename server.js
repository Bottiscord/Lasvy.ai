
import express from "express";
import { GoogleGenAI } from "@google/genai";
import rateLimit from "express-rate-limit";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "2mb" }));
app.use(express.static("public"));

app.use("/api/", rateLimit({
  windowMs: 60 * 1000,
  limit: 20
}));

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  : null;

app.get("/api/health", (req, res) => {
  res.json({ status: "LASVY AI is running" });
});

app.post("/api/chat", async (req, res) => {
  try {
    if (!ai) {
      return res.status(503).json({
        error: "Gemini API key is not configured."
      });
    }

    const { messages } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        error: "Please enter a message."
      });
    }

    const history = messages.slice(-20).map(message => ({
      role: message.role === "assistant" ||
            message.role === "model" ? "model" : "user",
      parts: [{
        text: String(message.content || "")
      }]
    })).filter(message => message.parts[0].text.trim());

    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: history,
      config: {
        systemInstruction:
          "You are LASVY AI, a helpful, accurate and friendly AI assistant. Explain things clearly and answer questions thoughtfully."
      }
    });

    res.json({
      reply: response.text || "I couldn't generate an answer."
    });

  } catch (error) {
    console.error("LASVY error:", error.message);

    res.status(500).json({
      error: "LASVY AI couldn't respond. Please try again."
    });
  }
});

app.listen(PORT, () => {
  console.log(`LASVY AI running on port ${PORT}`);
});
