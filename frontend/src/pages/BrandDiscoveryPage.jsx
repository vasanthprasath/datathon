import BrandDiscoveryEngine from '../components/discovery/BrandDiscoveryEngine'

export default function BrandDiscoveryPage({ userId }) {
  return (
    <div className="animate-fade-in">
      <BrandDiscoveryEngine userId={userId} />
    </div>
  )
}
