import { PickupPointsMap } from './components/PickupPointsMap'
import { usePickupPointsPage } from './hooks/usePickupPointsPage'

function App() {
  const pickupPointsMapProps = usePickupPointsPage()

  return <PickupPointsMap {...pickupPointsMapProps} />
}

export default App
