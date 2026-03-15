import { useState, useCallback, useEffect } from 'react'
import { db } from '../lib/firebase'
import { collection, addDoc, serverTimestamp, getDocs, query, where, orderBy } from 'firebase/firestore'
import toast from 'react-hot-toast'

export function useDiscovery(userId) {
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(false)

  const fetchHistory = useCallback(async () => {
    if (!userId) return
    try {
      const q = query(
        collection(db, 'products_search'),
        where('user_id', '==', userId),
        orderBy('timestamp', 'desc')
      )
      const snap = await getDocs(q)
      setHistory(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })))
    } catch (err) {
      console.error(err)
    }
  }, [userId])

  useEffect(() => {
    fetchHistory()
  }, [fetchHistory])

  const searchProduct = useCallback(async (productName) => {
    setLoading(true)
    try {
      const response = await fetch('http://localhost:5000/api/scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: productName })
      });
      
      if (!response.ok) throw new Error('Failed to fetch from scraper service');
      
      const data = await response.json();
      
      // Transform backend response to match frontend expectations
      const sources = data.sources.map(src => ({
        name: src.platform_name,
        price: src.price,
        rating: src.rating,
        positiveReviews: src.positive_review_percentage,
        negativeReviews: src.negative_review_percentage,
        recommendation: data.recommendation?.best_source === src.platform_name ? 'Best Source' : 'Alternative',
        link: src.product_url,
        official_link: src.official_product_url,
        efficiency_score: src.efficiency_score,
        brand: src.brand || 'Generic'
      }));

      // Aggregate top points
      const topPos = Array.from(new Set(data.sources.flatMap(s => s.top_positive_keywords || [])));
      const topNeg = Array.from(new Set(data.sources.flatMap(s => s.top_negative_keywords || [])));

      setLoading(false);
      
      const bestSrc = data.sources.find(s => s.platform_name === data.recommendation?.best_source) || data.sources[0];

      return {
        productName: data.productName,
        sources: sources,
        bestOptionSource: data.recommendation?.best_source || 'Unknown',
        bestOptionReason: data.recommendation?.reason || '',
        topPositivePoints: topPos.slice(0, 5),
        topNegativePoints: topNeg.slice(0, 5),
        product_image: bestSrc.product_image || sources[0]?.product_image || '',
        image_gallery: bestSrc.image_gallery || sources[0]?.image_gallery || [],
        description: bestSrc.description || sources[0]?.description || '',
        official_product_url: bestSrc.official_product_url || sources[0]?.official_link || '',
        efficiency_score: bestSrc.efficiency_score || 'N/A'
      };
    } catch (err) {
      setLoading(false);
      console.error('Search failed:', err);
      toast.error('Could not retrieve real-time prices. Please try again later.');
      throw err;
    }
  }, [])

  const saveAnalysis = useCallback(async (analysis) => {
    if (!userId) return
    try {
      const docRef = await addDoc(collection(db, 'products_search'), {
        user_id: userId,
        productName: analysis.productName,
        sources: analysis.sources,
        bestOptionSource: analysis.bestOptionSource,
        bestOptionReason: analysis.bestOptionReason,
        topPositivePoints: analysis.topPositivePoints,
        topNegativePoints: analysis.topNegativePoints,
        timestamp: serverTimestamp()
      })
      toast.success('Analysis saved!')
      fetchHistory()
      return docRef.id
    } catch (err) {
      console.error(err)
      toast.error('Failed to save')
    }
  }, [userId, fetchHistory])

  return { searchProduct, saveAnalysis, history, loading }
}
