const Anthropic = require("@anthropic-ai/sdk").default;

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { name, brand, rating, review } = req.body;

  if (!name || !brand || !rating || !review) {
    return res.status(400).json({ error: "All fields are required" });
  }

  try {
    const client = new Anthropic();

    const message = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 100,
      messages: [
        {
          role: "user",
          content: `You are a witty cigar reviewer. Based on this cigar review, generate ONE short, fun, cheeky headline (max 10 words). No quotes, no explanation, just the headline.

Cigar: ${name} by ${brand}
Rating: ${rating}/5 stars
Review: ${review}`,
        },
      ],
    });

    const headline = message.content[0].text.trim();
    res.json({ headline });
  } catch (err) {
    console.error("Error generating headline:", err.message);
    res.status(500).json({ error: "Failed to generate headline" });
  }
};
