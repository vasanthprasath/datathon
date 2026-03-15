import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

/**
 * Cross-Signal Intelligence Engine
 * Correlates: price change + review sentiment + product updates
 * Fires alerts when combined signals exceed thresholds.
 */
serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const { user_id } = await req.json()

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Fetch last 2 price entries per product to compute change
    const { data: competitors } = await supabase
      .from('competitors')
      .select('id, name, products(id, name, price_history(price, recorded_at))')
      .eq('user_id', user_id)

    // Fetch recent sentiment
    const { data: reviews } = await supabase
      .from('reviews')
      .select('sentiment_score, sentiment_label, created_at')
      .eq('user_id', user_id)
      .order('created_at', { ascending: false })
      .limit(20)

    const { data: threshold } = await supabase
      .from('alert_thresholds')
      .select('*')
      .eq('user_id', user_id)
      .single()

    const alerts: { type: string; message: string; severity: string }[] = []

    // Signal 1: Price change detection
    for (const comp of (competitors || [])) {
      for (const product of (comp.products || [])) {
        const history = (product.price_history || []).sort(
          (a: any, b: any) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime()
        )
        if (history.length >= 2) {
          const latest = history[0].price
          const prev = history[1].price
          const changePct = ((latest - prev) / prev) * 100

          if (threshold && Math.abs(changePct) >= threshold.price_drop_pct) {
            alerts.push({
              type: 'price_drop',
              message: `${comp.name} — "${product.name}" price ${changePct < 0 ? 'dropped' : 'increased'} by ${Math.abs(changePct).toFixed(1)}% ($${prev} → $${latest})`,
              severity: Math.abs(changePct) > 10 ? 'high' : 'medium'
            })
          }

          // Cross-signal: price drop + negative sentiment → market shift
          const negSentiment = reviews?.filter(r => r.sentiment_label === 'negative').length || 0
          const negPct = reviews?.length ? (negSentiment / reviews.length) * 100 : 0
          if (changePct < -3 && negPct > 30) {
            alerts.push({
              type: 'market_shift',
              message: `Market shift detected: ${comp.name} dropped price ${Math.abs(changePct).toFixed(1)}% while negative sentiment is at ${negPct.toFixed(0)}%`,
              severity: 'high'
            })
          }
        }
      }
    }

    // Signal 2: Sentiment spike
    if (reviews && reviews.length >= 5) {
      const negCount = reviews.filter(r => r.sentiment_label === 'negative').length
      const negPct = (negCount / reviews.length) * 100
      if (threshold && negPct >= threshold.neg_sentiment_pct) {
        alerts.push({
          type: 'sentiment_spike',
          message: `Negative sentiment spike: ${negPct.toFixed(1)}% of recent reviews are negative`,
          severity: negPct > 60 ? 'high' : 'medium'
        })
      }
    }

    // Insert unique alerts (avoid duplicates within 1 hour)
    const oneHourAgo = new Date(Date.now() - 3600000).toISOString()
    const { data: recentAlerts } = await supabase
      .from('market_alerts')
      .select('type, message')
      .eq('user_id', user_id)
      .gte('created_at', oneHourAgo)

    const recentSet = new Set(recentAlerts?.map(a => `${a.type}:${a.message}`) || [])

    const newAlerts = alerts
      .filter(a => !recentSet.has(`${a.type}:${a.message}`))
      .map(a => ({ ...a, user_id, dismissed: false }))

    if (newAlerts.length > 0) {
      await supabase.from('market_alerts').insert(newAlerts)
    }

    return new Response(
      JSON.stringify({ success: true, alertsGenerated: newAlerts.length }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
