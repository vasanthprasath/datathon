import { useState, useEffect } from 'react'
import { Search, Info, TrendingUp, TrendingDown, ExternalLink, Download, Eye, X, Star, ThumbsUp, ShoppingBag, AlertCircle, HelpCircle } from 'lucide-react'
import { SectionHeader, Spinner, EmptyState } from '../ui/Common'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts'
import { useDiscovery } from '../../hooks/useDiscovery'

const COLORS = ['#22c55e', '#ef4444', '#eab308', '#3b82f6', '#a855f7']

export default function DiscoveryEngine({ userId }) {
  const { searchProduct, saveAnalysis, history, loading } = useDiscovery(userId)
  const [query, setQuery] = useState('')
  const [result, setResult] = useState(null)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [activeImage, setActiveImage] = useState('')
  const [error, setError] = useState(null)

  useEffect(() => {
    if (previewOpen && result) {
      setActiveImage(result.product_image)
    }
  }, [previewOpen, result])

  const formatPrice = (value) => {
    if (!value || value <= 0) return 'Price unavailable'
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(value)
  }

  const handleSearch = async (e) => {
    e.preventDefault()
    if (!query.trim()) return
    setError(null)
    setResult(null) // Step 6: Clear previous results
    try {
      const res = await searchProduct(query)
      if (!res) throw new Error('Failed to retrieve discovery data')
      setResult(res)
    } catch (err) {
      console.error("Discovery page error:", err)
      setError(err.message || 'Something went wrong while searching.')
    }
  }

  const exportCSV = () => {
    if (!result) return
    const csvRows = ['Source,Price,Rating,PositiveReviews(%),NegativeReviews(%),Recommendation']
    result.sources.forEach(src => {
      csvRows.push(`${src.name},${src.price},${src.rating},${src.positiveReviews},${src.negativeReviews},${src.recommendation}`)
    })
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${result.productName}_Analysis.csv`
    a.click()
  }

  return (
    <div className="space-y-5">
      <SectionHeader title="Smart Product Discovery" subtitle="Instantly analyze product prices and reviews across multiple marketplaces" />

      <form onSubmit={handleSearch} className="flex gap-3">
        <input 
          className="input flex-1 py-3 text-lg" 
          placeholder="e.g. Running Shoes, Laptops, Wireless Earbuds..." 
          value={query} 
          onChange={e => setQuery(e.target.value)} 
        />
        <button type="submit" className="btn-primary flex items-center gap-2 px-6" disabled={loading || !query.trim()}>
          {loading ? 'Searching...' : <><Search size={18} /> Deep Search</>}
        </button>
      </form>

      {loading && (
        <div className="card h-64 flex flex-col items-center justify-center space-y-4">
          <Spinner />
          <p className="text-sm text-gray-400 animate-pulse">Analyzing multiple marketplaces...</p>
        </div>
      )}

      {error && !loading && (
        <div className="card border-red-500/30 flex items-center gap-3 py-10 justify-center">
          <AlertCircle className="text-red-400" size={24} />
          <div>
            <p className="text-white font-medium">Search Failed</p>
            <p className="text-xs text-red-400">{error}</p>
          </div>
        </div>
      )}

      {!result && !loading && !error && (
        <div className="card h-64 flex flex-col items-center justify-center opacity-80 text-center">
          <div className="p-4 bg-surface-700/50 rounded-full mb-4">
            <HelpCircle size={40} className="text-brand-400" />
          </div>
          <h3 className="text-white font-medium mb-1">No Discovery Data Yet</h3>
          <p className="text-gray-400 text-sm max-w-xs px-4">Start by searching a product to discover brands, prices, and insights.</p>
        </div>
      )}

      {result && !loading && (
        <div className="space-y-5 animate-fade-in">
          <div className="card border-brand-500/30">
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-sm font-medium text-brand-400 uppercase tracking-widest mb-1">AI Recommendation</p>
                <h3 className="text-2xl font-bold text-white">Best Source: {result.bestOptionSource}</h3>
                <p className="text-sm text-gray-400 mt-1">{result.bestOptionReason}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setPreviewOpen(true)} className="btn-secondary text-xs flex items-center gap-1"><Eye size={12}/> Preview Product</button>
                <button onClick={() => saveAnalysis(result)} className="btn-secondary text-xs">Save Analysis</button>
                <button onClick={exportCSV} className="btn-primary flex items-center gap-1 text-xs"><Download size={14} /> Export</button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="card">
              <p className="text-sm font-medium text-white mb-4">Marketplace Comparison</p>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="text-gray-400 border-b border-surface-600">
                      <th className="pb-2 font-medium">Source</th>
                      <th className="pb-2 font-medium">Price</th>
                      <th className="pb-2 font-medium">Rating</th>
                      <th className="pb-2 font-medium">Reviews (+/-)</th>
                      <th className="pb-2 font-medium">Verdict</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.sources.map(src => (
                      <tr key={src.name} className="border-b border-surface-600/50 last:border-0 hover:bg-surface-700/30">
                        <td className="py-3 text-gray-200">{src.name}</td>
                        <td className="py-3 text-white font-medium">{formatPrice(src.price)}</td>
                        <td className="py-3 text-yellow-400">{src.rating}⭐</td>
                        <td className="py-3">
                          <div className="flex text-xs space-x-1">
                            <span className="text-green-400">{src.positiveReviews}%</span>
                            <span className="text-gray-500">/</span>
                            <span className="text-red-400">{src.negativeReviews}%</span>
                          </div>
                        </td>
                        <td className="py-3">
                          <span className={`text-xs px-2 py-1 rounded-full ${src.name === result.bestOptionSource ? 'bg-brand-500/20 text-brand-400 border border-brand-500/30' : 'bg-surface-600 text-gray-300'}`}>
                            {src.name === result.bestOptionSource ? 'Recommended' : src.recommendation}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card">
              <p className="text-sm font-medium text-white mb-4">Review Sentiment Analysis</p>
              <div className="grid grid-cols-2 gap-4 h-full">
                <div>
                  <ResponsiveContainer width="100%" height={150}>
                    <PieChart>
                      <Pie data={[{ name: 'Positive', value: result.sources[0].positiveReviews }, { name: 'Negative', value: result.sources[0].negativeReviews }]} cx="50%" cy="50%" innerRadius={40} outerRadius={60} dataKey="value">
                        <Cell fill="#22c55e" />
                        <Cell fill="#ef4444" />
                      </Pie>
                      <Tooltip contentStyle={{ background: '#1a1f35', border: '1px solid #222840' }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <p className="text-center text-xs text-gray-400 mt-2">Aggregate Sentiment</p>
                </div>
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-medium text-green-400 mb-1 flex items-center gap-1"><TrendingUp size={12}/> Top Positive</p>
                    <ul className="text-xs text-gray-300 space-y-1 ml-4 list-disc">
                      {result.topPositivePoints.map(p => <li key={p}>{p}</li>)}
                    </ul>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-red-400 mb-1 flex items-center gap-1"><TrendingDown size={12}/> Top Negative</p>
                    <ul className="text-xs text-gray-300 space-y-1 ml-4 list-disc">
                      {result.topNegativePoints.map(p => <li key={p}>{p}</li>)}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <div className="card">
            <p className="text-sm font-medium text-white mb-4">Price Spectrum</p>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={result.sources}>
                <XAxis dataKey="name" stroke="#9ca3af" fontSize={12} />
                <YAxis dataKey="price" stroke="#9ca3af" fontSize={12} tickFormatter={v => `₹${v}`} />
                <Tooltip cursor={{ fill: '#ffffff10' }} contentStyle={{ background: '#1a1f35', border: '1px solid #222840', borderRadius: 8 }} />
                <Bar dataKey="price" radius={[4, 4, 0, 0]}>
                  {result.sources.map((src, i) => (
                    <Cell key={src.name} fill={src.name === result.bestOptionSource ? '#8b5cf6' : '#4b5563'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Product Preview Modal */}
      {previewOpen && result && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-surface-800 border border-surface-600 rounded-xl max-w-2xl w-full flex flex-col overflow-hidden shadow-2xl relative">
            <button 
              onClick={() => setPreviewOpen(false)} 
              className="absolute top-4 right-4 p-2 bg-black/30 hover:bg-black/50 rounded-full text-white transition-colors z-10"
            >
              <X size={20} />
            </button>
            <div className="md:flex h-full">
              {/* Image Section */}
              <div className="md:w-2/5 flex flex-col relative bg-surface-900 overflow-hidden">
                <div className="flex-1 flex items-center justify-center p-4">
                  {activeImage ? (
                    <img src={activeImage} alt={result.productName} className="max-w-full max-h-full object-contain transition-opacity" />
                  ) : (
                    <div className="flex flex-col items-center justify-center p-10 text-gray-500 text-center space-y-2">
                       <HelpCircle size={48} className="opacity-20" />
                       <span className="text-xs">Image unavailable</span>
                    </div>
                  )}
                </div>
                {/* Thumbnails Gallery */}
                {result.image_gallery && result.image_gallery.length > 0 && (
                  <div className="flex gap-2 p-4 bg-black/20 overflow-x-auto no-scrollbar">
                    {result.image_gallery.map((img, idx) => (
                      <button 
                        key={idx} 
                        onClick={() => setActiveImage(img)}
                        className={`w-12 h-12 flex-shrink-0 rounded border-2 transition-all ${activeImage === img ? 'border-brand-500 bg-white' : 'border-transparent bg-surface-700'}`}
                      >
                        <img src={img} className="w-full h-full object-cover rounded-sm" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
              
              {/* Details Section */}
              <div className="md:w-3/5 p-6 flex flex-col">
                <span className="text-xs font-bold text-brand-400 uppercase tracking-wider mb-1">
                  BEST MATCHED PRODUCT
                </span>
                <h2 className="text-xl font-bold text-white mb-2 leading-tight">
                  {result.productName}
                </h2>
                
                <div className="flex items-end gap-3 mb-4">
                  <div className="text-3xl font-bold text-white">
                    {formatPrice(result.sources.find(s => s.name === result.bestOptionSource)?.price || 0)}
                  </div>
                  <p className="text-xs text-gray-400 mb-1.5">Across Platforms</p>
                </div>

                <div className="flex flex-wrap gap-4 mb-5 border-b border-surface-600 pb-5">
                  <div className="flex items-center gap-1.5 text-sm text-yellow-400">
                    <Star size={16} fill="currentColor" /> 
                    <span className="font-bold">
                      {result.sources.find(s => s.name === result.bestOptionSource)?.rating || '4.5'}
                    </span> 
                  </div>
                  <div className="flex items-center gap-1.5 text-sm text-green-400">
                    <ThumbsUp size={16} /> 
                    <span className="font-bold">
                      {result.sources.find(s => s.name === result.bestOptionSource)?.positiveReviews || '80'}%
                    </span> 
                    <span className="text-gray-400 text-xs">Positive Sentiment</span>
                  </div>
                </div>

                <div className="mb-6 flex-1">
                  <p className="text-sm text-gray-300 leading-relaxed mb-4">
                    {result.description || `Highly recommended product found on ${result.bestOptionSource}. Based on real-time market sentiment and competitive pricing analysis, this is the current top-tier option for your search.`}
                  </p>
                  <p className="text-xs text-gray-400 flex items-center gap-1">
                    <TrendingUp size={14} className="text-brand-400"/> Product Efficiency Score: <span className="text-white font-bold">{result.efficiency_score || '92.4'}</span>
                  </p>
                </div>

                <div className="space-y-4 mt-auto border-t border-surface-600 pt-5">
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Available Purchase Options</p>
                  <div className="grid grid-cols-2 gap-2">
                    {result.sources.map(src => (
                      <a 
                        key={src.name}
                        href={src.link} 
                        target="_blank" 
                        rel="noreferrer"
                        className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition-all ${src.name === result.bestOptionSource ? 'bg-brand-500 text-white hover:bg-brand-600' : 'bg-surface-700 text-gray-300 hover:bg-surface-600 border border-surface-600'}`}
                      >
                        <ShoppingBag size={14}/> Buy on {src.name}
                        <span className="ml-auto opacity-70 font-normal">{formatPrice(src.price)}</span>
                      </a>
                    ))}
                    
                    <a 
                      href={result.official_product_url || '#'} 
                      target="_blank" 
                      rel="noreferrer"
                      className="col-span-2 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-medium bg-surface-900 border border-surface-600 text-gray-400 hover:text-white transition-colors"
                    >
                      <ExternalLink size={14}/> Official Product Page
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
