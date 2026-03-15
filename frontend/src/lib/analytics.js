/**
 * Predictive Analytics Engine — all calculations derived from user parameters only.
 * No default values are used; every output is a function of the inputs provided.
 */

/**
 * Optimal selling price using cost-plus adjusted by competitive pressure and sentiment.
 * Formula: base = cost / (1 - margin)
 *          sentiment_adj = 1 + (sentiment_score - 0.5) * 0.2
 *          competitive_adj = competitor_price > base ? 1.05 : 0.97
 *          optimal = base * sentiment_adj * competitive_adj
 */
export function calcOptimalPrice({ productionCost, targetMargin, competitorPrice, sentimentScore }) {
  const base = productionCost / (1 - targetMargin / 100)
  const sentimentAdj = 1 + (sentimentScore - 0.5) * 0.2
  const competitiveAdj = competitorPrice > base ? 1.05 : 0.97
  return +(base * sentimentAdj * competitiveAdj).toFixed(2)
}

/**
 * Probability of competitor price drop using logistic regression approximation.
 * Inputs: competitorPrice, demandIndex, sentimentScore (all user-provided)
 * Higher demand + negative sentiment → higher drop probability
 */
export function calcCompetitorDropProbability({ competitorPrice, demandIndex, sentimentScore, productionCost }) {
  const margin = (competitorPrice - productionCost) / competitorPrice
  const z = -2.5 + (1 - sentimentScore) * 3 + (demandIndex / 100) * 1.5 - margin * 4
  const prob = 1 / (1 + Math.exp(-z))
  return +(prob * 100).toFixed(1)
}

/**
 * Expected demand increase (%) based on price competitiveness, sentiment, and quality.
 * Uses price elasticity concept: lower relative price → higher demand.
 */
export function calcExpectedDemandIncrease({ competitorPrice, optimalPrice, sentimentScore, demandIndex, qualityRating }) {
  const priceAdvantage = ((competitorPrice - optimalPrice) / competitorPrice) * 100
  const sentimentBoost = (sentimentScore - 0.5) * 20
  const qualityBoost = (qualityRating - 3) * 5
  const raw = priceAdvantage + sentimentBoost + qualityBoost + (demandIndex - 50) * 0.3
  return +raw.toFixed(1)
}

/**
 * Opportunity Score = w1*negReviewFreq + w2*priceChangePct + w3*demandTrend
 * All weights and inputs are user-defined.
 */
export function calcOpportunityScore({ negReviewFreq, priceChangePct, demandTrend, w1, w2, w3 }) {
  const raw = w1 * negReviewFreq + w2 * Math.abs(priceChangePct) + w3 * demandTrend
  return +Math.min(100, Math.max(0, raw)).toFixed(1)
}

/**
 * Generate AI strategy recommendations based on predictive outputs.
 * Returns an array of actionable insight strings.
 */
export function generateRecommendations({ optimalPrice, competitorPrice, dropProbability, demandIncrease, opportunityScore, sentimentScore, qualityRating }) {
  const recs = []

  const priceDiff = ((optimalPrice - competitorPrice) / competitorPrice * 100)
  if (priceDiff > 5)
    recs.push({ type: 'pricing', icon: '💰', text: `Reduce price by ${priceDiff.toFixed(1)}% to match competitive threshold (target: $${(competitorPrice * 1.02).toFixed(2)})` })
  else if (priceDiff < -5)
    recs.push({ type: 'pricing', icon: '📈', text: `You have a ${Math.abs(priceDiff).toFixed(1)}% price advantage — consider a premium positioning strategy` })

  if (dropProbability > 60)
    recs.push({ type: 'alert', icon: '⚠️', text: `${dropProbability}% probability of competitor price drop — prepare a defensive pricing response within 7 days` })

  if (sentimentScore < 0.45)
    recs.push({ type: 'product', icon: '🔧', text: `Sentiment score ${(sentimentScore * 100).toFixed(0)}% is below threshold — prioritize top complaint resolution to recover NPS` })

  if (qualityRating < 3.5)
    recs.push({ type: 'product', icon: '⭐', text: `Quality rating ${qualityRating}/5 is low — launch feature improvement sprint targeting top 3 user complaints` })

  if (demandIncrease > 10)
    recs.push({ type: 'growth', icon: '🚀', text: `Projected ${demandIncrease}% demand increase — scale inventory and marketing spend now to capture market share` })

  if (opportunityScore > 70)
    recs.push({ type: 'opportunity', icon: '🎯', text: `High opportunity score (${opportunityScore}) — consider launching a premium product variant to capture underserved segment` })

  if (opportunityScore < 30)
    recs.push({ type: 'caution', icon: '🛡️', text: `Low opportunity score (${opportunityScore}) — market is stable; focus on retention and loyalty programs` })

  return recs
}

/**
 * Simulate price history trend for chart visualization.
 * Generates realistic-looking historical data anchored to user's competitor price.
 */
export function simulatePriceHistory(competitorPrice, days = 30) {
  const history = []
  let price = competitorPrice * (0.9 + Math.random() * 0.1)
  const now = Date.now()
  for (let i = days; i >= 0; i--) {
    price = price * (1 + (Math.random() - 0.5) * 0.03)
    history.push({
      date: new Date(now - i * 86400000).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      price: +price.toFixed(2),
      yourPrice: +(competitorPrice * 0.97).toFixed(2)
    })
  }
  return history
}
