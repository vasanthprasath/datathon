import { useState } from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, Legend } from 'recharts'
import { Play } from 'lucide-react'
import { SectionHeader } from '../ui/Common'
import { calcOptimalPrice, calcCompetitorDropProbability, calcExpectedDemandIncrease, simulatePriceHistory } from '../../lib/analytics'

export default function PriceSimulator() {
  const [params, setParams] = useState({
    productionCost: '', targetMargin: '', competitorPrice: '',
    sentimentScore: '', demandIndex: '', qualityRating: ''
  })
  const [result, setResult] = useState(null)
  const [errors, setErrors] = useState({})

  const fields = [
    { key: 'productionCost',  label: 'Production Cost ($)',      placeholder: '45.00' },
    { key: 'targetMargin',    label: 'Target Margin (%)',         placeholder: '35' },
    { key: 'competitorPrice', label: 'Competitor Price ($)',      placeholder: '99.99' },
    { key: 'sentimentScore',  label: 'Sentiment Score (0–1)',     placeholder: '0.65' },
    { key: 'demandIndex',     label: 'Demand Index (0–100)',      placeholder: '72' },
    { key: 'qualityRating',   label: 'Quality Rating (1–5)',      placeholder: '4.2' },
  ]

  const validate = () => {
    const errs = {}
    fields.forEach(({ key }) => { if (!params[key]) errs[key] = 'Required' })
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSimulate = () => {
    if (!validate()) return
    const p = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, parseFloat(v)]))
    const optimalPrice    = calcOptimalPrice(p)
    const dropProbability = calcCompetitorDropProbability(p)
    const demandIncrease  = calcExpectedDemandIncrease({ ...p, optimalPrice })
    const history         = simulatePriceHistory(p.competitorPrice, 30)
    setResult({ optimalPrice, dropProbability, demandIncrease, history, competitorPrice: p.competitorPrice })
  }

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Predictive Price Simulator"
        subtitle="Enter your parameters to simulate optimal pricing and market reactions"
      />

      <div className="card">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4">
          {fields.map(({ key, label, placeholder }) => (
            <div key={key}>
              <label className="label">{label}</label>
              <input
                className={`input ${errors[key] ? 'border-red-500' : ''}`}
                type="number" step="any" placeholder={placeholder}
                value={params[key]}
                onChange={e => { setParams(p => ({ ...p, [key]: e.target.value })); setErrors(p => ({ ...p, [key]: null })) }}
              />
            </div>
          ))}
        </div>
        <button className="btn-primary flex items-center gap-2" onClick={handleSimulate}>
          <Play size={14} /> Simulate
        </button>
      </div>

      {result && (
        <div className="space-y-5">
          <div className="grid grid-cols-3 gap-4">
            <div className="card text-center">
              <p className="text-xs text-gray-400 mb-1">Predicted Optimal Price</p>
              <p className="text-3xl font-bold text-brand-500">${result.optimalPrice}</p>
              <p className="text-xs text-gray-500 mt-1">vs competitor ${result.competitorPrice}</p>
            </div>
            <div className="card text-center">
              <p className="text-xs text-gray-400 mb-1">Competitor Drop Probability</p>
              <p className={`text-3xl font-bold ${result.dropProbability > 60 ? 'text-red-400' : 'text-green-400'}`}>
                {result.dropProbability}%
              </p>
              <p className="text-xs text-gray-500 mt-1">within 30 days</p>
            </div>
            <div className="card text-center">
              <p className="text-xs text-gray-400 mb-1">Predicted Demand Change</p>
              <p className={`text-3xl font-bold ${result.demandIncrease >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {result.demandIncrease > 0 ? '+' : ''}{result.demandIncrease}%
              </p>
              <p className="text-xs text-gray-500 mt-1">vs current baseline</p>
            </div>
          </div>

          <div className="card">
            <p className="text-sm font-medium text-white mb-4">Price Trend Simulation (30 days)</p>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={result.history}>
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#9ca3af' }} interval={4} />
                <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} domain={['auto', 'auto']} />
                <Tooltip contentStyle={{ background: '#1a1f35', border: '1px solid #222840', borderRadius: 8, fontSize: 11 }} formatter={v => [`$${v}`]} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <ReferenceLine y={result.optimalPrice} stroke="#4f6ef7" strokeDasharray="4 4" label={{ value: 'Your Price', fill: '#4f6ef7', fontSize: 10 }} />
                <Line type="monotone" dataKey="price" name="Competitor" stroke="#ef4444" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="yourPrice" name="Your Price" stroke="#4f6ef7" strokeWidth={2} dot={false} strokeDasharray="5 5" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  )
}
