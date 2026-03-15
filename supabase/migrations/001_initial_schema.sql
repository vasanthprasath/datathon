-- ============================================================
-- Market Sentinel AI — Supabase Schema
-- Run this in Supabase SQL Editor
-- ============================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================================
-- COMPETITORS
-- ============================================================
create table if not exists competitors (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid references auth.users(id) on delete cascade not null,
  name        text not null,
  url         text,
  category    text,
  created_at  timestamptz default now()
);

-- ============================================================
-- PRODUCTS
-- ============================================================
create table if not exists products (
  id              uuid primary key default uuid_generate_v4(),
  competitor_id   uuid references competitors(id) on delete cascade not null,
  name            text not null,
  current_price   numeric(10,2),
  availability    text default 'in_stock',
  created_at      timestamptz default now()
);

-- ============================================================
-- PRICE HISTORY
-- ============================================================
create table if not exists price_history (
  id           uuid primary key default uuid_generate_v4(),
  product_id   uuid references products(id) on delete cascade not null,
  price        numeric(10,2) not null,
  availability text default 'in_stock',
  recorded_at  timestamptz default now()
);

-- ============================================================
-- REVIEWS
-- ============================================================
create table if not exists reviews (
  id               uuid primary key default uuid_generate_v4(),
  user_id          uuid references auth.users(id) on delete cascade not null,
  competitor_name  text,
  text             text not null,
  source           text default 'manual',
  sentiment_score  numeric(4,2),
  sentiment_label  text,
  created_at       timestamptz default now()
);

-- ============================================================
-- INSIGHTS (Predictive Analytics Results)
-- ============================================================
create table if not exists insights (
  id               uuid primary key default uuid_generate_v4(),
  user_id          uuid references auth.users(id) on delete cascade not null,
  input_params     jsonb,
  predicted_price  numeric(10,2),
  drop_probability numeric(5,1),
  demand_increase  numeric(5,1),
  opportunity_score numeric(5,1),
  recommendations  text[],
  created_at       timestamptz default now()
);

-- ============================================================
-- MARKET ALERTS
-- ============================================================
create table if not exists market_alerts (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid references auth.users(id) on delete cascade not null,
  type        text not null,
  message     text not null,
  severity    text default 'medium' check (severity in ('low','medium','high')),
  dismissed   boolean default false,
  created_at  timestamptz default now()
);

-- ============================================================
-- ALERT THRESHOLDS (per user)
-- ============================================================
create table if not exists alert_thresholds (
  user_id           uuid primary key references auth.users(id) on delete cascade,
  price_drop_pct    numeric(5,2) not null,
  neg_sentiment_pct numeric(5,2) not null,
  updated_at        timestamptz default now()
);

-- ============================================================
-- USER PREDICTIONS (saved simulation runs)
-- ============================================================
create table if not exists user_predictions (
  id              uuid primary key default uuid_generate_v4(),
  user_id         uuid references auth.users(id) on delete cascade not null,
  params          jsonb not null,
  optimal_price   numeric(10,2),
  drop_prob       numeric(5,1),
  demand_change   numeric(5,1),
  opp_score       numeric(5,1),
  created_at      timestamptz default now()
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table competitors       enable row level security;
alter table products          enable row level security;
alter table price_history     enable row level security;
alter table reviews           enable row level security;
alter table insights          enable row level security;
alter table market_alerts     enable row level security;
alter table alert_thresholds  enable row level security;
alter table user_predictions  enable row level security;

-- Competitors: user owns their rows
create policy "users_own_competitors" on competitors
  for all using (auth.uid() = user_id);

-- Products: accessible if user owns the parent competitor
create policy "users_own_products" on products
  for all using (
    exists (select 1 from competitors c where c.id = products.competitor_id and c.user_id = auth.uid())
  );

-- Price history: accessible if user owns the parent product's competitor
create policy "users_own_price_history" on price_history
  for all using (
    exists (
      select 1 from products p
      join competitors c on c.id = p.competitor_id
      where p.id = price_history.product_id and c.user_id = auth.uid()
    )
  );

-- Reviews
create policy "users_own_reviews" on reviews
  for all using (auth.uid() = user_id);

-- Insights
create policy "users_own_insights" on insights
  for all using (auth.uid() = user_id);

-- Alerts
create policy "users_own_alerts" on market_alerts
  for all using (auth.uid() = user_id);

-- Thresholds
create policy "users_own_thresholds" on alert_thresholds
  for all using (auth.uid() = user_id);

-- Predictions
create policy "users_own_predictions" on user_predictions
  for all using (auth.uid() = user_id);

-- ============================================================
-- INDEXES for performance
-- ============================================================
create index if not exists idx_competitors_user    on competitors(user_id);
create index if not exists idx_products_competitor on products(competitor_id);
create index if not exists idx_price_history_prod  on price_history(product_id, recorded_at desc);
create index if not exists idx_reviews_user        on reviews(user_id, created_at desc);
create index if not exists idx_insights_user       on insights(user_id, created_at desc);
create index if not exists idx_alerts_user         on market_alerts(user_id, dismissed, created_at desc);

-- ============================================================
-- REALTIME: enable for live dashboard updates
-- ============================================================
alter publication supabase_realtime add table competitors;
alter publication supabase_realtime add table price_history;
alter publication supabase_realtime add table market_alerts;
alter publication supabase_realtime add table insights;
