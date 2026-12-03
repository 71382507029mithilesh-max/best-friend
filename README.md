# Find My Best Friend

A playful, responsive 10-question multiple-choice quiz app where users create a custom quiz about themselves, share the link with friends, and see lighthearted match percentages and answer reviews.

> Made purely for laughs and fun compatibility — not a serious measure of friendship.

## Features

- **10-Question Custom Builder:** Enter your name, write 10 questions with 2–4 custom options each, and select your own answer for each question (used to calculate match scores).
- **Live Validation & Sample Ideas:** Highlights missing questions, empty options, or unselected answers, plus optional sample question prompts for quick inspiration.
- **Preview & Edit Before Sharing:** Review all 10 questions and toggle visibility of your selected answers before publishing the shareable link.
- **Friend Quiz Flow:** Friends enter their name, answer all 10 questions with a step-by-step progress indicator, get an animated match percentage with confetti and a playful tier message, and review which answers matched.
- **Creator Results Page:** Track friends' names, scores, average match %, and per-question answer breakdowns.
- **Persistence Out of the Box:** Saves drafts, quizzes, and responses in `localStorage` (plus portable `#p=` URL encoding) so links keep working across page refreshes with zero setup.

## Running Locally

Because the app uses plain HTML, CSS, and JavaScript (no build step required):

1. **Quickest way:** Open `index.html` directly in your browser.
2. **Or serve over HTTP** (recommended for clean URLs and testing clipboard/sharing):
   - Using VS Code **Live Server**, or
   - Using any static server (e.g. `npx serve .` or `python -m http.server 8080`), then visit `http://localhost:8080`.

## Configuring Optional Cloud Backend (Supabase)

Without a backend, quizzes and responses are stored in your browser's `localStorage` (links keep working after page refreshes on that browser, and portable URLs allow friends on other devices to play).

To let friends submit scores from **any phone or computer** and sync them back to your **Creator Results Page**, connect a free **Supabase** project:

1. Create a free project at [https://supabase.com](https://supabase.com).
2. Open your project's **SQL Editor**, paste the contents of `supabase-schema.sql`, and click **Run** to create the `quizzes` and `responses` tables.
3. In **Project Settings -> Data API / API Keys**, copy your **Project URL** and **anon public key**.
4. Open `config.js` and paste them in:

```js
window.APP_CONFIG = {
  SUPABASE_URL: "https://your-project-id.supabase.co",
  SUPABASE_ANON_KEY: "your-anon-public-key"
};
```

5. Reload the app — the header badge will switch from **Local Save** to **Cloud Sync**.
6. Deploy the folder to any static host (Netlify, Vercel, GitHub Pages, Cloudflare Pages) so friends anywhere can open your links.
