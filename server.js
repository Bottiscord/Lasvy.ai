
import express from "express";
import { GoogleGenAI } from "@google/genai";
import rateLimit from "express-rate-limit";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "2mb" }));
app.use(express.static("public"));

app.use("/api/", rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false
}));

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY
    })
  : null;

app.get("/api/health", (req, res) => {
  res.json({
    status: "LASVY AI is running",
    aiConnected: Boolean(ai)
  });
});

app.post("/api/chat", async (req, res) => {
  try {
    if (!ai) {
      return res.status(503).json({
        error: "Gemini API key is missing."
      });
    }

    const { messages } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        error: "Please enter a message."
      });
    }

    const history = messages
      .slice(-20)
      .filter(message =>
        ["user", "assistant", "model"].includes(message.role) &&
        typeof message.content === "string" &&
        message.content.trim()
      )
      .map(message => ({
        role: message.role === "assistant" ||
              message.role === "model" ? "model" : "user",
        parts: [{ text: message.content.slice(0, 12000) }]
      }));

    if (history.length === 0) {
      return res.status(400).json({
        error: "No valid messages found."
      });
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: history,
      config: {
        systemInstruction:
          "You are LASVY AI, a helpful, intelligent and friendly AI assistant. Answer questions accurately, explain difficult topics clearly, help with coding and learning, and admit when you do not know something."
      }
    });

    res.json({
      reply: response.text || "I couldn't generate an answer. Please try again."
    });

  } catch (error) {
    console.error("LASVY AI error:", error.message);

    res.status(500).json({
      error: "LASVY AI encountered an error. Please try again."
    });
  }
});

app.listen(PORT, () => {
  console.log(`LASVY AI running on port ${PORT}`);
});
