import DiscoveryEngine from '../components/discovery/DiscoveryEngine'

export default function DiscoveryPage({ userId }) {
  return (
    <div className="animate-fade-in">
      <DiscoveryEngine userId={userId} />
    </div>
  )
}
