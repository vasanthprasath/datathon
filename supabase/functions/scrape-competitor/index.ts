import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const { competitor_id, url, name } = await req.json()

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Fetch page HTML (basic scrape — extend with Puppeteer/Playwright for production)
    let scrapedPrice: number | null = null
    let availability = 'unknown'

    if (url) {
      try {
        const res = await fetch(url, {
          headers: { 'User-Agent': 'Mozilla/5.0 (compatible; MarketSentinelBot/1.0)' }
        })
        const html = await res.text()

        // Extract price using common patterns
        const pricePatterns = [
          /\$\s*([\d,]+\.?\d{0,2})/,
          /"price":\s*"?([\d.]+)"?/,
          /data-price="([\d.]+)"/,
          /class="price[^"]*"[^>]*>\s*\$?([\d,]+\.?\d{0,2})/,
        ]
        for (const pattern of pricePatterns) {
          const match = html.match(pattern)
          if (match) {
            scrapedPrice = parseFloat(match[1].replace(',', ''))
            break
          }
        }

        // Detect availability
        if (html.toLowerCase().includes('out of stock') || html.toLowerCase().includes('sold out'))
          availability = 'out_of_stock'
        else if (html.toLowerCase().includes('low stock') || html.toLowerCase().includes('only'))
          availability = 'low_stock'
        else if (scrapedPrice)
          availability = 'in_stock'
      } catch (_) {
        // Scrape failed — log but don't throw
      }
    }

    // Upsert product and log price
    if (scrapedPrice && competitor_id) {
      const { data: product } = await supabase
        .from('products')
        .upsert({ competitor_id, name: name || 'Scraped Product', current_price: scrapedPrice }, { onConflict: 'competitor_id,name' })
        .select()
        .single()

      if (product) {
        await supabase.from('price_history').insert({
          product_id: product.id,
          price: scrapedPrice,
          availability
        })
      }
    }

    return new Response(
      JSON.stringify({ success: true, price: scrapedPrice, availability }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
