import PredictiveEngine from '../components/predictive/PredictiveEngine'
import { useInsights } from '../hooks/useInsights'

export default function PredictivePage({ userId }) {
  const { saveInsight } = useInsights(userId)

  const handleSave = async (params, results, recommendations) => {
    await saveInsight(params, results, recommendations.map(r => r.text))
  }

  return <PredictiveEngine onSave={handleSave} />
}
