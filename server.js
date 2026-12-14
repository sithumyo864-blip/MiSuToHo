import "dotenv/config";
import express from "express";
import cors from "cors";
import { MusicAPI } from "@musicapi/sdk";

const app = express();
app.use(cors());
app.use(express.json({ limit: "100kb" }));

app.get("/health", (_req, res) => res.json({ ok: true, app: "MiSuToHo" }));

app.post("/api/generate", async (req, res) => {
  try {
    const { title, lyrics, style, voice, language } = req.body ?? {};
    if (!process.env.MUSICAPI_KEY) {
      return res.status(503).json({ error: "Server တွင် MUSICAPI_KEY မထည့်ရသေးပါ။" });
    }
    if (typeof lyrics !== "string" || !lyrics.trim()) {
      return res.status(400).json({ error: "Lyrics ထည့်ပေးပါ။" });
    }
    if (lyrics.length > 5000) {
      return res.status(400).json({ error: "Lyrics သည် စာလုံး ၅,၀၀၀ ထက် မကျော်ရပါ။" });
    }

    const client = new MusicAPI({ apiKey: process.env.MUSICAPI_KEY });
    const prompt = [
      `Create a ${style || "Myanmar Pop"} song.`,
      `Vocal preference: ${voice || "Male"}.`,
      `Language: ${language || "မြန်မာ"}.`,
      "Respect the supplied lyrics and preserve their language and wording."
    ].join(" ");

    const result = await client.sonic.generateAndWait({
      custom_mode: true,
      mv: "sonic-v5",
      title: String(title || "MiSuToHo Song").slice(0, 80),
      prompt: lyrics.trim(),
      tags: prompt
    }, { pollIntervalMs: 5000, timeoutMs: 300000 });

    const songs = (result?.data || [])
      .filter(s => s?.audio_url)
      .map(s => ({ title: s.title || title || "MiSuToHo Song", audio_url: s.audio_url }));

    if (!songs.length) return res.status(502).json({ error: "AI provider က audio URL မပြန်ပေးပါ။" });
    return res.json({ songs });
  } catch (err) {
    console.error("Music generation failed:", err);
    const message = err?.message || "Unknown provider error";
    return res.status(502).json({ error: message });
  }
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`MiSuToHo backend listening on ${port}`));
