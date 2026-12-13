// Fetches quotes from public APIs. The browser talks to OUR server, and our server
// talks to the third-party API (no CORS problems, and the page still works if the API is down).
const RANDOM_URL = process.env.QUOTE_API_URL || "https://dummyjson.com/quotes/random";
const BACKUP_URL = process.env.QUOTE_BACKUP_URL || "https://zenquotes.io/api/random";
const TODAY_URL = process.env.QUOTE_TODAY_URL || "https://zenquotes.io/api/today";

const FALLBACK = [
  { text: "The only way to do great work is to love what you do.", author: "Steve Jobs" },
  { text: "It always seems impossible until it's done.", author: "Nelson Mandela" },
  { text: "Well done is better than well said.", author: "Benjamin Franklin" },
  { text: "The best way to predict the future is to invent it.", author: "Alan Kay" },
  { text: "Simplicity is the ultimate sophistication.", author: "Leonardo da Vinci" },
  { text: "What we think, we become.", author: "Buddha" },
  { text: "Act as if what you do makes a difference. It does.", author: "William James" },
];

async function getJson(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

const clean = (s, max) => String(s || "").trim().slice(0, max);

async function randomQuote() {
  try {
    const d = await getJson(RANDOM_URL); // { id, quote, author }
    if (d && d.quote) return { text: clean(d.quote, 1000), author: clean(d.author, 100) || "Unknown", source: "dummyjson.com" };
  } catch (err) { console.warn("Primary quote API failed:", err.message); }
  try {
    const d = await getJson(BACKUP_URL); // [ { q, a } ]
    if (Array.isArray(d) && d[0] && d[0].q) return { text: clean(d[0].q, 1000), author: clean(d[0].a, 100) || "Unknown", source: "zenquotes.io" };
  } catch (err) { console.warn("Backup quote API failed:", err.message); }
  const f = FALLBACK[Math.floor(Math.random() * FALLBACK.length)];
  return { ...f, source: "offline" };
}

async function quoteOfTheDay() {
  try {
    const d = await getJson(TODAY_URL); // [ { q, a } ]
    if (Array.isArray(d) && d[0] && d[0].q) return { text: clean(d[0].q, 1000), author: clean(d[0].a, 100) || "Unknown", source: "zenquotes.io" };
  } catch (err) { console.warn("Daily quote API failed:", err.message); }
  const day = Math.floor(Date.now() / 86400000); // same quote all day, changes at midnight UTC
  return { ...FALLBACK[day % FALLBACK.length], source: "offline" };
}

module.exports = { randomQuote, quoteOfTheDay };
