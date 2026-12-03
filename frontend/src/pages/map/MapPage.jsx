import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { Search, Navigation, RefreshCw, AlertCircle, Copy, Plus, MapPin } from 'lucide-react'
import toast from 'react-hot-toast'
import useAuthStore from '../../store/authStore'
import { stationApi } from '../../api/stationApi'
import StationMarker from './components/StationMarker'
import StationCard from './components/StationCard'
import { LoadingSpinner, Button } from '../../components/ui'

function MapController({ center, zoom }) {
  const map = useMap()
  useEffect(() => {
    map.setView(center, zoom)
  }, [center, zoom, map])
  return null
}

function OperatorMapClickHandler({ enabled, onPick }) {
  useMapEvents({
    click(e) {
      if (enabled) {
        onPick({
          lat: Number(e.latlng.lat.toFixed(6)),
          lng: Number(e.latlng.lng.toFixed(6)),
        })
      }
    },
  })
  return null
}

const INDIAN_CITIES = [
  { name: 'All India', lat: 20.5937, lng: 78.9629, zoom: 5, radius: 3000 },
  { name: 'Mumbai', lat: 19.0760, lng: 72.8777, zoom: 12, radius: 50 },
  { name: 'Delhi NCR', lat: 28.6139, lng: 77.2090, zoom: 11, radius: 50 },
  { name: 'Bengaluru', lat: 12.9716, lng: 77.5946, zoom: 12, radius: 50 },
  { name: 'Hyderabad', lat: 17.3850, lng: 78.4867, zoom: 12, radius: 50 },
  { name: 'Pune', lat: 18.5204, lng: 73.8567, zoom: 12, radius: 50 },
  { name: 'Chennai', lat: 13.0827, lng: 80.2707, zoom: 12, radius: 50 },
  { name: 'Ahmedabad', lat: 23.0225, lng: 72.5714, zoom: 12, radius: 50 },
]

export default function MapPage() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const isOperator = user?.role === 'OPERATOR'

  const [stations, setStations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedStation, setSelectedStation] = useState(null)
  const [pickedCoords, setPickedCoords] = useState(null)
  const [mapCenter, setMapCenter] = useState([20.5937, 78.9629])
  const [mapZoom, setMapZoom] = useState(5)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCity, setSelectedCity] = useState('All India')

  useEffect(() => {
    loadStations(20.5937, 78.9629, 3000)
  }, [])

  const loadStations = async (lat = 20.5937, lng = 78.9629, radius = 3000) => {
    setLoading(true)
    setError('')
    try {
      const res = await stationApi.getNearbyStations(lat, lng, radius)
      setStations(res.stations || [])
    } catch (err) {
      setError(err.response?.data?.detail || err.response?.data?.message || 'Unable to load charging stations.')
      setStations([])
    } finally {
      setLoading(false)
    }
  }

  const handleCityChange = (city) => {
    setSelectedCity(city.name)
    setMapCenter([city.lat, city.lng])
    setMapZoom(city.zoom)
    loadStations(city.lat, city.lng, city.radius)
  }

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords
        setSelectedCity('My Location')
        setMapCenter([latitude, longitude])
        setMapZoom(12)
        loadStations(latitude, longitude, 50)
      },
      () => {
        setError('Location permission denied. Showing all India stations.')
      }
    )
  }

  const filteredStations = stations.filter(
    (s) =>
      s.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.city?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.operatorName?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden">
      <aside className="w-full md:w-[420px] bg-white border-r border-slate-200 flex flex-col z-10 shadow-lg">
        <div className="p-4 border-b border-slate-100 space-y-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search station, city, operator..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <button
              type="button"
              onClick={handleLocateMe}
              title="Near Me"
              className="px-3 py-2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition flex items-center gap-1 text-xs font-semibold"
            >
              <Navigation className="w-3.5 h-3.5" /> Near Me
            </button>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {INDIAN_CITIES.map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => handleCityChange(c)}
                className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                  selectedCity === c.name
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {loading ? (
            <LoadingSpinner />
          ) : error ? (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 space-y-3">
              <div className="flex items-center gap-2 font-semibold">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
              <Button size="sm" variant="outline" onClick={() => loadStations(mapCenter[0], mapCenter[1], 3000)}>
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Retry
              </Button>
            </div>
          ) : filteredStations.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-sm space-y-3">
              <p>No charging stations found in {selectedCity}.</p>
              {selectedCity !== 'All India' && (
                <Button size="sm" variant="outline" onClick={() => handleCityChange(INDIAN_CITIES[0])}>
                  Show All India Stations
                </Button>
              )}
            </div>
          ) : (
            filteredStations.map((station) => (
              <StationCard
                key={station.id}
                station={station}
                isSelected={selectedStation?.id === station.id}
                onSelect={(st) => {
                  setSelectedStation(st)
                  setMapCenter([st.latitude, st.longitude])
                  setMapZoom(15)
                }}
              />
            ))
          )}
        </div>
      </aside>

      <div className="flex-1 relative">
        <MapContainer
          center={mapCenter}
          zoom={mapZoom}
          className={`w-full h-full ${isOperator ? 'cursor-crosshair' : ''}`}
          zoomControl={true}
        >
          <MapController center={mapCenter} zoom={mapZoom} />
          <OperatorMapClickHandler enabled={isOperator} onPick={setPickedCoords} />
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {filteredStations.map((station) => (
            <StationMarker key={station.id} station={station} />
          ))}
          {isOperator && pickedCoords && (
            <Marker position={[pickedCoords.lat, pickedCoords.lng]}>
              <Popup>
                <div className="text-xs font-semibold">
                  Selected Location<br />
                  Lat: {pickedCoords.lat}, Lng: {pickedCoords.lng}
                </div>
              </Popup>
            </Marker>
          )}
        </MapContainer>

        {isOperator && (
          <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-[1000] bg-white/95 backdrop-blur border border-slate-200 shadow-xl rounded-2xl px-4 py-3 flex flex-wrap items-center gap-3 max-w-xl">
            <div className="flex items-center gap-2 text-xs">
              <MapPin className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              {pickedCoords ? (
                <span className="font-mono font-semibold text-slate-800">
                  Lat: {pickedCoords.lat} , Lng: {pickedCoords.lng}
                </span>
              ) : (
                <span className="text-slate-500 font-medium">
                  Click anywhere on the map to pick station coordinates
                </span>
              )}
            </div>

            {pickedCoords && (
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    navigator.clipboard.writeText(`${pickedCoords.lat}, ${pickedCoords.lng}`)
                    toast.success('Coordinates copied!')
                  }}
                >
                  <Copy className="w-3.5 h-3.5 mr-1" /> Copy
                </Button>
                <Button
                  size="sm"
                  onClick={() =>
                    navigate(`/dashboard/operator?lat=${pickedCoords.lat}&lng=${pickedCoords.lng}`)
                  }
                >
                  <Plus className="w-3.5 h-3.5 mr-1" /> Deploy Here
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
