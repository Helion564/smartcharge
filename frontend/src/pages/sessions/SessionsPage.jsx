import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Zap, Clock, BatteryCharging, IndianRupee, Activity, Square } from 'lucide-react'
import toast from 'react-hot-toast'
import { sessionApi } from '../../api/sessionApi'
import { paymentApi } from '../../api/paymentApi'
import { formatCurrency, formatDate, formatDuration } from '../../utils/formatters'
import { Badge, Button, LoadingSpinner } from '../../components/ui'

export default function SessionsPage() {
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [stoppingId, setStoppingId] = useState(null)

  useEffect(() => {
    loadSessions()
  }, [])

  const loadSessions = async () => {
    setLoading(true)
    try {
      const res = await sessionApi.getMySessions()
      setSessions(res.content || res || [])
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to load charging sessions.')
      setSessions([])
    } finally {
      setLoading(false)
    }
  }

  const handleStopSession = async (session) => {
    setStoppingId(session.id)
    try {
      // Estimate kWh delivered if telemetry hasn't updated yet (minimum 5 kWh for demo/short test)
      const mins = Math.max(1, session.durationMinutes || 1)
      const estimatedKwh = session.energyConsumedKwh > 0
        ? session.energyConsumedKwh
        : Number(Math.max(5.0, (mins * 0.8)).toFixed(2))

      const stopped = await sessionApi.stopSession(session.id, {
        stopReason: 'USER_STOPPED',
        finalEnergyKwh: estimatedKwh,
      })

      toast.success(`Session completed (${stopped.energyConsumedKwh} kWh).`)

      // Attempt SmartCharge Wallet settlement if user has sufficient balance
      if (stopped.totalCost > 0) {
        try {
          await paymentApi.processPayment({
            sessionId: stopped.id,
            bookingId: stopped.bookingId,
            amount: stopped.totalCost,
            paymentMethod: 'SMARTCHARGE_WALLET',
            description: `EV Charging Session ${String(stopped.id).slice(0, 8)}`,
          })
          toast.success(`Paid ${formatCurrency(stopped.totalCost)} (+18% GST) from Wallet.`)
        } catch {
          toast('Session stopped. Top up your Wallet to settle the invoice.', { icon: '💳' })
        }
      }

      await loadSessions()
    } catch (err) {
      toast.error(err.response?.data?.detail || err.response?.data?.message || 'Failed to stop session.')
    } finally {
      setStoppingId(null)
    }
  }

  const totalKwh = sessions.reduce((acc, s) => acc + (s.energyConsumedKwh || 0), 0)
  const totalSpent = sessions.reduce((acc, s) => acc + (s.totalCost || 0), 0)

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-black text-slate-900">Charging Sessions</h1>
          <p className="text-slate-500 text-sm mt-1">Track power consumption, charging speeds, and session receipts</p>
        </div>
        <Link to="/bookings">
          <Button variant="outline">View Bookings</Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <BatteryCharging className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase text-slate-400">Total Energy Charged</div>
            <div className="text-xl font-black text-slate-900">{totalKwh.toFixed(1)} kWh</div>
          </div>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <IndianRupee className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase text-slate-400">Total Charging Spend</div>
            <div className="text-xl font-black text-slate-900">{formatCurrency(totalSpent)}</div>
          </div>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase text-slate-400">Total Sessions</div>
            <div className="text-xl font-black text-slate-900">{sessions.length}</div>
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner size="lg" />
      ) : sessions.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 space-y-3">
          <Zap className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-700">No session history yet</h3>
          <p className="text-xs text-slate-500">Reserve a slot on the map and click "Start Charging" from your bookings.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {sessions.map((s) => {
            const isActive = s.status === 'IN_PROGRESS'
            return (
              <div
                key={s.id}
                className="p-6 bg-white rounded-2xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant={isActive ? 'warning' : 'success'}>{s.status}</Badge>
                    <span className="text-xs font-semibold text-slate-500">ID: {String(s.id).slice(0, 8)}</span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">
                    {s.vehicleModel || 'Electric Vehicle'} • {(s.energyConsumedKwh || 0).toFixed(2)} kWh
                  </h3>
                  <div className="flex flex-wrap gap-4 mt-2 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {formatDate(s.startTime)} ({formatDuration(s.durationMinutes || 0)})
                    </span>
                    <span className="flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5 text-emerald-600" />
                      Rate: {formatCurrency(s.pricePerKwh || 15)}/kWh
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-xs text-slate-400 font-semibold uppercase">
                      {isActive ? 'Current Estimate' : 'Total Amount'}
                    </div>
                    <div className="text-lg font-black text-emerald-600">{formatCurrency(s.totalCost || 0)}</div>
                  </div>

                  {isActive && (
                    <Button
                      variant="danger"
                      size="sm"
                      loading={stoppingId === s.id}
                      onClick={() => handleStopSession(s)}
                    >
                      <Square className="w-3.5 h-3.5 mr-1 fill-white" /> Stop & Pay
                    </Button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
