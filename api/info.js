const AnthropicModule = require("@anthropic-ai/sdk");
const Anthropic = AnthropicModule.default || AnthropicModule;

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { name } = req.body || {};
  if (!name || !name.trim()) {
    return res.status(400).json({ error: "Cigar name is required" });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({ error: "ANTHROPIC_API_KEY not configured" });
  }

  try {
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const message = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 150,
      messages: [
        {
          role: "user",
          content: `You are a cigar expert. Give a 1-2 sentence summary of the cigar "${name.trim()}". Include origin, flavor profile, and body if known. If you don't recognize it, say "No info available for this cigar." Keep it short and factual. No intro, just the summary.`,
        },
      ],
    });

    const summary = message.content[0].text.trim();
    res.json({ summary });
  } catch (err) {
    console.error("Error fetching cigar info:", err.message);
    res.status(500).json({ error: "Failed to fetch cigar info: " + err.message });
  }
};
