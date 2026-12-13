const textEl = document.getElementById("quote-text");
const authorEl = document.getElementById("quote-author");
const statusEl = document.getElementById("status");
const favList = document.getElementById("favorites");
let current = null;

function setStatus(msg, isError = false) {
  statusEl.textContent = msg;
  statusEl.classList.toggle("error", isError);
}

async function api(url, options) {
  let res;
  try { res = await fetch(url, options); }
  catch { throw new Error("Cannot reach the server. Please try again."); }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) { const err = new Error(body.error || `Request failed (${res.status})`); err.status = res.status; throw err; }
  return body;
}

function showQuote(q) {
  current = q;
  textEl.textContent = `“${q.text}”`;
  authorEl.textContent = `— ${q.author}`;
}

async function loadQuote(url) {
  setStatus("Fetching a quote...");
  try {
    const q = await api(url);
    showQuote(q);
    setStatus(q.source === "offline" ? "The quote service is unavailable, showing a saved quote." : "");
  } catch (err) { setStatus(err.message, true); }
}

// Copy to clipboard (with a fallback for browsers/pages where the modern API is blocked)
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    if (!ok) throw new Error("Copy failed");
  }
}

async function copyQuote(q, label) {
  try { await copyText(`“${q.text}” — ${q.author}`); setStatus("Copied to clipboard ✓"); }
  catch { setStatus("Could not copy. Please select the text and copy it manually.", true); }
}

function renderFavorites(list) {
  favList.innerHTML = "";
  if (!list.length) {
    const li = document.createElement("li");
    li.className = "empty";
    li.textContent = "No favorites yet. Save a quote with the ♥ button.";
    favList.appendChild(li);
    return;
  }
  for (const f of list) {
    const li = document.createElement("li");
    const body = document.createElement("div");
    const t = Object.assign(document.createElement("p"), { className: "fav-text", textContent: `“${f.text}”` });
    const a = Object.assign(document.createElement("p"), { className: "author", textContent: `— ${f.author}` });
    body.append(t, a);
    const btns = document.createElement("div");
    btns.className = "fav-actions";
    const copy = Object.assign(document.createElement("button"), { textContent: "Copy", className: "small secondary" });
    copy.addEventListener("click", () => copyQuote(f));
    const del = Object.assign(document.createElement("button"), { textContent: "Remove", className: "small danger" });
    del.addEventListener("click", () => removeFavorite(f.id));
    btns.append(copy, del);
    li.append(body, btns);
    favList.appendChild(li);
  }
}

async function loadFavorites() {
  try { renderFavorites(await api("/api/favorites")); }
  catch (err) { setStatus(err.message, true); }
}

async function saveFavorite() {
  if (!current) return;
  try {
    await api("/api/favorites", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: current.text, author: current.author }) });
    setStatus("Saved to favorites ✓");
    loadFavorites();
  } catch (err) { setStatus(err.status === 409 ? "Already in your favorites." : err.message, err.status !== 409); }
}

async function removeFavorite(id) {
  try { await api(`/api/favorites/${id}`, { method: "DELETE" }); loadFavorites(); }
  catch (err) { setStatus(err.message, true); }
}

document.getElementById("new-btn").addEventListener("click", () => loadQuote("/api/quotes/random"));
document.getElementById("today-btn").addEventListener("click", () => loadQuote("/api/quotes/today"));
document.getElementById("fav-btn").addEventListener("click", saveFavorite);
document.getElementById("copy-btn").addEventListener("click", () => current && copyQuote(current));

loadQuote("/api/quotes/random");
loadFavorites();
