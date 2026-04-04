const { Redis } = require("@upstash/redis");

const redis = new Redis({
  url: process.env.KV_REST_API_URL,
  token: process.env.KV_REST_API_TOKEN,
});

const CIGARS_KEY = "cigars";

module.exports = async function handler(req, res) {
  if (req.method === "GET") {
    const cigars = (await redis.get(CIGARS_KEY)) || [];
    return res.json(cigars);
  }

  if (req.method === "POST") {
    const { name, brand, rating, review, summary, photo } = req.body || {};
    if (!name || !brand || !rating || !review) {
      return res.status(400).json({ error: "name, brand, rating, and review are required" });
    }
    const cigars = (await redis.get(CIGARS_KEY)) || [];
    const entry = {
      id: Date.now(),
      name,
      brand,
      rating: Number(rating),
      review,
      date: new Date().toISOString(),
    };
    if (summary) entry.summary = summary;
    if (photo) entry.photo = photo;
    cigars.unshift(entry);
    await redis.set(CIGARS_KEY, cigars);
    return res.json(entry);
  }

  return res.status(405).json({ error: "Method not allowed" });
};
