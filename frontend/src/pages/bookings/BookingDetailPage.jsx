import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, AlertCircle } from 'lucide-react'
import { bookingApi } from '../../api/bookingApi'
import { formatCurrency, formatDate } from '../../utils/formatters'
import { Badge, LoadingSpinner, Button } from '../../components/ui'

export default function BookingDetailPage() {
  const { bookingId } = useParams()
  const [booking, setBooking] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    setLoading(true)
    bookingApi.getBooking(bookingId)
      .then((data) => setBooking(data))
      .catch((err) => {
        setError(err.response?.data?.detail || err.response?.data?.message || 'Booking not found.')
      })
      .finally(() => setLoading(false))
  }, [bookingId])

  if (loading) return <LoadingSpinner size="lg" />
  if (error || !booking) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 text-center space-y-4">
        <div className="inline-flex items-center gap-2 text-red-600 font-semibold">
          <AlertCircle className="w-5 h-5" />
          <span>{error || 'Booking not found.'}</span>
        </div>
        <div>
          <Link to="/bookings">
            <Button variant="outline">Back to My Bookings</Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <Link to="/bookings" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-900 mb-6">
        <ArrowLeft className="w-4 h-4" /> Back to My Bookings
      </Link>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-8 shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-6">
          <div>
            <h1 className="text-xl font-black text-slate-900">Reservation Pass</h1>
            <p className="text-xs text-slate-500 mt-0.5">Booking Ref: {booking.id}</p>
          </div>
          <Badge variant={booking.status === 'CONFIRMED' ? 'success' : 'neutral'}>{booking.status}</Badge>
        </div>

        <div className="space-y-4 text-sm">
          <div className="flex justify-between py-2 border-b border-slate-50">
            <span className="text-slate-500">Charging Station</span>
            <span className="font-bold text-slate-800">{booking.stationName || booking.stationId}</span>
          </div>
          <div className="flex justify-between py-2 border-b border-slate-50">
            <span className="text-slate-500">Start Time</span>
            <span className="font-medium text-slate-800">{formatDate(booking.startTime)}</span>
          </div>
          <div className="flex justify-between py-2 border-b border-slate-50">
            <span className="text-slate-500">End Time</span>
            <span className="font-medium text-slate-800">{formatDate(booking.endTime)}</span>
          </div>
          <div className="flex justify-between py-2 border-b border-slate-50">
            <span className="text-slate-500">EV Details</span>
            <span className="font-medium text-slate-800">{booking.vehicleModel} ({booking.vehicleRegistration})</span>
          </div>
          <div className="flex justify-between py-2 border-b border-slate-50">
            <span className="text-slate-500">Reserved Energy</span>
            <span className="font-medium text-slate-800">{booking.estimatedEnergyKwh} kWh</span>
          </div>
          <div className="flex justify-between py-2">
            <span className="text-slate-500">Estimated Cost</span>
            <span className="text-lg font-black text-emerald-600">{formatCurrency(booking.estimatedCost)}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
