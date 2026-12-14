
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

    if (!prompt && !style) {
      return res.status(400).json({
        error: "Prompt or style is required"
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

    const data = await response.json();

    if (!response.ok || data.code !== 200) {
      return res.status(400).json(data);
    }

    res.json({
      success: true,
      taskId: data.data.taskId
    });

  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
});

// Check Music Generation Status
app.get("/api/music/status/:taskId", async (req, res) => {
  try {
    const apiKey = process.env.KIE_API_KEY;

    const response = await fetch(
      `https://api.kie.ai/api/v1/jobs/recordInfo?taskId=${encodeURIComponent(req.params.taskId)}`,
      {
        headers: {
          "Authorization": `Bearer ${apiKey}`
        }
      }
    );

    const data = await response.json();
    res.status(response.ok ? 200 : response.status).json(data);

  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`MiSuToHo running on port ${PORT}`);
});
