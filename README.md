# Market Sentinel AI 🛡️
> Autonomous competitive intelligence platform — datathon-grade AI product

## Architecture

```
datathon/
├── frontend/                  # React + TailwindCSS dashboard
│   ├── src/
│   │   ├── components/
│   │   │   ├── competitor/    # CompetitorTracker — price history charts
│   │   │   ├── sentiment/     # SentimentEngine — NLP review analysis
│   │   │   ├── predictive/    # PredictiveEngine + PriceSimulator
│   │   │   ├── alerts/        # AlertSystem — real-time market alerts
│   │   │   └── ui/            # Sidebar, StatCard, Common components
│   │   ├── hooks/             # useAuth, useCompetitors, useAlerts, useInsights
│   │   ├── lib/
│   │   │   ├── supabase.js    # Supabase client
│   │   │   └── analytics.js   # All predictive formulas (no defaults)
│   │   └── pages/             # Route-level page components
├── supabase/
│   ├── migrations/
│   │   └── 001_initial_schema.sql   # Full DB schema + RLS policies
│   └── functions/
│       ├── scrape-competitor/       # Edge fn: URL scraping + price extraction
│       ├── analyze-reviews/         # Edge fn: NLP sentiment batch analysis
│       ├── cross-signal/            # Edge fn: price+sentiment correlation engine
│       └── generate-alerts/         # Edge fn: alert creation
└── python-service/
    ├── main.py                # Flask ML microservice (scikit-learn)
    └── requirements.txt
```

## Quick Start

### 1. Supabase Setup
1. Create a project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** → paste and run `supabase/migrations/001_initial_schema.sql`
3. Go to **Settings → API** → copy your Project URL and anon key
4. Deploy edge functions:
   ```bash
   npx supabase functions deploy scrape-competitor
   npx supabase functions deploy analyze-reviews
   npx supabase functions deploy cross-signal
   npx supabase functions deploy generate-alerts
   ```

### 2. Frontend
```bash
cd frontend
cp .env.example .env
# Fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm install
npm run dev
```
Open http://localhost:3000

### 3. Python Microservice (optional — analytics also run client-side)
```bash
cd python-service
pip install -r requirements.txt
cp .env.example .env
python main.py
```
Service runs on http://localhost:8000

## Core Modules

| Module | Description |
|--------|-------------|
| **Competitor Tracker** | Add competitors by name/URL, log prices, view historical trends |
| **Sentiment Engine** | Paste reviews → NLP sentiment + complaint extraction |
| **Predictive Engine** | Enter 6 parameters → optimal price, drop probability, demand forecast |
| **Price Simulator** | Visual simulation of price trends with competitor comparison |
| **Alert System** | User-defined thresholds → real-time Supabase alerts |
| **Overview** | Cross-signal intelligence + KPI dashboard |

## Predictive Analytics (No Defaults)

All predictions are computed **exclusively from user-entered parameters**:

| Input | Used For |
|-------|----------|
| `production_cost` | Base price calculation |
| `target_margin` | Cost-plus pricing model |
| `competitor_price` | Competitive adjustment factor |
| `sentiment_score` | Sentiment price adjustment |
| `demand_index` | Drop probability + demand forecast |
| `quality_rating` | Demand boost calculation |
| `w1, w2, w3` | Opportunity score weights |
| `neg_review_freq` | Opportunity score signal |
| `price_change_pct` | Opportunity score signal |
| `demand_trend` | Opportunity score signal |

## Supabase Features Used

- **PostgreSQL** — 8 tables with foreign keys and indexes
- **Auth** — Email/password with session management
- **Row Level Security** — All tables isolated per user
- **Realtime** — Live updates for competitors, alerts, insights
- **Edge Functions** — TypeScript serverless for scraping + NLP + cross-signal
- **Storage** — Ready for report exports (extend as needed)

## API Endpoints (Python Service)

```
POST /predict/optimal-price      → { optimal_price, base_price, price_vs_competitor }
POST /predict/drop-probability   → { drop_probability, risk_level }
POST /predict/demand-change      → { demand_change_pct, direction }
POST /predict/opportunity-score  → { opportunity_score, tier }
POST /predict/full-analysis      → all of the above + recommendations[]
GET  /health                     → { status: "ok" }
```
