
const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    app: "MiSuToHo",
    status: "Backend is running"
  });
});

// Generate AI Music
app.post("/api/music/generate", async (req, res) => {
  try {
    const apiKey = process.env.KIE_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "KIE_API_KEY is missing"
      });
    }

    const {
      prompt,
      instrumental = false,
      title = "MiSuToHo Song",
      style = "Pop",
      model = "V6"
    } = req.body;

    if (!prompt && !instrumental) {
      return res.status(400).json({
        error: "Music prompt is required"
      });
    }

    const response = await fetch(
      "https://api.kie.ai/api/v1/jobs/createTask",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "ai-music-api/generate",
          input: {
            custom_mode: true,
            instrumental,
            model,
            title,
            style,
            prompt: prompt || ""
          }
        })
      }
    );

    const text = await response.text();
    let data;

    try {
      data = JSON.parse(text);
    } catch {
      return res.status(502).json({
        error: "Kie AI returned an invalid response",
        details: text.slice(0, 500)
      });
    }

    if (!response.ok || data.code !== 200) {
      return res.status(400).json(data);
    }

    return res.json({
      success: true,
      taskId: data.data.taskId
    });

  } catch (error) {
    return res.status(500).json({
      error: error.message
    });
  }
});

// Check Music Generation Status
app.get("/api/music/status/:taskId", async (req, res) => {
  try {
    const apiKey = process.env.KIE_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "KIE_API_KEY is missing"
      });
    }

    const response = await fetch(
      `https://api.kie.ai/api/v1/jobs/recordInfo?taskId=${encodeURIComponent(req.params.taskId)}`,
      {
        headers: {
          "Authorization": `Bearer ${apiKey}`
        }
      }
    );

    const text = await response.text();

    try {
      const data = JSON.parse(text);
      return res.status(response.ok ? 200 : response.status).json(data);
    } catch {
      return res.status(502).json({
        error: "Kie AI returned an invalid response",
        details: text.slice(0, 500)
      });
    }

  } catch (error) {
    return res.status(500).json({
      error: error.message
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`MiSuToHo running on port ${PORT}`);
});
