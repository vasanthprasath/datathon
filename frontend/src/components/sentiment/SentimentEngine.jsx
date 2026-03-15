import { useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { Brain, Plus } from 'lucide-react'
import { SectionHeader, EmptyState } from '../ui/Common'
import { db } from '../../lib/firebase'
import { collection, addDoc, serverTimestamp } from 'firebase/firestore'
import toast from 'react-hot-toast'

// NLP sentiment analysis — runs client-side using keyword scoring
function analyzeSentiment(text) {
  const positive = ['great','excellent','love','amazing','perfect','best','fantastic','good','happy','satisfied','recommend','quality','fast','easy','wonderful']
  const negative = ['bad','terrible','awful','hate','worst','broken','slow','poor','disappointed','useless','defective','cheap','waste','horrible','frustrating']
  const words = text.toLowerCase().split(/\W+/)
  let pos = 0, neg = 0
  words.forEach(w => {
    if (positive.includes(w)) pos++
    if (negative.includes(w)) neg++
  })
  const total = pos + neg || 1
  const score = pos / total
  const label = score > 0.6 ? 'positive' : score < 0.4 ? 'negative' : 'neutral'
  return { score: +score.toFixed(2), label, pos, neg }
}

function extractComplaints(reviews) {
  const categories = {
    'Quality Issues': ['broken','defective','cheap','poor quality','flimsy','damaged'],
    'Shipping Delays': ['slow','late','delayed','shipping','delivery','weeks'],
    'Customer Service': ['support','service','response','help','rude','ignored'],
    'Price Concerns': ['expensive','overpriced','not worth','price','cost','money'],
    'Feature Gaps': ['missing','feature','wish','need','should have','lacks'],
  }
  const counts = {}
  reviews.forEach(r => {
    const text = r.text.toLowerCase()
    Object.entries(categories).forEach(([cat, keywords]) => {
      if (keywords.some(k => text.includes(k))) counts[cat] = (counts[cat] || 0) + 1
    })
  })
  return Object.entries(counts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
}

const SENTIMENT_COLORS = { positive: '#22c55e', neutral: '#eab308', negative: '#ef4444' }

export default function SentimentEngine({ userId }) {
  const [reviews, setReviews] = useState([])
  const [text, setText] = useState('')
  const [source, setSource] = useState('manual')
  const [competitor, setCompetitor] = useState('')
  const [saving, setSaving] = useState(false)

  const handleAnalyze = async () => {
    if (!text.trim()) return
    const result = analyzeSentiment(text)
    const review = { text, source, competitor, ...result, id: Date.now(), created_at: new Date().toISOString() }
    setReviews(prev => [review, ...prev])

    setSaving(true)
    try {
      await addDoc(collection(db, 'reviews'), {
        user_id: userId,
        text,
        source,
        competitor_name: competitor,
        sentiment_score: result.score,
        sentiment_label: result.label,
        created_at: serverTimestamp()
      })
      toast.success('Review analyzed & saved')
    } catch(error) {
      console.error(error)
      toast.error('Failed to save review')
    }
    setSaving(false)
    setText('')
  }

  const avgSentiment = reviews.length
    ? (reviews.reduce((s, r) => s + r.score, 0) / reviews.length).toFixed(2)
    : null

  const sentimentDist = ['positive', 'neutral', 'negative'].map(label => ({
    label,
    count: reviews.filter(r => r.label === label).length
  }))

  const complaints = extractComplaints(reviews)

  return (
    <div className="space-y-5">
      <SectionHeader title="Review Intelligence Engine" subtitle="NLP-powered sentiment analysis and complaint extraction" />

      <div className="card space-y-3">
        <p className="text-sm font-medium text-white">Analyze Review</p>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Competitor / Brand</label>
            <input className="input" placeholder="e.g. Nike" value={competitor} onChange={e => setCompetitor(e.target.value)} />
          </div>
          <div>
            <label className="label">Source</label>
            <select className="input" value={source} onChange={e => setSource(e.target.value)}>
              <option value="manual">Manual Entry</option>
              <option value="amazon">Amazon</option>
              <option value="google">Google Reviews</option>
              <option value="trustpilot">Trustpilot</option>
              <option value="reddit">Reddit</option>
            </select>
          </div>
        </div>
        <div>
          <label className="label">Review Text</label>
          <textarea
            className="input h-20 resize-none"
            placeholder="Paste or type a customer review…"
            value={text}
            onChange={e => setText(e.target.value)}
          />
        </div>
        <button className="btn-primary flex items-center gap-2 text-sm" onClick={handleAnalyze} disabled={saving || !text.trim()}>
          <Brain size={14} /> {saving ? 'Saving…' : 'Analyze Sentiment'}
        </button>
      </div>

      {reviews.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="card">
            <p className="text-sm font-medium text-white mb-3">Sentiment Distribution</p>
            <div className="flex items-center gap-4 mb-3">
              <div className="text-3xl font-bold text-white">{avgSentiment}</div>
              <div>
                <p className="text-xs text-gray-400">Avg Sentiment Score</p>
                <p className="text-xs text-gray-500">{reviews.length} reviews analyzed</p>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={120}>
              <BarChart data={sentimentDist}>
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#9ca3af' }} />
                <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} />
                <Tooltip contentStyle={{ background: '#1a1f35', border: '1px solid #222840', borderRadius: 8, fontSize: 11 }} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {sentimentDist.map(entry => (
                    <Cell key={entry.label} fill={SENTIMENT_COLORS[entry.label]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="card">
            <p className="text-sm font-medium text-white mb-3">Top Complaints by Frequency</p>
            {complaints.length === 0 ? (
              <EmptyState icon={Brain} message="No complaints detected yet" />
            ) : (
              <div className="space-y-2">
                {complaints.map((c, i) => (
                  <div key={c.name} className="flex items-center gap-3">
                    <span className="text-xs text-gray-500 w-4">{i + 1}</span>
                    <div className="flex-1">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-gray-300">{c.name}</span>
                        <span className="text-gray-400">{c.count}</span>
                      </div>
                      <div className="h-1.5 bg-surface-600 rounded-full">
                        <div
                          className="h-1.5 bg-red-500 rounded-full"
                          style={{ width: `${(c.count / reviews.length) * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {reviews.length > 0 && (
        <div className="card">
          <p className="text-sm font-medium text-white mb-3">Recent Reviews</p>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {reviews.map(r => (
              <div key={r.id} className="flex items-start gap-3 p-2 rounded-lg bg-surface-700">
                <span className={`mt-0.5 w-2 h-2 rounded-full flex-shrink-0 ${
                  r.label === 'positive' ? 'bg-green-400' : r.label === 'negative' ? 'bg-red-400' : 'bg-yellow-400'
                }`} />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-300 truncate">{r.text}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{r.source} · Score: {r.score}</p>
                </div>
                <span className={`text-xs px-1.5 py-0.5 rounded ${
                  r.label === 'positive' ? 'badge-green' : r.label === 'negative' ? 'badge-red' : 'badge-yellow'
                }`}>{r.label}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
