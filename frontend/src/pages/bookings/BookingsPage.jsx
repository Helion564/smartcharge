import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Calendar, Clock, Zap, Play, Eye } from 'lucide-react'
import toast from 'react-hot-toast'
import { bookingApi } from '../../api/bookingApi'
import { sessionApi } from '../../api/sessionApi'
import { formatCurrency, formatDate } from '../../utils/formatters'
import { Button, Badge, LoadingSpinner } from '../../components/ui'

export default function BookingsPage() {
  const navigate = useNavigate()
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [actionId, setActionId] = useState(null)

  useEffect(() => {
    loadBookings()
  }, [])

  const loadBookings = async () => {
    setLoading(true)
    try {
      const res = await bookingApi.getMyBookings()
      setBookings(res.content || res || [])
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to load bookings.')
      setBookings([])
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return
    setActionId(bookingId)
    try {
      await bookingApi.cancelBooking(bookingId, 'User cancelled')
      toast.success('Booking cancelled.')
      await loadBookings()
    } catch (err) {
      toast.error(err.response?.data?.detail || err.response?.data?.message || 'Failed to cancel booking.')
    } finally {
      setActionId(null)
    }
  }

  const handleStartCharging = async (b) => {
    setActionId(b.id)
    try {
      await sessionApi.startSession({
        stationId: b.stationId,
        connectorId: b.connectorId,
        bookingId: b.id,
        pricePerKwh: b.pricePerKwh || 15.0,
        vehicleModel: b.vehicleModel,
        vehicleRegistration: b.vehicleRegistration,
      })
      toast.success('Charging session started!')
      navigate('/sessions')
    } catch (err) {
      toast.error(err.response?.data?.detail || err.response?.data?.message || 'Could not start charging session.')
    } finally {
      setActionId(null)
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-black text-slate-900">My Charging Bookings</h1>
          <p className="text-slate-500 text-sm mt-1">Manage reserved slots across Indian charging networks</p>
        </div>
        <Link to="/map">
          <Button>Find New Station</Button>
        </Link>
      </div>

      {loading ? (
        <LoadingSpinner size="lg" />
      ) : bookings.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 space-y-3">
          <Calendar className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-700">No active reservations</h3>
          <p className="text-xs text-slate-500">Discover stations on the map to reserve a fast-charging slot.</p>
          <div className="pt-2">
            <Link to="/map">
              <Button size="sm">Explore Stations</Button>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div
              key={b.id}
              className="p-6 bg-white rounded-2xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant={b.status === 'CONFIRMED' ? 'success' : b.status === 'CANCELLED' ? 'danger' : 'neutral'}>
                    {b.status}
                  </Badge>
                  <span className="text-xs font-semibold text-slate-500">ID: {String(b.id).slice(0, 8)}</span>
                </div>
                <h3 className="text-lg font-bold text-slate-900">{b.stationName || 'EV Charging Station'}</h3>
                <div className="flex flex-wrap gap-4 mt-2 text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {formatDate(b.startTime)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Zap className="w-3.5 h-3.5 text-emerald-600" />
                    {b.connectorType || 'Fast DC'} • {b.vehicleModel} ({b.vehicleRegistration})
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="text-right mr-2">
                  <div className="text-xs text-slate-400 font-semibold uppercase">Estimated Cost</div>
                  <div className="text-lg font-black text-slate-900">{formatCurrency(b.estimatedCost)}</div>
                </div>

                <Link to={`/bookings/${b.id}`}>
                  <Button variant="outline" size="sm">
                    <Eye className="w-3.5 h-3.5 mr-1" /> Pass
                  </Button>
                </Link>

                {b.status === 'CONFIRMED' && (
                  <>
                    <Button
                      size="sm"
                      loading={actionId === b.id}
                      onClick={() => handleStartCharging(b)}
                    >
                      <Play className="w-3.5 h-3.5 mr-1" /> Start Charging
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      loading={actionId === b.id}
                      onClick={() => handleCancel(b.id)}
                    >
                      Cancel
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
