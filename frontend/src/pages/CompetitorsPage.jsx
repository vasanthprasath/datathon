import { useCompetitors } from '../hooks/useCompetitors'
import CompetitorTracker from '../components/competitor/CompetitorTracker'
import { db } from '../lib/firebase'
import { collection, addDoc, query, where, getDocs, updateDoc, doc, serverTimestamp } from 'firebase/firestore'
import toast from 'react-hot-toast'

export default function CompetitorsPage({ userId }) {
  const { competitors, loading, addCompetitor, refresh } = useCompetitors(userId)

  const handleAdd = async ({ name, url, category, initialPrice }) => {
    const comp = await addCompetitor({ name, url, category })
    if (comp && initialPrice) {
      try {
        const productRef = await addDoc(collection(db, 'products'), {
          competitor_id: comp.id,
          name: `${name} Product`,
          current_price: initialPrice
        });
        
        await addDoc(collection(db, 'price_history'), {
          product_id: productRef.id,
          price: initialPrice,
          availability: 'in_stock',
          recorded_at: serverTimestamp()
        });
        refresh()
      } catch (err) {
        console.error(err);
      }
    }
  }

  const handleLogPrice = async (competitorId, productName, price, availability) => {
    try {
      const q = query(
        collection(db, 'products'),
        where('competitor_id', '==', competitorId),
        where('name', '==', productName)
      );
      const snapshot = await getDocs(q);
      
      let productId = null;
      if (!snapshot.empty) {
        productId = snapshot.docs[0].id;
        await updateDoc(doc(db, 'products', productId), { current_price: price });
      } else {
        const productRef = await addDoc(collection(db, 'products'), {
          competitor_id: competitorId,
          name: productName,
          current_price: price
        });
        productId = productRef.id;
      }

      if (productId) {
        await addDoc(collection(db, 'price_history'), {
          product_id: productId,
          price,
          availability,
          recorded_at: serverTimestamp()
        });
        toast.success('Price logged');
        refresh();
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to log price');
    }
  }

  return (
    <CompetitorTracker
      competitors={competitors}
      loading={loading}
      onAdd={handleAdd}
      onLogPrice={handleLogPrice}
    />
  )
}
