<p align="center">
  <a href="showcase/video/aura-store-film.mp4"><img src="showcase/mockups/desktop/readme-hero.webp" alt="Aura Store: the storefront on a desktop browser and a phone" width="100%"></a>
</p>

<h1 align="center">Aura Store</h1>

<p align="center">
  <b>A streetwear store and the Command Center that runs it, designed and engineered end to end.</b><br>
  <sub>Cinematic storefront · email-verified accounts · server-priced checkout · live analytics · an AI assistant on both sides</sub>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React_18-0b1a20?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 18" height="28">
  <img src="https://img.shields.io/badge/Vite_5-0b1a20?style=for-the-badge&logo=vite&logoColor=BD34FE" alt="Vite 5" height="28">
  <img src="https://img.shields.io/badge/Motion-0b1a20?style=for-the-badge&logo=framer&logoColor=white" alt="Motion" height="28">
  <img src="https://img.shields.io/badge/TanStack_Query-0b1a20?style=for-the-badge&logo=reactquery&logoColor=FF4154" alt="TanStack Query" height="28">
  <img src="https://img.shields.io/badge/PHP_8-0b1a20?style=for-the-badge&logo=php&logoColor=8892BF" alt="PHP 8" height="28">
  <img src="https://img.shields.io/badge/MariaDB-0b1a20?style=for-the-badge&logo=mariadb&logoColor=C0765A" alt="MariaDB" height="28">
  <img src="https://img.shields.io/badge/FastAPI_%2B_Groq-0b1a20?style=for-the-badge&logo=fastapi&logoColor=009688" alt="FastAPI + Groq" height="28">
</p>

<p align="center">
  <a href="#the-film"><b>Watch the film</b></a> &nbsp;·&nbsp;
  <a href="#the-experience">Experience</a> &nbsp;·&nbsp;
  <a href="#engineering">Engineering</a> &nbsp;·&nbsp;
  <a href="#technology">Stack</a> &nbsp;·&nbsp;
  <a href="#design-system">Design</a> &nbsp;·&nbsp;
  <a href="#architecture">Architecture</a> &nbsp;·&nbsp;
  <a href="#run-it-locally">Run it</a>
</p>

<br>

<sub>01 · INTRO</sub>

## What Aura Store is

Aura Store is a men's streetwear shop with two sides that share one catalog, one database and one design language.

- **The storefront** is where a customer discovers a twelve-piece collection, creates an account with a code sent by email, checks out and follows the order to their door.
- **The Command Center** at `/admin` is where the store's manager reads revenue and conversion, works through orders, restocks low inventory, runs promotions and edits products.

An assistant called *Aura Store* lives on both sides. It answers shoppers about sizes, stock, shipping and their own orders, and answers the manager about sales and stock, always from live store data.

Under the interface sits a React single-page app on a PHP JSON API and MariaDB, built to run on a plain XAMPP install.

| | |
|---|---|
| **Two surfaces, one app** | Storefront and Command Center in one React build, code-split so shoppers never download the admin |
| **A real backend** | 8 PHP JSON endpoints, 15 MariaDB tables, schema migrations that run themselves |
| **A full commerce loop** | Browse, search, bag, checkout, order timeline, inbox, reviews, then the manager's side of every one of those steps |
| **An assistant with context** | A FastAPI + Groq service that only the PHP API can reach, given the live store facts with every question |

<br>

<sub>02 · SHOWCASE</sub>

## The film

<p align="center">
  <a href="showcase/video/aura-store-film.mp4"><img src="showcase/video/aura-store-film-preview.webp" alt="A silent preview cut from the Aura Store film: the hero, the storefront, search, the bag, the Command Center and analytics" width="100%"></a>
</p>

<p align="center">
  <a href="showcase/video/aura-store-film.mp4"><b>Watch the full film</b></a> &nbsp;·&nbsp; 48 seconds &nbsp;·&nbsp; 1920 × 1080 &nbsp;·&nbsp; with sound
</p>

The loop above is cut from the film. The film itself is rendered in code from real captures of the running app: no screen in it is mocked up, the score and sound effects are synthesized, and every cut lands on the beat. Command Center figures are demo data, and the film says so on screen. [How it was made](showcase/video/README.md).

<br>

<sub>03 · EXPERIENCE</sub>

## The experience

### For shoppers

<table>
<tr>
<td width="50%" valign="top">
<img src="showcase/mockups/browser/browser-home-hero.webp" alt="The storefront home page">
<br><b>A home page that moves with you</b><br>
<sub>As you scroll, the red word sinks, the clouds rise and the season's garments drift across a night sky above the angel.</sub>
</td>
<td width="50%" valign="top">
<img src="showcase/mockups/browser/browser-shop.webp" alt="The shop with filters">
<br><b>Find it fast</b><br>
<sub>Filters by category, collection, size, colour and price, several sort orders, and instant search that ranks names first and forgives a typo.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<img src="showcase/mockups/browser/browser-product.webp" alt="A product page">
<br><b>Product pages with live stock</b><br>
<sub>Photographs, sizes with stock on hand, a size guide, and reviews that open only once the piece has been delivered to the reviewer.</sub>
</td>
<td width="50%" valign="top">
<img src="showcase/mockups/browser/browser-bag.webp" alt="The bag drawer">
<br><b>A bag that remembers</b><br>
<sub>The bag drawer keeps your pieces between visits, caps each line at the stock available and lets you undo a removal.</sub>
</td>
</tr>
</table>

- **Accounts that are real.** Sign-up and password reset send a six-digit code by email. The account area holds an order timeline, an inbox (order updates, and back-in-stock alerts for saved pieces), the wishlist and settings.
- **Checkout priced on the server.** The bag is re-priced by the API with promotions and shipping, and the order is placed in one database transaction. Payment is on delivery.
- **The wishlist works signed out** and merges into the account on sign-in.

### For the manager

<table>
<tr>
<td width="50%" valign="top">
<img src="showcase/mockups/laptop/laptop-command-center.webp" alt="The Command Center overview">
<br><b>Overview</b><br>
<sub>Revenue, orders, average order, conversion and new customers against the previous period, the revenue curve, and what needs attention.</sub>
</td>
<td width="50%" valign="top">
<img src="showcase/mockups/browser/browser-admin-analytics.webp" alt="Analytics">
<br><b>Analytics</b><br>
<sub>From the last 7 days to all time, by day, week or month, against the period before: revenue and orders, a visit-to-checkout funnel, revenue by category and collection, geography and sizes sold.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<img src="showcase/mockups/browser/browser-admin-inventory.webp" alt="Inventory alerts">
<br><b>Inventory</b><br>
<sub>Stock alerts with days of cover at the current rate of sales, restocks with a suggested reorder quantity, and a log of every stock movement.</sub>
</td>
<td width="50%" valign="top">
<img src="showcase/mockups/browser/browser-admin-analyst.webp" alt="The analyst assistant">
<br><b>An analyst on call</b><br>
<sub>The same assistant, given the trading figures: ask what sold, what is running low, how this month compares.</sub>
</td>
</tr>
</table>

Also in the Command Center: orders with a status timeline, customers and their history, promotions (percentage or fixed codes), collections, a product editor with image upload, and settings, including loading and removing the demo data. *All figures in the Command Center screenshots are demo data.*

### On every screen

<p align="center"><img src="showcase/mockups/multi-device/multi-device.webp" alt="The store on a laptop, a tablet and a phone" width="100%"></p>
<p align="center"><img src="showcase/mockups/mobile/mobile-trio.webp" alt="The store on phones: a product, the home page and the assistant" width="100%"></p>

<details>
<summary><b>More screens</b></summary>
<br>

| | | |
|---|---|---|
| <img src="showcase/screenshots/desktop/05-collections.webp" alt="Collections"> | <img src="showcase/screenshots/desktop/09-assistant.webp" alt="The store assistant"> | <img src="showcase/screenshots/desktop/14-checkout.webp" alt="Checkout"> |
| Collections | The store assistant | Checkout |
| <img src="showcase/screenshots/desktop/11-signup-code.webp" alt="Email code step"> | <img src="showcase/screenshots/desktop/13-account-orders.webp" alt="A customer's orders"> | <img src="showcase/screenshots/desktop/25-admin-order.webp" alt="An order in the Command Center"> |
| Sign-up with an email code | A customer's orders | An order and its timeline |
| <img src="showcase/screenshots/desktop/23-admin-product-editor.webp" alt="Product editor"> | <img src="showcase/screenshots/desktop/27-admin-customers.webp" alt="Customers"> | <img src="showcase/screenshots/desktop/28-admin-promotions.webp" alt="Promotions"> |
| The product editor | Customers (demo data) | Promotions (demo data) |

</details>

<br>

<sub>04 · ENGINEERING</sub>

## Engineering

<p align="center"><img src="showcase/diagrams/architecture.webp" alt="Architecture: React SPA, PHP JSON API, MariaDB, PHPMailer, FastAPI assistant" width="100%"></p>

### Architecture

- **One app shell for every route.** Vite builds the React app into `dist/`. Apache (`.htaccess`) or PHP's built-in server (`tools/dev-router.php`) sends every path that isn't a real file to `index.php`, which serves the build. It works out its own base path, so the store runs from any folder.
- **A right first paint.** `index.php` injects the base path and the signed-in user into the page, so the header is correct before the first API call returns.
- **A small, plain API.** One PHP file per resource (`session`, `auth`, `catalog`, `checkout`, `account`, `track`, `admin`, `assistant`), all built on `api/lib/bootstrap.php`: environment, PDO, session, CSRF, JSON responses and auth guards.

### State

- **Server state** lives in TanStack Query: cached, deduplicated, never retried on a 4xx.
- **Client state** lives in four small React contexts: session, UI, the bag (a reducer persisted to `localStorage`) and the wishlist.
- **Storage that can fail.** Every `localStorage` access is guarded, so private mode or blocked site data falls back to in-memory state instead of crashing.

### One contract between browser and API

`web/src/lib/api.js` sends GETs without a body and POSTs as JSON with an `X-CSRF-Token` header. Every reply is `{ ok: true, … }` or `{ ok: false, error, code, field }`, so forms can point at the exact field the server rejected, and the CSRF token refreshes from any reply that carries one.

### Orders and stock, in one transaction

```mermaid
sequenceDiagram
    participant B as Browser
    participant C as api/checkout.php
    participant DB as MariaDB
    B->>C: place { items, promo, shipping } + CSRF header
    C->>DB: BEGIN
    C->>DB: SELECT products … FOR UPDATE
    Note over C: re-price every line, apply the promotion<br/>and shipping, check stock
    C->>DB: INSERT order + order_items
    C->>DB: stock − qty, logged in inventory_log
    C->>DB: order event + inbox notification
    C->>DB: COMMIT
    C-->>B: { ok: true, order }
```

The price shown in the bag is never trusted. When the manager changes an order's status, that runs in its own locked transaction too: cancelling puts the pieces back in stock, un-cancelling takes them again, the payment status follows (Delivered means Paid, Cancelled means Void) and the customer gets an inbox message.

### Authentication

- **Passwords** are hashed with `password_hash` and silently re-hashed on sign-in when PHP's default algorithm changes.
- **Email codes** for sign-up and reset come from `random_int`, expire after 10 minutes, allow 5 attempts and are compared with `hash_equals`. Password reset doesn't reveal whether an account exists.
- **Sessions** use HttpOnly, SameSite=Lax cookies (Secure under HTTPS), and the session ID is regenerated at sign-in.
- **One manager, enforced on the server.** The `admin` role is derived from `STORE_MANAGER_EMAIL` on every request, whatever the `role` column says, so nobody can grant access from the database or the dashboard.

### Database

- **15 tables:** users, products, collections, orders, items, order events, notifications, reviews, wishlists, promotions, an inventory log, daily traffic, activity logs and settings.
- **Migrations that run themselves.** `api/lib/schema.php` creates and upgrades them, and records `schema_version`, so ordinary requests skip it.
- **Strict by default.** PDO uses real prepared statements (`ATTR_EMULATE_PREPARES` off), strict SQL mode and utf8mb4.
- **Demo data you can remove.** A year of fictional trading is generated day by day (seasons, drops, returning customers), so every chart is computed from real rows. Every demo row carries `is_demo = 1` and can be removed in one action, and demo customers cannot sign in.

### Security

- **Writes** require POST plus the session's CSRF token.
- **Throttling:** sign-in (8 attempts per 5 minutes), email codes (5 attempts) and the assistant (20 questions per 5 minutes) are throttled per session.
- **Server-side truth:** prices, promotions and stock are recalculated on the server.
- **Uploads** are accepted by their sniffed content type (`finfo`: JPG, PNG, WebP, AVIF only) and stored under random names, and `uploads/` refuses to run scripts.
- **Nothing private is served:** `.env`, source and config files are blocked by `.htaccess`, and responses carry `nosniff` and a strict referrer policy.
- **The assistant service** accepts no browser origins and only answers requests carrying `CHATBOT_SECRET`. Who is asking is read from the session, never from the request, so trading figures only ever reach the manager.

### Performance

- **Route-level code splitting:** every page except the home page is a lazy chunk, and the Command Center is a separate chunk tree. React and TanStack Query get their own vendor chunks.
- **Motion code never blocks first paint:** its animation features load after it through `LazyMotion`.
- **Responsive images:** product photographs ship as 480, 800 and 1200 px WebP with `srcset`, inside frames that hold their aspect ratio, so nothing shifts as they load.
- **Caching:** hashed build files are cached as immutable for a year, media for a week, and text is compressed with `mod_deflate`.
- **No queuing behind the AI:** the assistant endpoint releases the PHP session lock before calling the model, so other requests don't wait for it.
- **Privacy-light analytics:** the funnel is counted once per stage per session per day and stores daily totals only, no personal data.

<br>

<sub>05 · TECHNOLOGY</sub>

## Technology

| Layer | Technology | Its job |
|---|---|---|
| Interface | React 18, React Router 6 | Code-split storefront and Command Center in one SPA |
| Data in the browser | TanStack Query 5 | Server state, caching and retries |
| Motion | Motion (Framer Motion) 11 | Reveals, the scroll-linked hero, drawers and springs |
| Charts | d3-shape | Revenue and order curves in the Command Center |
| Icons and type | Lucide, Fontsource (Archivo, Instrument Serif, JetBrains Mono) | Self-hosted fonts, no third-party font requests |
| Build | Vite 5 | Hashed, chunked output in `dist/` |
| API | PHP 8 (8.1+) | JSON endpoints, sessions, CSRF, pricing, orders, analytics |
| Database | MariaDB 10.4 / MySQL | Orders, stock movements, reviews, traffic |
| Email | PHPMailer over Gmail SMTP | Six-digit codes for sign-up and password reset |
| Assistant | FastAPI + Groq (Llama 3.1 8B by default) | Answers from the live store facts the API sends |
| Quality | ESLint 9 with React and Hooks rules | Lint-clean front end |
| Showcase | Playwright, sharp, ffmpeg | Rebuild the screenshots, mockups and film from the running app |
| Hosting | Apache on XAMPP | `.htaccess` routing, caching and access rules |

<br>

<sub>06 · DESIGN</sub>

## Design system

One dark theme, shared by the store and the Command Center, defined as tokens in `web/src/styles/tokens.css`.

| | |
|---|---|
| **Colour** | Near-black surfaces in six steps (`#050708` to `#26262b`) and warm off-white text (`#ecebe6`). One accent, signal red `#ff2e2e`, is kept for focus, active states and the main action. Deep teal (`#1f5f73`) is the ambient light of the night sky. |
| **Type** | Archivo Variable with its width axis: the wide silver titles run at `font-stretch: 125%`. Instrument Serif italic for editorial accents, JetBrains Mono for labels, prices and data. |
| **Shape** | 2, 4 and 8 px radii. Sharp, editorial edges rather than soft cards. |
| **Space** | A fluid gutter, `clamp(16px, 3vw, 40px)`, and a 1680 px maximum width. |
| **Depth** | Hairline borders at three strengths, one pop shadow, and frosted glass (`backdrop-filter`) on what floats over the sky: the assistant panel, pill buttons and the footer. |
| **Layers** | A named z-index scale (header, sticky, overlay, drawer, dialog, toast), so no one-off values fight each other. |

### Motion and interaction

Motion tells you what arrived and what matters. It never decides when you can use the page.

- **Three tempos,** shared by CSS and JavaScript: *micro* 180 ms for hovers and presses, *standard* 320 ms for panels and drawers, *cinematic* 720 ms for reveals and page entrances, all on the same decelerating curve, plus two springs for physical movement.
- **A small vocabulary** in `web/src/motion/`: `Reveal` (fade and lift on first view), `LineReveal` (headlines rise line by line out of a mask, while screen readers get the sentence once), `ImageReveal` (a clip-path wipe), `Counter` and `Magnetic`.
- **Scroll-linked, not scroll-jacked.** The home hero maps scroll progress to the word, the clouds and the angel with `useScroll` and `useTransform`. The page itself scrolls normally.
- **Reduced motion is respected** through `MotionConfig reducedMotion="user"` and `prefers-reduced-motion` rules in the CSS. Product-card hover effects (image zoom, quick add, the wishlist heart) only apply on devices that can hover.

### Responsive

The CSS is mostly mobile-first, with its main `min-width` breakpoints at 640, 768, 900 and 1024 px. Type and spacing scale with `clamp()`, the header grows at 1024 px, small screens get their own menu, and the showcase captures every key screen at desktop, tablet and phone sizes.

<br>

<sub>07 · ARCHITECTURE</sub>

## Architecture

```text
Aura-Store/
├── web/                      React app (the Vite root)
│   └── src/
│       ├── main.jsx          providers: Query, LazyMotion, session, UI, cart, wishlist
│       ├── router.jsx        storefront and /admin routes, lazy-loaded
│       ├── pages/            storefront screens, account/ and auth/
│       ├── admin/            the Command Center: layout, pages/, charts, API helpers
│       ├── components/       layout, home, shop, product, cart, search, assistant, auth, ui
│       ├── motion/           animation primitives and tokens
│       ├── state/            session, catalog, cart, wishlist, UI
│       ├── lib/              API client, search, formatting, storage, tracking
│       ├── content/          editorial copy
│       └── styles/           tokens.css and component styles
├── api/                      PHP JSON API, one file per resource
│   └── lib/                  bootstrap, schema, catalog, orders, analytics, demo data, mailer
├── chatbot/backend/          the assistant service (FastAPI + Groq)
├── data/                     the catalog (products.json, catalog.json) and demo-data pools
├── public/images/            product photographs (480/800/1200 WebP), cut-outs, hero art
├── dist/                     the production build that index.php serves
├── vendor/                   PHPMailer
├── tools/                    PHP dev router and the demo-data CLI
├── showcase/                 screenshots, mockups, posters, social formats, diagrams, the film
│   └── tools/                the scripts that rebuild all of it from the running app
├── index.php · .htaccess     app shell, Apache routing, caching and access rules
└── package.json · vite.config.js · eslint.config.js · composer.json
```

`dist/` and `vendor/` are committed on purpose, so the store runs on a plain XAMPP install without Node or Composer. The repository also keeps material from the project's first version: redirects from its old page addresses (`login/`, `RESET_PASS/`, `admindashboard/`, `userdashboard/`, `HERO/`, `logout.php`) and earlier assets and documents (`Assets/`, `docs/`, `config/`, `chatbot/front-end/`) that the current app doesn't use.

<p align="center"><img src="showcase/diagrams/user-journeys.webp" alt="Buyer and manager journeys" width="100%"></p>

<br>

<sub>08 · DEVELOPMENT</sub>

## Run it locally

**Requirements**

- XAMPP, or any Apache + PHP 8.1+ (with `pdo_mysql`, `mbstring`, `fileinfo` and `curl`) + MariaDB/MySQL
- Node.js 18+ only to rebuild the front end (the built app is already in `dist/`)
- Python 3 with `fastapi`, `uvicorn` and `groq`, only for the AI assistant

**On XAMPP**

1. Clone into `htdocs`:
   ```sh
   git clone https://github.com/HMMOUHIB/Aura-Store.git C:/xampp/htdocs/aura_store
   ```
2. Start **Apache** and **MySQL** in the XAMPP control panel.
3. Create an empty database called `aura_store` in phpMyAdmin. The tables are created on the first request.
4. Copy `.env.example` to `.env` and fill it in (see below).
5. Open http://localhost/aura_store/. Any folder name works.
6. Load the catalog: the twelve pieces come with a year of demo trading (customers, orders, reviews, traffic, stock history). Use **Command Center → Settings → Demo data**, or the command line:
   ```sh
   php tools/demo-data.php load      # or: remove, status
   ```
   Every demo row is flagged `is_demo = 1`, and removing it leaves real accounts, products and orders untouched.

**Environment** (`.env`, never committed)

| Variable | What it's for | |
|---|---|---|
| `DB_HOST` `DB_PORT` `DB_NAME` `DB_USER` `DB_PASSWORD` | The MariaDB/MySQL connection | XAMPP defaults work |
| `STORE_MANAGER_EMAIL` | The one account that opens the Command Center | Required for `/admin` |
| `MAIL_ENABLED` `MAIL_HOST` `MAIL_PORT` `MAIL_USERNAME` `MAIL_PASSWORD` `MAIL_FROM` `MAIL_FROM_NAME` | Gmail SMTP (with an app password) for the email codes | Set `MAIL_ENABLED=false` to create accounts without a code |
| `GROQ_API_KEY` `GROQ_MODEL` | The assistant's model (free key at console.groq.com) | Optional |
| `CHATBOT_URL` `CHATBOT_SECRET` | Where PHP reaches the assistant service, and the key they share | Optional |
| `APP_TIMEZONE` | Dates in orders and analytics | Defaults to `Africa/Tunis` |

Without a Groq key the chat still answers shipping, returns, payment, size, order and product questions straight from the store's data, and says it is doing so.

**Develop**

```sh
npm install
npm run php         # API + built app on http://127.0.0.1:8090 (PHP on PATH, needs pdo_mysql)
npm run dev         # Vite dev server with hot reload, proxies /api to :8090
npm run build       # writes dist/, the version Apache serves
npm run lint        # ESLint over web/src
npm run assistant   # the assistant service on :8000
```

<br>

<sub>09 · STATUS</sub>

## Project status

Aura Store is a **complete, working portfolio project**. Every screen in this README is a capture of the running app.

- It runs locally on XAMPP and is not deployed publicly.
- Payment is pay on delivery: there is no card gateway.
- There is no automated test suite yet. ESLint and the production build are the checks.
- The catalog is fictional. Its photographs are free Unsplash stock (each photographer is credited in `data/products.json`), with third-party logos retouched out and the models cut out with BiRefNet. All customers, orders, reviews and analytics outside your own account are demo data.

### Next

- **Tests where the money is:** PHPUnit around pricing, checkout and status changes, plus a Playwright smoke run (the showcase scripts already drive the app).
- **Card payments** through a provider's hosted checkout, keeping the server-side price as the source of truth.
- **A public deployment over HTTPS:** cookies already switch to `Secure` under HTTPS.

<br>

## Author

Designed, built and filmed by **Mouhib Hamzaoui**, a fourth-year engineering student specialising in Cloud & Infrastructure, with a bachelor's degree in Information Systems & e-Business from ISAAS Sfax, building full-stack products end to end: from the interface and its motion to the infrastructure underneath.

<p>
  <a href="https://github.com/HMMOUHIB">GitHub</a> &nbsp;·&nbsp;
  <a href="https://www.linkedin.com/in/hmazaoui-mouhib/">LinkedIn</a> &nbsp;·&nbsp;
  <a href="https://hm-portfolio-sigma.vercel.app">Portfolio</a> &nbsp;·&nbsp;
  <a href="mailto:hamzaouimoh54@gmail.com">hamzaouimoh54@gmail.com</a>
</p>

<sub>No licence file is included, so all rights are reserved by the author. Product photographs are from Unsplash and remain their photographers' work.</sub>
