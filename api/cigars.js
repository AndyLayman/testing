const { MongoClient } = require("mongodb");

let cachedClient = null;

async function getDb() {
  if (cachedClient) return cachedClient.db("stogiescores");
  const client = new MongoClient(process.env.MONGODB_URI);
  await client.connect();
  cachedClient = client;
  return client.db("stogiescores");
}

module.exports = async function handler(req, res) {
  try {
    const db = await getDb();
    const collection = db.collection("cigars");

    if (req.method === "GET") {
      const cigars = await collection.find().sort({ date: -1 }).toArray();
      return res.json(cigars);
    }

    if (req.method === "POST") {
      const { name, brand, rating, review, summary, photo } = req.body || {};
      if (!name || !brand || !rating || !review) {
        return res.status(400).json({ error: "name, brand, rating, and review are required" });
      }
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
      await collection.insertOne(entry);
      return res.json(entry);
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    console.error("Database error:", err.message);
    return res.status(500).json({ error: "Database error: " + err.message });
  }
};
