import { useState, useEffect, useCallback } from 'react'
import { db } from '../lib/firebase'
import { collection, query, where, orderBy, onSnapshot, getDocs, addDoc, serverTimestamp, doc } from 'firebase/firestore'
import toast from 'react-hot-toast'

export function useCompetitors(userId) {
  const [competitors, setCompetitors] = useState([])
  const [loading, setLoading] = useState(false)

  const fetch = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    const q = query(
      collection(db, 'competitors'),
      where('user_id', '==', userId),
      orderBy('created_at', 'desc')
    )
    const snapshot = await getDocs(q)
    
    // In a real app we'd fetch nested products/price history here 
    // or use a subcollection, but to keep the frontend running smoothly:
    const data = snapshot.docs.map(doc => ({ 
      id: doc.id, 
      ...doc.data(),
      products: [] 
    }))
    
    setCompetitors(data)
    setLoading(false)
  }, [userId])

  useEffect(() => { fetch() }, [fetch])

  // Real-time subscription
  useEffect(() => {
    if (!userId) return
    const q = query(
      collection(db, 'competitors'),
      where('user_id', '==', userId),
      orderBy('created_at', 'desc')
    )
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data(),
        products: [] 
      }))
      setCompetitors(data)
    }, (error) => {
       console.error("Firestore subscription error:", error)
    })
    return () => unsubscribe()
  }, [userId])

  const addCompetitor = useCallback(async ({ name, url, category }) => {
    try {
      const docRef = await addDoc(collection(db, 'competitors'), {
        user_id: userId,
        name,
        url,
        category,
        created_at: serverTimestamp()
      })
      toast.success(`Monitoring ${name}`)
      return { id: docRef.id, name, url, category }
    } catch (error) {
      console.error("Firestore insert error:", error);
      toast.error(`Failed: ${error.message || 'Unknown error'}`);
      return null;
    }
  }, [userId])

  const addPriceEntry = useCallback(async (productId, price, availability) => {
    try {
      await addDoc(collection(db, 'price_history'), {
        product_id: productId,
        price,
        availability,
        recorded_at: serverTimestamp()
      })
      toast.success('Price recorded')
      fetch()
    } catch (error) {
       toast.error('Failed to record price')
    }
  }, [fetch])

  return { competitors, loading, addCompetitor, addPriceEntry, refresh: fetch }
}
