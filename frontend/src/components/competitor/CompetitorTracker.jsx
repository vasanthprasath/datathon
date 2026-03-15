import { useState } from 'react'
import { Plus, ExternalLink, TrendingDown, TrendingUp, Minus } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { SectionHeader, EmptyState, Spinner } from '../ui/Common'
import { simulatePriceHistory } from '../../lib/analytics'

function PriceTrend({ product }) {
  const history = product.price_history?.length
    ? product.price_history.map(h => ({
        date: new Date(h.recorded_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        price: h.price
      }))
    : simulatePriceHistory(product.current_price || 100, 14)

  const latest = history[history.length - 1]?.price || 0
  const prev = history[0]?.price || latest
  const change = ((latest - prev) / prev * 100).toFixed(1)
  const Icon = change > 0 ? TrendingUp : change < 0 ? TrendingDown : Minus
  const color = change > 0 ? 'text-red-400' : change < 0 ? 'text-green-400' : 'text-gray-400'

  return (
    <div className="card">
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="font-medium text-white text-sm">{product.name}</p>
          <p className="text-xs text-gray-400">{product.category || 'Product'}</p>
        </div>
        <div className="text-right">
          <p className="text-lg font-bold text-white">${latest.toFixed(2)}</p>
          <span className={`flex items-center gap-1 text-xs ${color}`}>
            <Icon size={12} /> {Math.abs(change)}%
          </span>
        </div>
      </div>
      <ResponsiveContainer width="100%" height={80}>
        <LineChart data={history}>
          <Line type="monotone" dataKey="price" stroke="#4f6ef7" strokeWidth={2} dot={false} />
          <Tooltip
            contentStyle={{ background: '#1a1f35', border: '1px solid #222840', borderRadius: 8, fontSize: 11 }}
            formatter={v => [`$${v}`, 'Price']}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

function AddCompetitorForm({ onAdd, onClose }) {
  const [form, setForm] = useState({ name: '', url: '', category: '' })
  const [price, setPrice] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name) return
    setSubmitting(true)
    await onAdd({ ...form, initialPrice: parseFloat(price) || null })
    setSubmitting(false)
    onClose()
  }

  return (
    <form onSubmit={handleSubmit} className="card space-y-3 mb-4">
      <p className="text-sm font-medium text-white">Add Competitor</p>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Brand / Name *</label>
          <input className="input" placeholder="e.g. Nike" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required />
        </div>
        <div>
          <label className="label">Category</label>
          <input className="input" placeholder="e.g. Footwear" value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))} />
        </div>
        <div>
          <label className="label">Product URL</label>
          <input className="input" placeholder="https://..." value={form.url} onChange={e => setForm(p => ({ ...p, url: e.target.value }))} />
        </div>
        <div>
          <label className="label">Current Price ($)</label>
          <input className="input" type="number" step="0.01" placeholder="99.99" value={price} onChange={e => setPrice(e.target.value)} />
        </div>
      </div>
      <div className="flex gap-2">
        <button type="submit" className="btn-primary" disabled={submitting}>{submitting ? 'Adding…' : 'Add Competitor'}</button>
        <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
      </div>
    </form>
  )
}

function PriceLogForm({ competitor, onLog }) {
  const [productName, setProductName] = useState('')
  const [price, setPrice] = useState('')
  const [availability, setAvailability] = useState('in_stock')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    await onLog(competitor.id, productName, parseFloat(price), availability)
    setSubmitting(false)
    setPrice('')
    setProductName('')
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2 items-end mt-3 pt-3 border-t border-surface-600">
      <div className="flex-1">
        <label className="label">Product</label>
        <input className="input" placeholder="Product name" value={productName} onChange={e => setProductName(e.target.value)} required />
      </div>
      <div className="w-28">
        <label className="label">Price ($)</label>
        <input className="input" type="number" step="0.01" placeholder="0.00" value={price} onChange={e => setPrice(e.target.value)} required />
      </div>
      <div className="w-32">
        <label className="label">Availability</label>
        <select className="input" value={availability} onChange={e => setAvailability(e.target.value)}>
          <option value="in_stock">In Stock</option>
          <option value="low_stock">Low Stock</option>
          <option value="out_of_stock">Out of Stock</option>
        </select>
      </div>
      <button type="submit" className="btn-primary" disabled={submitting}>Log</button>
    </form>
  )
}

export default function CompetitorTracker({ competitors, loading, onAdd, onLogPrice }) {
  const [showForm, setShowForm] = useState(false)

  const handleAdd = async (data) => {
    await onAdd(data)
    setShowForm(false)
  }

  return (
    <div>
      <SectionHeader
        title="Competitor Price Tracker"
        subtitle="Monitor real-time pricing and availability"
        action={
          <button className="btn-primary flex items-center gap-2 text-sm" onClick={() => setShowForm(v => !v)}>
            <Plus size={14} /> Add Competitor
          </button>
        }
      />

      {showForm && <AddCompetitorForm onAdd={handleAdd} onClose={() => setShowForm(false)} />}

      {loading ? <Spinner /> : competitors.length === 0 ? (
        <EmptyState icon={TrendingDown} message="No competitors tracked yet. Add one above." />
      ) : (
        <div className="space-y-4">
          {competitors.map(comp => (
            <div key={comp.id} className="card">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-brand-500/20 flex items-center justify-center text-brand-500 font-bold text-sm">
                    {comp.name[0].toUpperCase()}
                  </div>
                  <div>
                    <p className="font-medium text-white text-sm">{comp.name}</p>
                    <p className="text-xs text-gray-400">{comp.category || 'General'}</p>
                  </div>
                </div>
                {comp.url && (
                  <a href={comp.url} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-brand-500">
                    <ExternalLink size={14} />
                  </a>
                )}
              </div>

              {comp.products?.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {comp.products.map(p => <PriceTrend key={p.id} product={p} />)}
                </div>
              ) : (
                <p className="text-xs text-gray-500 italic">No products logged yet</p>
              )}

              <PriceLogForm competitor={comp} onLog={onLogPrice} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
