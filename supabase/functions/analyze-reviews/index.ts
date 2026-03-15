import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const POSITIVE_WORDS = new Set(['great','excellent','love','amazing','perfect','best','fantastic','good','happy','satisfied','recommend','quality','fast','easy','wonderful','awesome','superb','outstanding'])
const NEGATIVE_WORDS = new Set(['bad','terrible','awful','hate','worst','broken','slow','poor','disappointed','useless','defective','cheap','waste','horrible','frustrating','awful','garbage','scam','fake'])

function scoreSentiment(text: string): { score: number; label: string } {
  const words = text.toLowerCase().split(/\W+/)
  let pos = 0, neg = 0
  for (const w of words) {
    if (POSITIVE_WORDS.has(w)) pos++
    if (NEGATIVE_WORDS.has(w)) neg++
  }
  const total = pos + neg || 1
  const score = +(pos / total).toFixed(2)
  const label = score > 0.6 ? 'positive' : score < 0.4 ? 'negative' : 'neutral'
  return { score, label }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const { reviews, user_id } = await req.json() as { reviews: { text: string; source?: string; competitor_name?: string }[]; user_id: string }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    const analyzed = reviews.map(r => ({
      user_id,
      text: r.text,
      source: r.source || 'api',
      competitor_name: r.competitor_name || null,
      ...scoreSentiment(r.text)
    }))

    const { data, error } = await supabase.from('reviews').insert(analyzed).select()
    if (error) throw error

    // Aggregate stats
    const avgScore = analyzed.reduce((s, r) => s + r.score, 0) / analyzed.length
    const negCount = analyzed.filter(r => r.label === 'negative').length
    const negPct = (negCount / analyzed.length) * 100

    // Check alert threshold
    const { data: threshold } = await supabase
      .from('alert_thresholds')
      .select('neg_sentiment_pct')
      .eq('user_id', user_id)
      .single()

    if (threshold && negPct >= threshold.neg_sentiment_pct) {
      await supabase.from('market_alerts').insert({
        user_id,
        type: 'sentiment_alert',
        message: `Negative sentiment reached ${negPct.toFixed(1)}% — exceeds your ${threshold.neg_sentiment_pct}% threshold`,
        severity: negPct > 60 ? 'high' : 'medium'
      })
    }

    return new Response(
      JSON.stringify({ success: true, analyzed: data?.length, avgScore: +avgScore.toFixed(2), negPct: +negPct.toFixed(1) }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
