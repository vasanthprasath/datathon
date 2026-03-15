import { useState, useCallback, useEffect } from 'react'
import { db } from '../lib/firebase'
import { collection, addDoc, serverTimestamp, getDocs, query, where, orderBy, limit } from 'firebase/firestore'
import toast from 'react-hot-toast'

export function useBrandDiscovery(userId) {
  const [loading, setLoading] = useState(false)
  
  const searchBrandsProduct = useCallback(async (productName) => {
    setLoading(true)

    try {
      // Check cache first (24 hours)
      const q = query(
        collection(db, 'product_discovery'),
        where('product_name', '==', productName),
        orderBy('timestamp', 'desc'),
        limit(1)
      )
      const snapshot = await getDocs(q)
      if (!snapshot.empty) {
        const cached = snapshot.docs[0].data()
        const CACHE_TIME = 24 * 60 * 60 * 1000 // 24 hours
        if (new Date() - new Date(cached.timestamp) < CACHE_TIME) {
          toast.success('Loaded from cache')
          setLoading(false)
          return cached
        }
      }
    } catch (e) {
      console.log('Cache read error', e)
    }

    try {
      const response = await fetch('http://localhost:5000/api/brand-discovery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: productName })
      });
      
      if (!response.ok) throw new Error('Failed to fetch from scraper service');
      
      const data = await response.json();
      setLoading(false);
      return data;
    } catch (err) {
      console.error('Brand scraping failed', err);
      toast.error('Scraping error, check backend')
      setLoading(false);
      return null;
    }
  }, [])

  return { searchBrandsProduct, loading }
}
