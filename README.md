# UrduTruth — Fake News Detection for Urdu Social Media

**Live:** https://urdutruth-live.vercel.app

UrduTruth is a final-year project (BS Software Engineering, FUUAST) that checks whether a news claim is real, fake, or unverified — with evidence. It is built for how news actually spreads in Pakistan: **Roman Urdu first**, plus Urdu script and English.

## Features

- **Text analysis** — paste a news claim in Roman Urdu, Urdu, or English; the answer comes back in the same language as the news.
- **Image analysis** — upload a screenshot; OCR (English + Urdu) extracts the text and checks it.
- **Link analysis** — paste a news link and get a verdict with source checking.
- **Source verification with proof links** — verdicts are backed by matched trusted-source articles, shown as source cards with an "Open Source" button. A claim is only marked **Real** when matching proof is found; without proof the highest verdict is **Unverified**.
- **Cross-language detection** — a Roman Urdu claim can be matched against English/Urdu reporting of the same story.
- **History & analytics** — checked-news history (stored locally in the browser, no signup/login) and an analytics dashboard.
- **No account needed** — the app opens straight to the dashboard.

## Tech Stack

- **Frontend:** Next.js (App Router) + TypeScript
- **Backend:** Python + FastAPI
- **ML/NLP:** multilingual transformer-based classification with a clearly labelled lightweight fallback model, OCR for image text
- **Verification:** trusted news-source feeds with proof-link matching
- **Deployment:** Vercel (frontend + API)

## Run Locally

```bash
# Frontend
cd frontend && npm install && npm run dev        # http://localhost:3000

# Backend (separate terminal)
cd backend && python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn app.main:app --reload --port 8000
```

The frontend reads the backend URL from `NEXT_PUBLIC_API_URL` (default `http://localhost:8000`).

## Screenshots

See the live site: https://urdutruth-live.vercel.app

## Author

**Ahtesham Saeed** — BS Software Engineering, FUUAST, Islamabad
ateshamsaeed@gmail.com · [LinkedIn](https://www.linkedin.com/in/ahtesham-saeed-b60240405) · [GitHub](https://github.com/ahtshamsaeed)
