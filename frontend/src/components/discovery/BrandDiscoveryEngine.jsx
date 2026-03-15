import { useState, useEffect } from 'react'
import { Search, Star, ThumbsUp, MapPin, TrendingUp, BarChart2, Eye, X, ExternalLink, ShoppingBag, AlertCircle, HelpCircle } from 'lucide-react'
import { SectionHeader, Spinner } from '../ui/Common'
import { useBrandDiscovery } from '../../hooks/useBrandDiscovery'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend } from 'recharts'

export default function BrandDiscoveryEngine({ userId }) {
  const { searchBrandsProduct, loading } = useBrandDiscovery(userId)
  const [query, setQuery] = useState('')
  const [result, setResult] = useState(null)
  const [selectedBrand, setSelectedBrand] = useState('All')
  const [previewProduct, setPreviewProduct] = useState(null)
  const [activeImage, setActiveImage] = useState('')
  const [error, setError] = useState(null)

  useEffect(() => {
    if (previewProduct) setActiveImage(previewProduct.product_image)
  }, [previewProduct])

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
      const res = await searchBrandsProduct(query)
      if (!res) throw new Error('Failed to discover brands')
      setResult(res)
      setSelectedBrand('All')
    } catch (err) {
      console.error("Brand Discovery error:", err)
      setError(err.message || 'Something went wrong.')
    }
  }

  const filteredProducts = result?.all_products?.filter(p => selectedBrand === 'All' || p.brand_name === selectedBrand) || []

  // Metrics for charts
  const avgPrices = result?.brands_detected?.map(brand => {
    const products = result.all_products.filter(p => p.brand_name === brand);
    const avg = products.reduce((acc, p) => acc + p.price, 0) / (products.length || 1);
    return { name: brand, price: Math.round(avg) };
  }) || [];

  const platformCount = result?.all_products?.reduce((acc, p) => {
    acc[p.platform] = (acc[p.platform] || 0) + 1;
    return acc;
  }, {});

  const platformData = platformCount ? Object.keys(platformCount).map(k => ({ name: k, count: platformCount[k] })) : [];

  const aggregateSentiment = result?.all_products?.reduce((acc, p) => {
    acc.pos += p.review_sentiment_positive;
    acc.neg += p.review_sentiment_negative;
    return acc;
  }, { pos: 0, neg: 0 });

  const sentimentData = aggregateSentiment ? [
    { name: 'Positive', value: aggregateSentiment.pos },
    { name: 'Negative', value: aggregateSentiment.neg }
  ] : [];

  return (
    <div className="space-y-6">
      <SectionHeader title="Smart Product Brand Discovery" subtitle="Discover top brands and the 10 best products in India using AI Efficiency Scores." />

      <form onSubmit={handleSearch} className="flex gap-3">
        <input 
          className="input flex-1 py-3 text-lg" 
          placeholder="e.g. running shoes, pants, wireless earbuds..." 
          value={query} 
          onChange={e => setQuery(e.target.value)} 
        />
        <button type="submit" className="btn-primary flex items-center gap-2 px-6" disabled={loading || !query.trim()}>
          {loading ? 'Searching...' : <><MapPin size={18} /> Discover India</>}
        </button>
      </form>

      {loading && (
        <div className="card h-64 flex flex-col items-center justify-center space-y-4">
          <Spinner />
          <p className="text-sm text-gray-400 animate-pulse">Analyzing Indian marketplaces & top brands...</p>
        </div>
      )}

      {error && !loading && (
        <div className="card border-red-500/30 flex items-center gap-3 py-10 justify-center">
          <AlertCircle className="text-red-400" size={24} />
          <div>
            <p className="text-white font-medium">Discovery Failed</p>
            <p className="text-xs text-red-400">{error}</p>
          </div>
        </div>
      )}

      {!result && !loading && !error && (
        <div className="card h-64 flex flex-col items-center justify-center opacity-80 text-center">
          <div className="p-4 bg-brand-500/10 rounded-full mb-4">
            <MapPin size={40} className="text-brand-400" />
          </div>
          <h3 className="text-white font-medium mb-1">Discover Top Brands in India</h3>
          <p className="text-gray-400 text-sm max-w-xs px-4">Enter a product name to explore top-tier recommended products and brand analytics.</p>
        </div>
      )}

      {result && !loading && (
        <div className="space-y-6 animate-fade-in">
          {/* Brand Filter */}
          <div className="card">
            <h3 className="text-sm font-medium text-white mb-3">Detected Brands in India</h3>
            <div className="flex flex-wrap gap-2">
              <button 
                onClick={() => setSelectedBrand('All')}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${selectedBrand === 'All' ? 'bg-brand-500 text-white' : 'bg-surface-700 text-gray-300 hover:bg-surface-600'}`}
              >
                All Brands ({result.all_products.length})
              </button>
              {result.brands_detected.map(brand => (
                <button 
                  key={brand}
                  onClick={() => setSelectedBrand(brand)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${selectedBrand === brand ? 'bg-brand-500 text-white' : 'bg-surface-700 text-gray-300 hover:bg-surface-600'}`}
                >
                  {brand}
                </button>
              ))}
            </div>
          </div>

          {/* Top 10 Recommended */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2"><TrendingUp size={20} className="text-brand-500"/> Top 10 Recommended Products</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {result.top_products.map((p, idx) => (
                <div key={idx} className="card bg-surface-800 border-surface-600 hover:border-brand-500/50 transition-colors flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-xs font-bold text-brand-400 bg-brand-500/10 px-2 py-0.5 rounded">#{idx+1}</span>
                      <span className="text-xs text-gray-400">{p.platform}</span>
                    </div>
                    <h4 className="text-sm font-medium text-white mb-1 line-clamp-2">{p.product_name}</h4>
                    <p className="text-xs text-gray-400 mb-2">{p.brand_name}</p>
                  </div>
                  <div>
                    <div className="text-lg font-bold text-white mb-2">{formatPrice(p.price)}</div>
                    <div className="flex items-center gap-1 text-xs text-yellow-400 mb-1">
                      <Star size={12} fill="currentColor" /> {p.rating} <span className="text-gray-500 ml-1">({p.number_of_reviews})</span>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-green-400 mb-3">
                      <ThumbsUp size={12} /> {p.review_sentiment_positive}% Positive
                    </div>
                    <div className="w-full bg-surface-700 rounded-full h-1.5 mb-1">
                      <div className="bg-brand-500 h-1.5 rounded-full" style={{ width: `${Math.min(100, p.efficiency_score)}%` }}></div>
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <p className="text-[10px] text-gray-400">Score: {p.efficiency_score}</p>
                      <button 
                        onClick={() => setPreviewProduct(p)}
                        className="btn-secondary py-1 px-3 text-xs flex items-center gap-1"
                      >
                        <Eye size={12}/> Preview
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Analytics Visuals */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="card">
              <h3 className="text-sm font-medium text-white mb-4">Avg Price by Brand</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={avgPrices}>
                  <XAxis dataKey="name" stroke="#9ca3af" fontSize={10} angle={-45} textAnchor="end" height={50} />
                  <YAxis stroke="#9ca3af" fontSize={10} tickFormatter={v => `₹${v}`} />
                  <Tooltip cursor={{ fill: '#ffffff10' }} contentStyle={{ background: '#1a1f35', border: '1px solid #222840' }} />
                  <Bar dataKey="price" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="card">
              <h3 className="text-sm font-medium text-white mb-4">Sentiment Distribution</h3>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={sentimentData} cx="50%" cy="50%" innerRadius={50} outerRadius={70} dataKey="value" paddingAngle={5}>
                    <Cell fill="#22c55e" />
                    <Cell fill="#ef4444" />
                  </Pie>
                  <Tooltip contentStyle={{ background: '#1a1f35', border: '1px solid #222840' }} />
                  <Legend iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="card">
              <h3 className="text-sm font-medium text-white mb-4">Platform Presence</h3>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={platformData} cx="50%" cy="50%" outerRadius={70} dataKey="count">
                    {platformData.map((d,i) => <Cell key={i} fill={['#f59e0b', '#3b82f6', '#ec4899', '#10b981'][i%4]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#1a1f35', border: '1px solid #222840' }} />
                  <Legend iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Comparison Table */}
          <div className="card">
            <h3 className="text-sm font-medium text-white mb-4 flex items-center gap-2"><BarChart2 size={16}/> Product Comparison Matrix</h3>
            <div className="overflow-x-auto max-h-96">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-surface-800 shadow-md">
                  <tr className="text-gray-400 border-b border-surface-600">
                    <th className="pb-3 px-2 font-medium">Brand</th>
                    <th className="pb-3 px-2 font-medium">Product Name</th>
                    <th className="pb-3 px-2 font-medium">Platform</th>
                    <th className="pb-3 px-2 font-medium">Price</th>
                    <th className="pb-3 px-2 font-medium">Rating</th>
                    <th className="pb-3 px-2 font-medium">Pos. Rev.</th>
                    <th className="pb-3 px-2 font-medium text-right">Effic. Score</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map((p, i) => (
                    <tr key={i} className="border-b border-surface-600/50 last:border-0 hover:bg-surface-700/30">
                      <td className="py-3 px-2 text-white font-medium">{p.brand_name}</td>
                      <td className="py-3 px-2 text-gray-300 w-1/3 truncate max-w-[200px]" title={p.product_name}>{p.product_name}</td>
                      <td className="py-3 px-2 text-gray-400">{p.platform}</td>
                      <td className="py-3 px-2 text-white">{formatPrice(p.price)}</td>
                      <td className="py-3 px-2 text-yellow-400">{p.rating}⭐</td>
                      <td className="py-3 px-2 text-green-400">{p.review_sentiment_positive}%</td>
                      <td className="py-3 px-2 text-brand-400 text-right font-bold">{p.efficiency_score}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* Product Preview Modal */}
      {previewProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-surface-800 border border-surface-600 rounded-xl max-w-2xl w-full flex flex-col overflow-hidden shadow-2xl relative">
            <button 
              onClick={() => setPreviewProduct(null)} 
              className="absolute top-4 right-4 p-2 bg-black/30 hover:bg-black/50 rounded-full text-white transition-colors z-10"
            >
              <X size={20} />
            </button>
            <div className="md:flex h-full">
              {/* Image Section */}
              <div className="md:w-2/5 flex flex-col items-center justify-center relative bg-surface-900 border-r border-surface-700">
                <div className="flex-1 flex items-center justify-center p-4">
                  {activeImage || previewProduct.product_image ? (
                    <img src={activeImage || previewProduct.product_image} alt={previewProduct.product_name} className="max-w-full max-h-[300px] object-contain" />
                  ) : (
                    <div className="flex flex-col items-center justify-center p-10 text-gray-500 text-center space-y-2">
                       <HelpCircle size={48} className="opacity-20" />
                       <span className="text-xs">Image unavailable</span>
                    </div>
                  )}
                </div>
                {previewProduct.image_gallery && previewProduct.image_gallery.length > 0 && (
                  <div className="flex gap-2 p-4 bg-black/20 w-full overflow-x-auto no-scrollbar">
                    {previewProduct.image_gallery.map((img, idx) => (
                      <button 
                        key={idx} 
                        onClick={() => setActiveImage(img)}
                        className={`w-12 h-12 flex-shrink-0 rounded border-2 transition-all ${(activeImage || previewProduct.product_image) === img ? 'border-brand-500 bg-white' : 'border-transparent bg-surface-700'}`}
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
                  {previewProduct.brand_name}
                </span>
                <h2 className="text-xl font-bold text-white mb-2 leading-tight">
                  {previewProduct.product_name}
                </h2>
                
                <div className="flex items-end gap-3 mb-4">
                  <div className="text-3xl font-bold text-white">{formatPrice(previewProduct.price)}</div>
                  {previewProduct.discount_price && previewProduct.discount_price !== previewProduct.price && (
                    <div className="text-sm text-gray-400 line-through mb-1">{formatPrice(previewProduct.discount_price)}</div>
                  )}
                </div>

                <div className="flex flex-wrap gap-4 mb-5 border-b border-surface-600 pb-5">
                  <div className="flex items-center gap-1.5 text-sm text-yellow-400">
                    <Star size={16} fill="currentColor" /> 
                    <span className="font-bold">{previewProduct.rating}</span> 
                    <span className="text-gray-400 text-xs">({previewProduct.number_of_reviews} reviews)</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-sm text-green-400">
                    <ThumbsUp size={16} /> 
                    <span className="font-bold">{previewProduct.review_sentiment_positive}%</span> 
                    <span className="text-gray-400 text-xs">Positive</span>
                  </div>
                </div>

                <div className="mb-6 flex-1">
                  <p className="text-sm text-gray-300 leading-relaxed mb-4">
                    {previewProduct.description || "Official product analysis derived from cross-platform insights. Highly recommended based on efficiency scoring."}
                  </p>
                  <p className="text-xs text-gray-400 flex items-center gap-1">
                    <TrendingUp size={14} className="text-brand-400"/> Product Efficiency Score: <span className="text-white font-bold">{previewProduct.efficiency_score}</span>
                  </p>
                </div>

                <div className="space-y-4 mt-auto border-t border-surface-600 pt-5">
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Available Purchase Options</p>
                  <div className="grid grid-cols-2 gap-2">
                    <a 
                      href={previewProduct.product_url} 
                      target="_blank" 
                      rel="noreferrer"
                      className="flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition-all bg-brand-500 text-white hover:bg-brand-600"
                    >
                      <ShoppingBag size={14}/> Buy on {previewProduct.platform}
                      <span className="ml-auto opacity-70 font-normal">{formatPrice(previewProduct.price)}</span>
                    </a>

                    {/* Simulating other platform options for brand discovery as well */}
                    {['Amazon', 'Flipkart', 'Myntra', 'Meesho'].filter(p => p !== previewProduct.platform).slice(0, 1).map(plt => (
                      <a 
                        key={plt}
                        href={`https://www.${plt.toLowerCase()}.com/search?q=${encodeURIComponent(previewProduct.product_name)}`} 
                        target="_blank" 
                        rel="noreferrer"
                        className="flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold bg-surface-700 text-gray-300 hover:bg-surface-600 border border-surface-600"
                      >
                        <ShoppingBag size={14}/> Check {plt}
                      </a>
                    ))}
                    
                    <a 
                      href={previewProduct.official_product_url || '#'} 
                      target="_blank" 
                      rel="noreferrer"
                      className="col-span-2 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-medium bg-surface-900 border border-surface-600 text-gray-400 hover:text-white transition-colors"
                    >
                      <ExternalLink size={14}/> Official Brand Store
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
