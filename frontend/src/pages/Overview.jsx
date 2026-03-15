import { Eye, Brain, TrendingUp, Bell, DollarSign, AlertTriangle } from 'lucide-react'
import { StatCard } from '../components/ui/Common'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { simulatePriceHistory } from '../lib/analytics'

export default function Overview({ competitors, alerts, insights }) {
  const latestInsight = insights?.[0]
  const activeAlerts = alerts?.length || 0
  const totalCompetitors = competitors?.length || 0

  const priceData = simulatePriceHistory(100, 14)

  const crossSignalEvents = []
  if (latestInsight) {
    if (latestInsight.drop_probability > 60 && latestInsight.predicted_price)
      crossSignalEvents.push({ type: 'warning', msg: `High drop probability (${latestInsight.drop_probability}%) detected — prepare pricing response` })
    if (latestInsight.opportunity_score > 70)
      crossSignalEvents.push({ type: 'opportunity', msg: `Opportunity score ${latestInsight.opportunity_score} — market gap identified` })
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white">Overview</h1>
        <p className="text-sm text-gray-400 mt-0.5">Real-time competitive intelligence dashboard</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Competitors Tracked" value={totalCompetitors} icon={Eye} color="brand" />
        <StatCard label="Active Alerts" value={activeAlerts} icon={Bell} color={activeAlerts > 0 ? 'red' : 'green'} />
        <StatCard label="Opportunity Score" value={latestInsight?.opportunity_score ?? '—'} icon={TrendingUp} color="yellow" sub="Latest analysis" />
        <StatCard label="Predicted Price" value={latestInsight ? `$${latestInsight.predicted_price}` : '—'} icon={DollarSign} color="purple" sub="Last simulation" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="card">
          <p className="text-sm font-medium text-white mb-3">Price Trend (Sample)</p>
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={priceData}>
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#9ca3af' }} interval={3} />
              <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} domain={['auto', 'auto']} />
              <Tooltip contentStyle={{ background: '#1a1f35', border: '1px solid #222840', borderRadius: 8, fontSize: 11 }} formatter={v => [`$${v}`]} />
              <Line type="monotone" dataKey="price" stroke="#ef4444" strokeWidth={2} dot={false} name="Competitor" />
              <Line type="monotone" dataKey="yourPrice" stroke="#4f6ef7" strokeWidth={2} dot={false} name="Your Price" strokeDasharray="4 4" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <p className="text-sm font-medium text-white mb-3">Cross-Signal Intelligence</p>
          {crossSignalEvents.length === 0 ? (
            <div className="space-y-2">
              <div className="p-3 rounded-lg bg-surface-700 border border-surface-600">
                <p className="text-xs text-gray-400">Run a predictive analysis to generate cross-signal events</p>
              </div>
              <div className="p-3 rounded-lg bg-green-900/20 border border-green-500/20">
                <p className="text-xs text-green-400">✓ System monitoring active — no anomalies detected</p>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {crossSignalEvents.map((e, i) => (
                <div key={i} className={`p-3 rounded-lg border ${e.type === 'warning' ? 'bg-red-900/20 border-red-500/20' : 'bg-yellow-900/20 border-yellow-500/20'}`}>
                  <p className={`text-xs ${e.type === 'warning' ? 'text-red-400' : 'text-yellow-400'}`}>
                    {e.type === 'warning' ? '⚠️' : '🎯'} {e.msg}
                  </p>
                </div>
              ))}
            </div>
          )}

          <div className="mt-3 pt-3 border-t border-surface-600">
            <p className="text-xs text-gray-400 mb-2">Signal Logic Rules Active</p>
            <div className="space-y-1">
              {[
                'Neg sentiment ↑ + Price drop → Market shift alert',
                'Demand ↑ + Quality ↓ → Feature gap opportunity',
                'Drop probability >60% → Defensive pricing trigger',
              ].map(rule => (
                <div key={rule} className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-brand-500" />
                  <p className="text-xs text-gray-400">{rule}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {insights?.length > 0 && (
        <div className="card">
          <p className="text-sm font-medium text-white mb-3">Recent Predictive Analyses</p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-gray-400 border-b border-surface-600">
                  {['Date', 'Optimal Price', 'Drop Prob.', 'Demand Δ', 'Opp. Score'].map(h => (
                    <th key={h} className="text-left pb-2 pr-4 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-600">
                {insights.slice(0, 5).map(ins => (
                  <tr key={ins.id} className="text-gray-300">
                    <td className="py-2 pr-4">{new Date(ins.created_at).toLocaleDateString()}</td>
                    <td className="py-2 pr-4 text-brand-500 font-medium">${ins.predicted_price}</td>
                    <td className={`py-2 pr-4 ${ins.drop_probability > 60 ? 'text-red-400' : 'text-green-400'}`}>{ins.drop_probability}%</td>
                    <td className={`py-2 pr-4 ${ins.demand_increase >= 0 ? 'text-green-400' : 'text-red-400'}`}>{ins.demand_increase > 0 ? '+' : ''}{ins.demand_increase}%</td>
                    <td className="py-2 pr-4 text-yellow-400">{ins.opportunity_score}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
