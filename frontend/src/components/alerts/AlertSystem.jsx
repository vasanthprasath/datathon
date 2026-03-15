import { useState } from 'react'
import { Bell, X, Settings, AlertTriangle, TrendingDown, Package } from 'lucide-react'
import { SectionHeader, EmptyState } from '../ui/Common'
import { db } from '../../lib/firebase'
import { collection, addDoc, doc, setDoc, serverTimestamp } from 'firebase/firestore'
import toast from 'react-hot-toast'

const SEVERITY_STYLES = {
  high:   { badge: 'badge-red',    icon: AlertTriangle, color: 'text-red-400',    border: 'border-red-500/30' },
  medium: { badge: 'badge-yellow', icon: TrendingDown,  color: 'text-yellow-400', border: 'border-yellow-500/30' },
  low:    { badge: 'badge-blue',   icon: Package,       color: 'text-blue-400',   border: 'border-blue-500/30' },
}

export default function AlertSystem({ alerts, onDismiss, userId }) {
  const [thresholds, setThresholds] = useState({ priceDropPct: '', negSentimentPct: '' })
  const [testMsg, setTestMsg] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSaveThresholds = async () => {
    if (!thresholds.priceDropPct || !thresholds.negSentimentPct) {
      toast.error('Enter both threshold values')
      return
    }
    setSaving(true)
    try {
      await setDoc(doc(db, 'alert_thresholds', userId), {
        user_id: userId,
        price_drop_pct: parseFloat(thresholds.priceDropPct),
        neg_sentiment_pct: parseFloat(thresholds.negSentimentPct),
        updated_at: serverTimestamp()
      })
      toast.success('Alert thresholds saved')
    } catch (err) {
      console.error(err)
      toast.error('Failed to save thresholds')
    }
    setSaving(false)
  }

  const handleTestAlert = async () => {
    if (!testMsg.trim()) return
    setSaving(true)
    try {
      await addDoc(collection(db, 'market_alerts'), {
        user_id: userId,
        type: 'manual_test',
        message: testMsg,
        severity: 'medium',
        dismissed: false,
        created_at: serverTimestamp()
      })
      toast.success('Test alert created')
      setTestMsg('')
    } catch (error) {
       console.error(error)
       toast.error('Failed to create alert')
    }
    setSaving(false)
  }

  return (
    <div className="space-y-5">
      <SectionHeader title="AI Market Alert System" subtitle="Real-time alerts for price drops, sentiment shifts, and product launches" />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="card">
          <div className="flex items-center gap-2 mb-3">
            <Settings size={14} className="text-brand-500" />
            <p className="text-sm font-medium text-white">Alert Thresholds</p>
          </div>
          <div className="space-y-3">
            <div>
              <label className="label">Price Drop Threshold (%)</label>
              <input
                className="input" type="number" step="0.1" placeholder="e.g. 5 (alert if competitor drops ≥5%)"
                value={thresholds.priceDropPct}
                onChange={e => setThresholds(p => ({ ...p, priceDropPct: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Negative Sentiment Threshold (%)</label>
              <input
                className="input" type="number" step="0.1" placeholder="e.g. 40 (alert if neg sentiment ≥40%)"
                value={thresholds.negSentimentPct}
                onChange={e => setThresholds(p => ({ ...p, negSentimentPct: e.target.value }))}
              />
            </div>
            <button className="btn-primary text-sm" onClick={handleSaveThresholds} disabled={saving}>
              {saving ? 'Saving…' : 'Save Thresholds'}
            </button>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-2 mb-3">
            <Bell size={14} className="text-brand-500" />
            <p className="text-sm font-medium text-white">Trigger Test Alert</p>
          </div>
          <div className="space-y-3">
            <div>
              <label className="label">Alert Message</label>
              <input
                className="input" placeholder="e.g. Competitor dropped price by 8%"
                value={testMsg}
                onChange={e => setTestMsg(e.target.value)}
              />
            </div>
            <button className="btn-primary text-sm" onClick={handleTestAlert} disabled={saving || !testMsg.trim()}>
              {saving ? 'Sending…' : 'Send Test Alert'}
            </button>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-medium text-white">Active Alerts</p>
          <span className="badge-red">{alerts.length} active</span>
        </div>

        {alerts.length === 0 ? (
          <EmptyState icon={Bell} message="No active alerts. System is monitoring…" />
        ) : (
          <div className="space-y-2">
            {alerts.map(alert => {
              const style = SEVERITY_STYLES[alert.severity] || SEVERITY_STYLES.medium
              const Icon = style.icon
              return (
                <div key={alert.id} className={`flex items-start gap-3 p-3 rounded-lg bg-surface-700 border ${style.border}`}>
                  <Icon size={16} className={`${style.color} flex-shrink-0 mt-0.5`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-200">{alert.message}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={style.badge}>{alert.severity}</span>
                      <span className="text-xs text-gray-500">
                        {new Date(alert.created_at).toLocaleString()}
                      </span>
                    </div>
                  </div>
                  <button onClick={() => onDismiss(alert.id)} className="text-gray-500 hover:text-gray-300 flex-shrink-0">
                    <X size={14} />
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
