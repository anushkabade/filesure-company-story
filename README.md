# FileSure — Company Story (`Tarangini Packaging Private Limited`)

A responsive web app built for FileSure's take-home challenge that turns messy, MCA-style company filings JSON into a readable company story—complete with interactive financial charts, a chronological event timeline, and an automated data-quality audit.

## Live Demo
- **Deployed App:** [https://filesure-company-story-pink.vercel.app](https://filesure-company-story-pink.vercel.app)
- **Dataset:** Fictional company (*Tarangini Packaging Private Limited*, 19 raw filings → 18 unique records)

---

## Why I Built It This Way
Raw regulatory filings are rarely clean or consistent. A business owner, CA, or lender shouldn't have to dig through 19 JSON objects just to figure out whether revenue grew or if a loan record makes sense.

I separated the app into three clean layers:
1. **Raw data** (`src/data/sampleFilings.js`) — holds the default dataset plus a 600-filing generator for stress testing.
2. **Pure data pipeline** (`src/utils/processFilings.js`) — parses dates, deduplicates records, normalizes currency units, detects anomalies, and handles bad/empty/large inputs without touching the UI.
3. **UI components** (`src/components/`) — renders the summary, chart, audit panel, timeline, and custom JSON tester.

Instead of silently overwriting questionable numbers (like the suspected unit typo in FY 2023-24), the app surfaces the issue clearly and gives the reader a toggle to compare **As Reported** vs. **Adjusted**.

---

## Data Quality Issues Detected (8 Found)
`processFilings.js` automatically flags all 8 hidden anomalies in the dataset and explains how each one is handled:

1. **Mixed Date Formats** — `S1081` uses `DD/MM/YYYY` (`29/10/2019`) while other filings use ISO `YYYY-MM-DD`. Normalized onto a single timeline.
2. **Duplicate Filing** — `S1081` appears twice for FY 2018-19 with identical values and different date formats. Deduplicated by ID (keeping the ISO entry) so figures aren't double-counted.
3. **Mixed Currency Units** — Accounts switch between `rupees`, `lakhs`, and `crores`. Everything is normalized into ₹ Lakhs (with a toggle for ₹ Crores) while preserving the original reported unit in tooltips.
4. **Revised Accounts** — FY 2021-22 has an original filing (`S1166`) and a revised filing (`S1171`). Charts and KPIs use `S1171`, while `S1166` stays visible in the timeline marked *Superseded*.
5. **Missing Financial Year** — No Accounts filing exists for FY 2020-21. Rendered as an explicit gap on the chart (`connectNulls={false}`) instead of drawing a misleading line across it.
6. **Suspected Unit Error** — `S1239` (FY 2023-24) is labeled `lakhs` (`8.91 L`), which would mean a ~98.6% drop followed by a 126x jump. Flagged as a likely `crores` typo (`₹8.91 Cr = ₹891 L`) with a toggle so the user can inspect both views.
7. **Loan Date Contradiction** — The ₹1.20 Cr loan from Sample Bank is marked repaid (`S1190`, `2019-06-30`) nearly 7 months before it was registered (`S1102`, `2020-01-20`). Flagged on both records.
8. **Incomplete Annual Returns** — Shareholder counts are missing for 5 years (`FY 2018-19`, `2019-20`, `2021-22`, `2023-24`, `2024-25`). Shown only for verified years without guessing.

---

## Key Features
- **1-Minute Executive Summary** — hero banner + 4 KPI cards (Latest Revenue, Latest Profit, Verified Shareholders, Data Issues Flagged).
- **Interactive Revenue & Profit Chart** — Recharts `ComposedChart` (bars + line) with `₹ Lakhs` / `₹ Crores` and `As Reported` / `Adjusted` toggles.
- **Data Quality Audit Panel** — categorized severity badges (Critical, Warning, Info) listing exact filing IDs and handling logic.
- **Chronological Filing Timeline** — filterable by *All*, *Accounts*, *Key Events*, or *Flagged Only*.
- **Edge-Case JSON Tester** — upload any `.json` file or click presets to test **Empty**, **Malformed JSON**, and **600-filing stress datasets** (capped at 500 rendered records with a notice).

---

## Tech Stack
- **React** + **Vite** (`v8.4.6`)
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **Recharts** (responsive data visualization)
- **Lucide React** (icons)

---

## Project Structure
```text
filesure-company-story/
├── ai-chats/                    # Unedited AI conversation history
├── vite.config.js
├── index.html
└── src/
    ├── index.css                # Tailwind import & base styles
    ├── main.jsx
    ├── App.jsx                  # Top-level state & layout
    ├── data/
    │   └── sampleFilings.js     # Tarangini Packaging data + 600-filing generator
    ├── utils/
    │   └── processFilings.js    # Normalization & anomaly detection pipeline
    └── components/
        ├── ExecutiveSummary.jsx
        ├── FinancialChart.jsx
        ├── DataQualityPanel.jsx
        ├── Timeline.jsx
        └── JsonTester.jsx
