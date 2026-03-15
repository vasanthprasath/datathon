import { useState, useEffect, useCallback } from 'react'
import { auth } from '../lib/firebase'
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged
} from 'firebase/auth'
import toast from 'react-hot-toast'

export function useAuth() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        // Map uid to id to maintain compatibility with Supabase's user.id
        setUser({
          ...firebaseUser,
          id: firebaseUser.uid
        })
      } else {
        setUser(null)
      }
      setLoading(false)
    })
    return () => unsubscribe()
  }, [])

  const signIn = useCallback(async (email, password) => {
    try {
      await signInWithEmailAndPassword(auth, email, password)
      return true
    } catch (error) {
      toast.error(error.message)
      return false
    }
  }, [])

  const signUp = useCallback(async (email, password) => {
    try {
      await createUserWithEmailAndPassword(auth, email, password)
      toast.success('Account created!')
      return true
    } catch (error) {
      toast.error(error.message)
      return false
    }
  }, [])

  const signOut = useCallback(async () => {
    try {
      await firebaseSignOut(auth)
    } catch (error) {
      toast.error(error.message)
    }
  }, [])

  return { user, loading, signIn, signUp, signOut }
}
