import { useState, useEffect, useCallback } from 'react'
import { db } from '../lib/firebase'
import { collection, query, where, orderBy, limit, onSnapshot, doc, updateDoc, addDoc, serverTimestamp, getDocs } from 'firebase/firestore'
import toast from 'react-hot-toast'

export function useAlerts(userId) {
  const [alerts, setAlerts] = useState([])

  const fetch = useCallback(async () => {
    if (!userId) return
    const q = query(
      collection(db, 'market_alerts'),
      where('user_id', '==', userId),
      orderBy('created_at', 'desc'),
      limit(20)
    )
    const snapshot = await getDocs(q)
    const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
    setAlerts(data)
  }, [userId])

  useEffect(() => { fetch() }, [fetch])

  useEffect(() => {
    if (!userId) return
    const q = query(
      collection(db, 'market_alerts'),
      where('user_id', '==', userId),
      orderBy('created_at', 'desc'),
      limit(20)
    )
    
    let isInitialMount = true;
    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (isInitialMount) {
        isInitialMount = false;
        return;
      }
      
      snapshot.docChanges().forEach((change) => {
        if (change.type === 'added') {
          const docData = { id: change.doc.id, ...change.doc.data() }
          setAlerts(prev => {
            if (prev.find(a => a.id === docData.id)) return prev;
            return [docData, ...prev];
          })
          toast(`🚨 ${docData.message}`, { icon: '🔔' })
        }
      })
    })

    return () => unsubscribe()
  }, [userId])

  const dismissAlert = useCallback(async (id) => {
    const alertRef = doc(db, 'market_alerts', id);
    await updateDoc(alertRef, { dismissed: true });
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, dismissed: true } : a))
  }, [])

  const createAlert = useCallback(async (type, message, severity = 'medium') => {
    if (!userId) return
    await addDoc(collection(db, 'market_alerts'), {
      user_id: userId,
      type,
      message,
      severity,
      dismissed: false,
      created_at: serverTimestamp()
    })
  }, [userId])

  return { alerts: alerts.filter(a => !a.dismissed), allAlerts: alerts, dismissAlert, createAlert, refresh: fetch }
}
