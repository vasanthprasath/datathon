import { useState, useCallback } from 'react'
import { db } from '../lib/firebase'
import { collection, query, where, orderBy, limit, addDoc, serverTimestamp, getDocs } from 'firebase/firestore'

export function useInsights(userId) {
  const [insights, setInsights] = useState([])
  const [loading, setLoading] = useState(false)

  const saveInsight = useCallback(async (params, results, recommendations) => {
    if (!userId) return
    setLoading(true)
    try {
      const docRef = await addDoc(collection(db, 'insights'), {
        user_id: userId,
        input_params: params,
        predicted_price: results.optimalPrice,
        drop_probability: results.dropProbability,
        demand_increase: results.demandIncrease,
        opportunity_score: results.opportunityScore,
        recommendations,
        created_at: serverTimestamp()
      })
      const newInsight = { 
        id: docRef.id, 
        user_id: userId,
        input_params: params,
        predicted_price: results.optimalPrice,
        drop_probability: results.dropProbability,
        demand_increase: results.demandIncrease,
        opportunity_score: results.opportunityScore,
        recommendations
      }
      setInsights(prev => [newInsight, ...prev])
      setLoading(false)
      return newInsight
    } catch (error) {
      console.error("Error saving insight:", error)
      setLoading(false)
      return null
    }
  }, [userId])

  const fetchInsights = useCallback(async () => {
    if (!userId) return
    const q = query(
      collection(db, 'insights'),
      where('user_id', '==', userId),
      orderBy('created_at', 'desc'),
      limit(10)
    )
    const snapshot = await getDocs(q)
    const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
    setInsights(data)
  }, [userId])

  return { insights, loading, saveInsight, fetchInsights }
}
