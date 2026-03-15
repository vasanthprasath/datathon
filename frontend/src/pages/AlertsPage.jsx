import AlertSystem from '../components/alerts/AlertSystem'

export default function AlertsPage({ alerts, onDismiss, userId }) {
  return <AlertSystem alerts={alerts} onDismiss={onDismiss} userId={userId} />
}
