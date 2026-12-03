import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { MapPin, Zap, ArrowLeft, AlertCircle } from 'lucide-react'
import { stationApi } from '../../api/stationApi'
import { formatCurrency } from '../../utils/formatters'
import { Button, Badge, LoadingSpinner } from '../../components/ui'
import BookingModal from './components/BookingModal'

export default function StationDetailPage() {
  const { stationId } = useParams()
  const [station, setStation] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedConnector, setSelectedConnector] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)

  useEffect(() => {
    loadStation()
  }, [stationId])

  const loadStation = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await stationApi.getStation(stationId)
      setStation(data)
    } catch (err) {
      setError(err.response?.data?.detail || err.response?.data?.message || 'Unable to load station details.')
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <LoadingSpinner size="lg" />
  if (error || !station) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center space-y-4">
        <div className="inline-flex items-center gap-2 text-red-600 font-semibold">
          <AlertCircle className="w-5 h-5" />
          <span>{error || 'Station not found.'}</span>
        </div>
        <div>
          <Link to="/map">
            <Button variant="outline">Back to Map</Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <Link to="/map" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-900 mb-6">
        <ArrowLeft className="w-4 h-4" /> Back to Map
      </Link>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-8 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="success">{station.status || 'ACTIVE'}</Badge>
              <Badge variant="neutral">{station.dataSource || 'OCM'}</Badge>
            </div>
            <h1 className="text-2xl font-black text-slate-900">{station.name}</h1>
            <p className="text-slate-500 text-sm flex items-center gap-1 mt-1">
              <MapPin className="w-4 h-4 text-slate-400" />
              {station.addressLine1}, {station.city}, {station.state} - {station.pincode}
            </p>
          </div>

          <div className="text-right">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Operated by</div>
            <div className="text-lg font-bold text-emerald-700 flex items-center gap-1 md:justify-end">
              <Zap className="w-5 h-5 fill-emerald-600 text-emerald-600" />
              {station.operatorName}
            </div>
          </div>
        </div>

        <div className="mt-8">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Available Charging Connectors</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {station.connectors?.map((conn) => {
              const isFree = conn.status === 'AVAILABLE'
              return (
                <div
                  key={conn.id}
                  className="p-5 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-bold text-slate-800 text-sm">{conn.connectorCode}</span>
                      <Badge variant={isFree ? 'success' : 'danger'}>
                        {conn.status}
                      </Badge>
                    </div>

                    <div className="text-xs text-slate-500 mb-1">Standard: {conn.connectorType}</div>
                    <div className="text-xs text-slate-500 mb-3">Power: {conn.powerKw} kW ({conn.powerLevel})</div>

                    <div className="text-base font-extrabold text-slate-900">
                      {formatCurrency(conn.pricePerKwh)}
                      <span className="text-xs font-normal text-slate-500"> / kWh</span>
                    </div>
                  </div>

                  <Button
                    onClick={() => {
                      setSelectedConnector(conn)
                      setModalOpen(true)
                    }}
                    disabled={!isFree}
                    className="w-full mt-4"
                  >
                    {isFree ? 'Book This Slot' : conn.status}
                  </Button>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <BookingModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        station={station}
        connector={selectedConnector}
      />
    </div>
  )
}
