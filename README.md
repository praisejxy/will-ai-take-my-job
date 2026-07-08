# Will AI Take My Job? 🕵️

**Live:** [willaitakemyjob.netlify.app](https://willaitakemyjob.netlify.app/)

A viral, shareable "case file" tool that investigates your job title and hands down an AI-automation-risk verdict — complete with a stamped, downloadable result card built for Instagram, X, LinkedIn, and TikTok.

**Flow:** land → enter job title (+ optional context) → get investigated → receive a stamped verdict card → share it.

---

## How it works

1. User submits a job title (and optionally: years of experience, industry, key daily tasks).
2. A Netlify serverless function sends that to **Groq (Llama 3.3 70B)** with a strict-JSON prompt.
3. Groq returns a structured verdict: risk score (0–100), tier (`SAFE` / `AT RISK` / `HIGH RISK`), a punchy explanation, and a rough timeline.
4. The frontend renders the verdict as a stamped "case file" card.
5. `html2canvas` turns that card into a downloadable PNG for sharing — no server-side image rendering needed, so it stays fully within free-tier limits.

No login, no database, no persistent storage. Single-purpose and fast.

---

## Stack

- **Frontend:** Vanilla HTML/CSS/JS, mobile-first (`/public`)
- **Backend:** Netlify Function (`/netlify/functions/analyze.js`) — a single serverless endpoint
- **AI:** Groq API, `llama-3.3-70b-versatile` (free tier, no credit card, fast enough for structured short-form classification)
- **Card image:** `html2canvas` (client-side, no extra infra)

---

## Project structure

```
will-ai-take-my-job/
├── public/
│   ├── index.html        # landing page + result card markup
│   ├── styles.css         # dossier/case-file design system
│   └── app.js              # form handling, API call, card render + share/download
├── netlify/
│   └── functions/
│       └── analyze.js     # calls Groq, returns strict JSON verdict
├── netlify.toml
├── package.json
└── .gitignore
```

---

## Customizing the scoring prompt

The prompt lives in `netlify/functions/analyze.js` inside `SYSTEM_PROMPT`. It forces strict JSON output (score, tier, explanation, timeline, one_thing_to_do). Tweak tone, add fields, or adjust tier thresholds there — the frontend just renders whatever comes back.

## Monetization hooks already stubbed in

- `#upsell` section on the result screen (currently a placeholder CTA — wire up a paywall, affiliate link, or email capture)
- Card includes a small watermark/URL so shared images drive traffic back
- Easy spot to drop an ad slot: the `.result-page` container in `index.html`

## Next steps / ideas

- [ ] Add email capture gate before revealing full verdict
- [ ] A/B test card designs for share rate
- [ ] Add "how to become AI-proof" upsell content per tier
- [ ] Rate-limit the function (e.g. via Netlify Edge or a simple IP-based check) to control API cost if it goes viral
- [ ] Swap html2canvas for a serverless OG-image function if you outgrow client-side rendering
