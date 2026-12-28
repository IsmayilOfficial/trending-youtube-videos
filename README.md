# YT Trends Canada — Creator Strategy & Random Forest Lab

**Turn 40,854 Canadian YouTube trending records into an interactive strategy simulator, title A/B testing lab, and live in-browser Machine Learning workbench.**

Built from exploratory research on the Canadian YouTube Trending dataset (`2017–2018`), **YT Trends Canada** bridges statistical notebooks and real-world creator workflows. Test launch hypotheses before publishing, compare up to four video concepts side by side, inspect every split across a real 25-tree Random Forest running natively in TypeScript, or drop in your own `CAvideos.csv` to retrain the entire dashboard and ensemble live in the browser.

![Creator Scenario Simulator, 25-Tree Vote Distribution, and Active Decision Path](docs/screenshots/01-predictor-scenarios.png)

---

## Why Creators & Data Strategists Use It

- **Predict Trending Longevity in Real Time**: Simulate views, publish-to-trending delay, comments, likes, dislikes, title text, and category (`CA_category_id.json`) to forecast expected **days on the trending tab** (`1d`–`8d`).
- **Real In-Browser 25-Tree Random Forest**: No canned lookup tables—trains a 25-tree CART Regression Forest directly in TypeScript on the bundled **500-video calibrated dataset** (or your uploaded CSV), complete with a **25-tree vote histogram** and model uncertainty band.
- **Side-by-Side Scenario Comparison & Export**: Save competing concepts to `localStorage`, compare up to 4 scenarios across predicted duration, dislike ratio, title length, and all-caps formatting, then export a **CSV matrix** or print a clean **strategy brief**.
- **Sensitivity Curves & Title A/B Testing**: Sweep views or publish delay to spot diminishing returns, and benchmark 3 title variants side by side to quantify how length and all-caps hooks affect predicted longevity.
- **Transparent Decision Tree Explorer**: Switch across any of the 25 trained estimators (`Tree #1`–`#25`), trace your scenario's exact crimson decision path from root to leaf, and inspect node MSE, sample coverage, and split thresholds.
- **Zero-Setup Exploration + Bring Your Own CSV**: Ships ready to use out of the box with curated notebook benchmarks and 502 explorer rows, plus instant browser-side `PapaParse` ingestion for Kaggle's `CAvideos.csv`.

---

## Visual Tour

### 1. Saved Scenarios, Comparison Matrix & Sensitivity Lab
Bookmark video concepts in your browser, compare up to 4 saved scenarios in a unified chart and metric table, and export client-ready deliverables via **Export CSV** or **Print Brief**. Directly below, sweep views or publish delay on the **What-If Sensitivity Curve** and run **3-Variant Title A/B Tests**.

![Saved Scenarios Side-by-Side Comparison and Sensitivity Lab](docs/screenshots/02-scenarios-comparison.png)

---

### 2. Interactive Decision Tree & Model Benchmark
Inspect the internal mechanics of the Random Forest: click any node in the interactive SVG tree diagram to view exact sample counts, local MSE, and branch thresholds, while comparing live in-browser accuracy (`MAE`, `RMSE`, `R²`, impurity feature importances) against the 40,854-row Python notebook baseline.

![Interactive Decision Tree Diagram and Model Evaluation](docs/screenshots/03-decision-tree-lab.png)

---

### 3. Dataset Overview & 502-Row Video Explorer
Audit dataset hygiene (`40,881` raw → `40,854` cleaned records across `24,427` unique videos, `5,076` channels, and `205` trending days), filter top channels and 17 active categories, and search/sort the **Video Explorer**—then click **`Test in Predictor`** on any historical video to load its exact metrics into the simulator.

![Dataset Overview KPIs and Searchable Video Explorer](docs/screenshots/04-overview-explorer.png)

---

### 4. Pearson Correlation Heatmap & Multicollinearity (VIF)
Explore why **Views** (`r = +0.406`) and **Comment Count** (`r = +0.261`) anchor trending longevity while **Likes** (`VIF = 11.79`) was pruned during feature selection due to strong collinearity with views (`r = 0.85`).

![Interactive 5x5 Pearson Correlation Matrix and VIF Diagnostics](docs/screenshots/05-correlation-vif.png)

---

## Inside the Machine Learning Engine

The live predictor in `src/utils/randomForestEngine.ts` trains a deterministic **25-tree CART Regression Forest** in the browser with an 80/20 train/test split and two selectable feature configurations:

| Model Mode | Features Used | Why It Matters |
| :--- | :--- | :--- |
| **Full (12 Features)** | `views`, `day_to_trending`, `comment_count`, `dislikes_ratio`, `comment_ratio`, `like_rate`, `title_length`, `is_capital`, plus 4 category encodings (`Music`, `Entertainment`, `Sports`, `News & Politics`) | Captures category momentum and engagement ratios for realistic creator strategy simulations |
| **Pruned (3 Features)** | `views`, `day_to_trending`, `comment_count` | Mirrors the collinearity-pruned minimal model showing that 3 core signals retain ~94% of full explanatory power |

---

## Research & Notebook Baseline Highlights

All baseline analytics replicate the findings from the original `correlation.ipynb` study (`CAvideos.csv`, Nov 14, 2017 – Jun 14, 2018):

- **Data Hygiene**: `40,881` raw rows cleaned to `40,854` valid entries after removing `27` deleted/errored videos (`video_error_or_removed = True`).
- **Engagement Skew**: Views (mean `1.15M`, median `371k`), likes, and comments are heavily right-skewed; videos peaking in views consistently sustain **5–8 trending days**.
- **Category Dynamics**: `Entertainment` accounts for `32.9%` of trending appearances (`13,442` entries) with faster churn (`r = -0.234` with days trending), whereas `Music` shows the strongest positive category correlation (`r = +0.125`).
- **Reference Benchmark (`scikit-learn`, 30,640 train / 10,214 test)**:
  - **Full 22-Feature RF**: `R² = 48.88%` · `MAPE Accuracy = 60.47%` · `MAE = 0.7159 days` · `RMSE = 0.9510 days`
  - **Pruned 3-Feature RF**: `R² = 45.96%` · `MAPE Accuracy = 59.04%` · `MAE = 0.7414 days` · `RMSE = 0.9777 days`

---

## Quick Start

### Prerequisites
- **Node.js** `18+` (with `npm`)

### Run Locally

```bash
git clone https://github.com/IsmayilOfficial/trending-youtube-videos.git
cd trending-youtube-videos
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Vite development server on port `3000` |
| `npm run build` | Build production bundle into `dist/` |
| `npm run lint` | Run TypeScript type-checking (`tsc --noEmit`) |
| `npm run preview` | Preview production build locally on port `3000` |

### Optional: Load Full `CAvideos.csv`
Due to file-size limits, `CAvideos.csv` is not committed to the repository. The app runs immediately on the calibrated **500-video dataset** and **40,854-row statistical baseline**. To analyze the full raw dataset:

1. Download `CAvideos.csv` from the Kaggle *Trending YouTube Video Statistics* dataset.
2. Click **`Load CAvideos.csv`** in the top-right header bar.
3. The browser parses every row client-side via `PapaParse`, recomputes KPIs, distributions, correlations, and retrains the 25-tree Random Forest on up to 1,200 sampled records.

---

## Tech Stack & Project Structure

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4
- **Visualizations**: Recharts (`BarChart`, `AreaChart`, `ComposedChart`), custom interactive SVG Decision Tree
- **Client-Side ML & Parsing**: Custom TypeScript CART Random Forest (`src/utils/randomForestEngine.ts`), `PapaParse`
- **Icons**: `lucide-react`

```text
├── CA_category_id.json                 # Official YouTube Canada category taxonomy
├── docs/screenshots/                   # Product screenshots rendered in README
├── index.html                          # HTML entry point & Google Fonts (Inter / JetBrains Mono)
├── package.json
└── src/
    ├── App.tsx                         # App shell, navigation tabs, CSV upload orchestration
    ├── components/
    │   ├── PredictorView.tsx           # Simulator, 25-tree votes, saved scenario comparison & export
    │   ├── SensitivityAndTitleLab.tsx  # Views/delay sensitivity curves & 3-variant Title A/B Lab
    │   ├── DecisionTreeDiagram.tsx     # Interactive SVG decision tree & node inspector
    │   ├── OverviewView.tsx            # KPI summary, 502-row Video Explorer, channels & categories
    │   ├── DistributionsView.tsx       # Histograms, percentiles, capitalization & feature engineering
    │   └── CorrelationView.tsx         # 5x5 Pearson correlation heatmap & VIF diagnostics
    ├── data/
    │   ├── youtubeAnalysisData.ts      # Notebook statistical baseline & category mappings
    │   └── sampleVideos500.ts          # Deterministic 500-video calibrated training/explorer sample
    └── utils/
        ├── randomForestEngine.ts       # In-browser 25-tree CART Random Forest trainer & predictor
        └── csvAnalyzer.ts              # Client-side CAvideos.csv parser & live metric recomputation
```
