const express = require("express");
const Anthropic = require("@anthropic-ai/sdk").default;
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, "cigars.json");

app.use(express.json());
app.use(express.static("public"));

// Load cigars from file
function loadCigars() {
  if (fs.existsSync(DATA_FILE)) {
    return JSON.parse(fs.readFileSync(DATA_FILE, "utf-8"));
  }
  return [];
}

// Save cigars to file
function saveCigars(cigars) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(cigars, null, 2));
}

// Generate a cheeky headline using Claude
async function generateHeadline(cigarName, brand, rating, review) {
  const client = new Anthropic();

  const starText = `${rating}/5 stars`;
  const message = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 100,
    messages: [
      {
        role: "user",
        content: `You are a witty cigar reviewer. Based on this cigar review, generate ONE short, fun, cheeky headline (max 10 words). No quotes, no explanation, just the headline.

Cigar: ${cigarName} by ${brand}
Rating: ${starText}
Review: ${review}`,
      },
    ],
  });

  return message.content[0].text.trim();
}

// GET all cigars
app.get("/api/cigars", (req, res) => {
  const cigars = loadCigars();
  res.json(cigars);
});

// POST a new cigar review
app.post("/api/cigars", async (req, res) => {
  const { name, brand, rating, review } = req.body;

  if (!name || !brand || !rating || !review) {
    return res.status(400).json({ error: "All fields are required" });
  }

  try {
    const headline = await generateHeadline(name, brand, rating, review);
    const cigars = loadCigars();
    const newCigar = {
      id: Date.now(),
      name,
      brand,
      rating: Number(rating),
      review,
      headline,
      date: new Date().toISOString(),
    };
    cigars.unshift(newCigar);
    saveCigars(cigars);
    res.json(newCigar);
  } catch (err) {
    console.error("Error generating headline:", err.message);
    res.status(500).json({ error: "Failed to generate headline. Check your ANTHROPIC_API_KEY." });
  }
});

// DELETE a cigar review
app.delete("/api/cigars/:id", (req, res) => {
  let cigars = loadCigars();
  cigars = cigars.filter((c) => c.id !== Number(req.params.id));
  saveCigars(cigars);
  res.json({ success: true });
});

app.listen(PORT, () => {
  console.log(`🔥 Cigar Rating App running at http://localhost:${PORT}`);
});
