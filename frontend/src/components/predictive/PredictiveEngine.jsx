import { useState } from 'react'
import { TrendingUp, RefreshCw } from 'lucide-react'
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, Tooltip } from 'recharts'
import { SectionHeader } from '../ui/Common'
import {
  calcOptimalPrice,
  calcCompetitorDropProbability,
  calcExpectedDemandIncrease,
  calcOpportunityScore,
  generateRecommendations
} from '../../lib/analytics'

const FIELD_CONFIG = [
  { key: 'productionCost',  label: 'Production Cost ($)',       type: 'number', step: '0.01', placeholder: 'e.g. 45.00' },
  { key: 'targetMargin',    label: 'Target Profit Margin (%)',  type: 'number', step: '0.1',  placeholder: 'e.g. 35' },
  { key: 'competitorPrice', label: 'Competitor Price ($)',      type: 'number', step: '0.01', placeholder: 'e.g. 99.99' },
  { key: 'sentimentScore',  label: 'Review Sentiment (0–1)',    type: 'number', step: '0.01', placeholder: 'e.g. 0.65' },
  { key: 'demandIndex',     label: 'Demand Index (0–100)',      type: 'number', step: '1',    placeholder: 'e.g. 72' },
  { key: 'qualityRating',   label: 'Product Quality (1–5)',     type: 'number', step: '0.1',  placeholder: 'e.g. 4.2' },
]

const WEIGHT_CONFIG = [
  { key: 'w1', label: 'Neg Review Weight' },
  { key: 'w2', label: 'Price Change Weight' },
  { key: 'w3', label: 'Demand Trend Weight' },
]

const SIGNAL_CONFIG = [
  { key: 'negReviewFreq',  label: 'Neg Review Freq (%)',  placeholder: 'e.g. 30' },
  { key: 'priceChangePct', label: 'Price Change (%)',     placeholder: 'e.g. 5' },
  { key: 'demandTrend',    label: 'Demand Trend (0–100)', placeholder: 'e.g. 65' },
]

export default function PredictiveEngine({ onSave }) {
  const [params, setParams] = useState({})
  const [weights, setWeights] = useState({ w1: '', w2: '', w3: '' })
  const [signals, setSignals] = useState({})
  const [results, setResults] = useState(null)
  const [recs, setRecs] = useState([])
  const [errors, setErrors] = useState({})

  const validate = () => {
    const errs = {}
    FIELD_CONFIG.forEach(({ key, label }) => {
      if (!params[key] && params[key] !== 0) errs[key] = `${label} is required`
    })
    if (!weights.w1 || !weights.w2 || !weights.w3) errs.weights = 'All weights are required'
    SIGNAL_CONFIG.forEach(({ key }) => {
      if (!signals[key] && signals[key] !== 0) errs[key] = 'Required'
    })
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleRun = () => {
    if (!validate()) return

    const p = {
      productionCost:  parseFloat(params.productionCost),
      targetMargin:    parseFloat(params.targetMargin),
      competitorPrice: parseFloat(params.competitorPrice),
      sentimentScore:  parseFloat(params.sentimentScore),
      demandIndex:     parseFloat(params.demandIndex),
      qualityRating:   parseFloat(params.qualityRating),
    }

    const optimalPrice     = calcOptimalPrice(p)
    const dropProbability  = calcCompetitorDropProbability(p)
    const demandIncrease   = calcExpectedDemandIncrease({ ...p, optimalPrice })
    const opportunityScore = calcOpportunityScore({
      negReviewFreq:  parseFloat(signals.negReviewFreq),
      priceChangePct: parseFloat(signals.priceChangePct),
      demandTrend:    parseFloat(signals.demandTrend),
      w1: parseFloat(weights.w1),
      w2: parseFloat(weights.w2),
      w3: parseFloat(weights.w3),
    })

    const r = { optimalPrice, dropProbability, demandIncrease, opportunityScore }
    setResults(r)
    const recommendations = generateRecommendations({ ...p, ...r })
    setRecs(recommendations)
    onSave?.(p, r, recommendations)
  }

  const radarData = results ? [
    { subject: 'Price Opt',   value: Math.min(100, (results.optimalPrice / parseFloat(params.competitorPrice)) * 50) },
    { subject: 'Drop Risk',   value: results.dropProbability },
    { subject: 'Demand',      value: Math.max(0, Math.min(100, results.demandIncrease + 50)) },
    { subject: 'Opportunity', value: results.opportunityScore },
    { subject: 'Sentiment',   value: parseFloat(params.sentimentScore) * 100 },
    { subject: 'Quality',     value: parseFloat(params.qualityRating) * 20 },
  ] : []

  return (
    <div className="space-y-5">
      <SectionHeader title="Predictive Analytics Engine" subtitle="All predictions derived strictly from your input parameters" />

      <div className="card">
        <p className="text-sm font-medium text-white mb-3">Market Parameters</p>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {FIELD_CONFIG.map(({ key, label, type, step, placeholder }) => (
            <div key={key}>
              <label className="label">{label}</label>
              <input
                className={`input ${errors[key] ? 'border-red-500' : ''}`}
                type={type}
                step={step}
                placeholder={placeholder}
                value={params[key] || ''}
                onChange={e => { setParams(p => ({ ...p, [key]: e.target.value })); setErrors(p => ({ ...p, [key]: null })) }}
              />
              {errors[key] && <p className="text-xs text-red-400 mt-0.5">{errors[key]}</p>}
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="card">
          <p className="text-sm font-medium text-white mb-3">Opportunity Score Weights</p>
          {errors.weights && <p className="text-xs text-red-400 mb-2">{errors.weights}</p>}
          <div className="space-y-3">
            {WEIGHT_CONFIG.map(({ key, label }) => (
              <div key={key}>
                <div className="flex justify-between mb-1">
                  <label className="label mb-0">{label}</label>
                  <span className="text-xs text-brand-500">{weights[key] || '—'}</span>
                </div>
                <input
                  type="range" min="0" max="1" step="0.05"
                  className="w-full accent-brand-500"
                  value={weights[key] || 0}
                  onChange={e => setWeights(p => ({ ...p, [key]: e.target.value }))}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <p className="text-sm font-medium text-white mb-3">Market Signals</p>
          <div className="space-y-3">
            {SIGNAL_CONFIG.map(({ key, label, placeholder }) => (
              <div key={key}>
                <label className="label">{label}</label>
                <input
                  className={`input ${errors[key] ? 'border-red-500' : ''}`}
                  type="number" step="0.1" placeholder={placeholder}
                  value={signals[key] || ''}
                  onChange={e => { setSignals(p => ({ ...p, [key]: e.target.value })); setErrors(p => ({ ...p, [key]: null })) }}
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      <button className="btn-primary flex items-center gap-2" onClick={handleRun}>
        <RefreshCw size={14} /> Run Predictive Analysis
      </button>

      {results && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Optimal Price',       value: `$${results.optimalPrice}`,       color: 'text-brand-500' },
              { label: 'Drop Probability',    value: `${results.dropProbability}%`,    color: results.dropProbability > 60 ? 'text-red-400' : 'text-green-400' },
              { label: 'Demand Increase',     value: `${results.demandIncrease > 0 ? '+' : ''}${results.demandIncrease}%`, color: results.demandIncrease > 0 ? 'text-green-400' : 'text-red-400' },
              { label: 'Opportunity Score',   value: results.opportunityScore,         color: results.opportunityScore > 60 ? 'text-yellow-400' : 'text-gray-300' },
            ].map(({ label, value, color }) => (
              <div key={label} className="card text-center">
                <p className="text-xs text-gray-400 mb-1">{label}</p>
                <p className={`text-2xl font-bold ${color}`}>{value}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="card">
              <p className="text-sm font-medium text-white mb-3">Market Radar</p>
              <ResponsiveContainer width="100%" height={220}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#222840" />
                  <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: '#9ca3af' }} />
                  <Radar dataKey="value" stroke="#4f6ef7" fill="#4f6ef7" fillOpacity={0.25} />
                  <Tooltip contentStyle={{ background: '#1a1f35', border: '1px solid #222840', borderRadius: 8, fontSize: 11 }} />
                </RadarChart>
              </ResponsiveContainer>
            </div>

            <div className="card">
              <p className="text-sm font-medium text-white mb-3">AI Strategy Recommendations</p>
              {recs.length === 0 ? (
                <p className="text-xs text-gray-500">No recommendations generated</p>
              ) : (
                <div className="space-y-2 max-h-52 overflow-y-auto">
                  {recs.map((r, i) => (
                    <div key={i} className="flex items-start gap-2 p-2 rounded-lg bg-surface-700">
                      <span className="text-base">{r.icon}</span>
                      <p className="text-xs text-gray-300 leading-relaxed">{r.text}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
