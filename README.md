# Quote Generator with History

Live app: https://b-quote-generator-with-history.onrender.com

## What it does
Fetches random quotes (and a quote of the day) from a public API, lets you save favorites to a database, shows your favorites history, and copies any quote to the clipboard.

## How it works
- The server calls the public APIs ([DummyJSON](https://dummyjson.com/docs/quotes) for random quotes, [ZenQuotes](https://zenquotes.io) as a backup and for the quote of the day). If both are down, it serves a built-in quote so the page never breaks.
- Favorites are stored in a SQLite table (`favorites`: id, text, author, created_at). The same quote can't be saved twice.
- The frontend updates without page reloads and shows messages when something fails.

## API
```
GET     /api/quotes/random    random quote   { text, author, source }
GET     /api/quotes/today     quote of the day
GET     /api/favorites        list saved quotes (newest first)
POST    /api/favorites        body: { "text": "...", "author": "..." }
DELETE  /api/favorites/:id    remove a saved quote
```

## Project structure
```
server/   Express app (index.js) and external API code (quotes.js)
public/   Frontend (index.html, style.css, app.js)
data/     quotes.db (created automatically on first run)
```

## Run it on your computer
```
npm install
npm start
```
Open http://localhost:3000

## Notes
On free hosting the disk can reset on redeploy, so saved favorites may be cleared.
