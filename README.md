# 🔗 Shrinkly — URL Shortener with Analytics

A small, self-hosted URL shortener with a clean web UI and built-in click
analytics. Create short links (with optional custom aliases) and see where your
clicks come from — browsers, operating systems, devices, referrers, and clicks
over time.

Built with **Node.js + Express** and **SQLite** (Node's built-in `node:sqlite`).
No external services, no native build step, no framework on the frontend — just
plain HTML/CSS/JS.

![Shrinkly home page](docs/screenshot.png)

---

## ✨ Features

- **Shorten any URL** with a random 6-character code, or pick your own alias.
- **Per-link analytics dashboard:**
  - Total clicks and active days
  - Clicks-over-time bar chart
  - Breakdown by browser, OS, device, and referrer
  - A live log of recent clicks
- **Click tracking** that records referrer + a privacy-light user-agent summary
  (no raw IPs are stored).
- **Single-file database** — everything lives in one SQLite file you can back up.
- **Zero frontend dependencies** and a dark, responsive UI.

---

## 🖼️ Screens

The home page lets you create short links and shows all of them with live click
counts. Each link's **Analytics** view has a per-link dashboard with totals,
a clicks-over-time chart, breakdowns by browser / OS / device / referrer, and a
recent-clicks log.

![Shrinkly home page](docs/screenshot.png)

---

## 🚀 Getting started

### Prerequisites
- [Node.js](https://nodejs.org/) **18 or newer**

### Install & run

```bash
# 1. Clone your repo
git clone https://github.com/<your-username>/shrinkly.git
cd shrinkly

# 2. Install dependencies
npm install

# 3. Start the server
npm start
```

Then open **http://localhost:3000** in your browser.

For development with auto-reload on file changes:

```bash
npm run dev
```

---

## ⚙️ Configuration

Configuration is done via environment variables (see `.env.example`):

| Variable  | Default     | Description                                  |
| --------- | ----------- | -------------------------------------------- |
| `PORT`    | `3000`      | Port the HTTP server listens on.             |
| `DB_PATH` | `./data.db` | Location of the SQLite database file.        |

You can set them inline, e.g.:

```bash
PORT=8080 npm start
```

> The app doesn't auto-load `.env` files (to stay dependency-free). Set the
> variables in your shell, or add `dotenv` if you prefer a `.env` workflow.

---

## 🔌 API reference

All responses are JSON.

### `POST /api/shorten`
Create a short link.

```jsonc
// Request body
{
  "url": "https://example.com/some/long/path",
  "customCode": "my-alias"   // optional, 3–32 chars: A–Z a–z 0–9 _ -
}
```

```jsonc
// 201 Created
{
  "code": "my-alias",
  "shortUrl": "http://localhost:3000/my-alias",
  "target": "https://example.com/some/long/path"
}
```

### `GET /api/links`
List every link with its total click count.

### `GET /api/stats/:code`
Full analytics for one link: totals, timeline, breakdowns, and recent clicks.

### `GET /:code`
Public redirect. Logs the click, then `302`-redirects to the target URL.

### `GET /health`
Health check — returns `{ "ok": true }`.

---

## 🗂️ Project structure

```
shrinkly/
├── server.js          # Express app: API + redirect logic
├── db.js              # SQLite connection + schema
├── useragent.js       # Tiny dependency-free user-agent parser
├── public/            # Static frontend
│   ├── index.html     # Home / create + list links
│   ├── stats.html     # Analytics dashboard
│   ├── app.js
│   ├── stats.js
│   └── style.css
├── package.json
├── .env.example
├── .gitignore
└── LICENSE
```

---

## 🧩 How it works

- Each new link gets a unique `code` (random base62 or your custom alias),
  stored in the `links` table.
- Visiting `/:code` records a row in the `clicks` table — timestamp, referrer
  hostname, and a parsed browser/OS/device — then redirects.
- The analytics endpoint aggregates those rows with plain SQL `GROUP BY`
  queries, which the dashboard renders as simple CSS bar charts.

Only `http`/`https` targets are accepted, and custom aliases are validated and
checked against reserved route names to avoid collisions.

---

## 🛡️ Notes & limitations

- This is a lightweight project meant for personal/self-hosted use. It has no
  authentication — anyone who can reach the server can create links. Put it
  behind auth or a private network if that matters to you.
- Click data is intentionally coarse (no raw IPs, no precise geolocation).
- For production, consider running behind a reverse proxy (nginx/Caddy) with
  HTTPS, and set `app.set('trust proxy', ...)` if you add IP-based features.

---

## 📦 Deploying

Because it's a single Node process with a SQLite file, it runs anywhere Node
runs — a VPS, Render, Railway, Fly.io, etc. Just make sure the `DB_PATH`
points at persistent storage so your links survive restarts.

---

## 📄 License

[MIT](LICENSE) — do whatever you like.
