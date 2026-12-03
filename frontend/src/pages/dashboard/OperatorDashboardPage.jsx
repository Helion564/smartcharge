import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus, Settings, Trash2, Zap, MapPin } from 'lucide-react'
import toast from 'react-hot-toast'
import { stationApi } from '../../api/stationApi'
import { formatCurrency } from '../../utils/formatters'
import { Button, Badge, Input, Modal, LoadingSpinner } from '../../components/ui'

const CITY_PRESETS = {
  Mumbai: { state: 'Maharashtra', pincode: '400051', lat: 19.0760, lng: 72.8777 },
  Bengaluru: { state: 'Karnataka', pincode: '560038', lat: 12.9716, lng: 77.5946 },
  'New Delhi': { state: 'Delhi', pincode: '110001', lat: 28.6139, lng: 77.2090 },
  Hyderabad: { state: 'Telangana', pincode: '500081', lat: 17.3850, lng: 78.4867 },
  Pune: { state: 'Maharashtra', pincode: '411045', lat: 18.5204, lng: 73.8567 },
  Chennai: { state: 'Tamil Nadu', pincode: '600002', lat: 13.0827, lng: 80.2707 },
  Ahmedabad: { state: 'Gujarat', pincode: '380054', lat: 23.0225, lng: 72.5714 },
}

export default function OperatorDashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [stations, setStations] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  // Modals
  const [deployOpen, setDeployOpen] = useState(false)
  const [connectorsStation, setConnectorsStation] = useState(null)
  const [editStation, setEditStation] = useState(null)

  // Deploy Station Form
  const [form, setForm] = useState({
    name: '',
    addressLine1: '',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400051',
    operatorName: 'SmartCharge Partner',
    latitude: 19.0760,
    longitude: 72.8777,
    operatingHours: '24x7',
    is24Hours: true,
    connectorType: 'CCS',
    powerLevel: 'DC_FAST',
    powerKw: 60,
    pricePerKwh: 16.0,
  })

  // Edit Station Form
  const [editForm, setEditForm] = useState({})

  useEffect(() => {
    const latParam = searchParams.get('lat')
    const lngParam = searchParams.get('lng')
    if (latParam && lngParam) {
      setForm((prev) => ({
        ...prev,
        latitude: Number(latParam),
        longitude: Number(lngParam),
      }))
      setDeployOpen(true)
      setSearchParams({}, { replace: true })
    }
  }, [searchParams, setSearchParams])

  useEffect(() => {
    loadStations()
  }, [])

  const loadStations = async () => {
    setLoading(true)
    try {
      const res = await stationApi.getOperatorStations()
      setStations(res || [])
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to load your stations.')
      setStations([])
    } finally {
      setLoading(false)
    }
  }

  const handleCitySelect = (city) => {
    const preset = CITY_PRESETS[city] || CITY_PRESETS.Mumbai
    setForm((prev) => ({
      ...prev,
      city,
      state: preset.state,
      pincode: preset.pincode,
      latitude: preset.lat,
      longitude: preset.lng,
    }))
  }

  const handleDeployStation = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await stationApi.createStation({
        name: form.name.trim(),
        addressLine1: form.addressLine1.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pincode: form.pincode.trim(),
        operatorName: form.operatorName.trim(),
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        operatingHours: form.operatingHours.trim(),
        is24Hours: form.is24Hours,
        connectors: [
          {
            connectorType: form.connectorType,
            powerLevel: form.powerLevel,
            powerKw: Number(form.powerKw),
            pricePerKwh: Number(form.pricePerKwh),
            pricePerMinute: 0.0,
          },
        ],
      })
      toast.success('Charging station deployed!')
      setDeployOpen(false)
      setForm((prev) => ({ ...prev, name: '', addressLine1: '' }))
      await loadStations()
    } catch (err) {
      const resData = err.response?.data
      const fieldErrors = resData?.errors ? Object.values(resData.errors).join(' ') : ''
      toast.error(fieldErrors || resData?.detail || resData?.message || 'Failed to deploy station.')
    } finally {
      setSaving(false)
    }
  }

  const handleUpdateConnectorStatus = async (stationId, connectorId, newStatus) => {
    try {
      const updated = await stationApi.updateConnectorStatus(connectorId, newStatus)
      toast.success(`Connector ${updated.connectorCode} set to ${newStatus}.`)
      await loadStations()
      setConnectorsStation((prev) =>
        prev && prev.id === stationId
          ? {
              ...prev,
              connectors: prev.connectors.map((c) => (c.id === connectorId ? updated : c)),
            }
          : prev
      )
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to update connector status.')
    }
  }

  const openEditModal = (st) => {
    setEditStation(st)
    setEditForm({
      name: st.name || '',
      addressLine1: st.addressLine1 || '',
      city: st.city || '',
      state: st.state || '',
      pincode: st.pincode || '400001',
      operatorName: st.operatorName || 'SmartCharge Partner',
      latitude: st.latitude || 19.076,
      longitude: st.longitude || 72.8777,
      operatingHours: st.operatingHours || '24x7',
      is24Hours: st.is24Hours ?? true,
    })
  }

  const handleUpdateStation = async (e) => {
    e.preventDefault()
    if (!editStation) return
    setSaving(true)
    try {
      await stationApi.updateStation(editStation.id, {
        ...editForm,
        latitude: Number(editForm.latitude),
        longitude: Number(editForm.longitude),
      })
      toast.success('Station updated!')
      setEditStation(null)
      await loadStations()
    } catch (err) {
      const resData = err.response?.data
      toast.error(resData?.detail || resData?.message || 'Failed to update station.')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteStation = async (stationId) => {
    if (!window.confirm('Delete this charging station permanently?')) return
    setSaving(true)
    try {
      await stationApi.deleteStation(stationId)
      toast.success('Station deleted.')
      setEditStation(null)
      await loadStations()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to delete station.')
    } finally {
      setSaving(false)
    }
  }

  const totalConnectors = stations.reduce((acc, s) => acc + (s.totalConnectors || 0), 0)
  const availableConnectors = stations.reduce((acc, s) => acc + (s.availableConnectors || 0), 0)

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-black text-slate-900">Operator Infrastructure Hub</h1>
          <p className="text-slate-500 text-sm mt-1">Manage physical EV charging stations, connector status, and live grid power</p>
        </div>
        <Button onClick={() => setDeployOpen(true)}>
          <Plus className="w-4 h-4 mr-1.5" /> Deploy Station
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="p-6 bg-white rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-xs font-bold text-slate-400 uppercase">Managed Stations</div>
          <div className="text-3xl font-black text-slate-900 mt-2">{stations.length}</div>
        </div>
        <div className="p-6 bg-white rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-xs font-bold text-slate-400 uppercase">Live Connectors Available</div>
          <div className="text-3xl font-black text-emerald-600 mt-2">
            {availableConnectors} / {totalConnectors}
          </div>
        </div>
        <div className="p-6 bg-white rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="text-xs font-bold text-slate-400 uppercase">Active Hubs</div>
          <div className="text-3xl font-black text-slate-900 mt-2">
            {stations.filter((s) => s.status === 'ACTIVE').length}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Your Charging Stations</h2>
        </div>

        {loading ? (
          <div className="p-10">
            <LoadingSpinner />
          </div>
        ) : stations.length === 0 ? (
          <div className="text-center py-14 px-4 space-y-3">
            <Zap className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-700">No stations deployed yet</h3>
            <p className="text-xs text-slate-500">Click "Deploy Station" to publish your first EV charging hub onto the map.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {stations.map((st) => (
              <div key={st.id} className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="success">{st.status}</Badge>
                    <span className="text-xs text-slate-400 flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> {st.city}, {st.state}
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-900 text-lg">{st.name}</h3>
                  <div className="text-xs text-slate-500 mt-1">
                    {st.availableConnectors} / {st.totalConnectors} Connectors Available • {st.operatingHours || '24x7'}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Button variant="outline" size="sm" onClick={() => openEditModal(st)}>
                    <Settings className="w-4 h-4 mr-1" /> Configure
                  </Button>
                  <Button size="sm" onClick={() => setConnectorsStation(st)}>
                    Manage Connectors
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Deploy Station Modal */}
      <Modal isOpen={deployOpen} onClose={() => setDeployOpen(false)} title="Deploy New Charging Station">
        <form onSubmit={handleDeployStation} className="space-y-3">
          <Input
            label="Station Name"
            required
            placeholder="e.g. GreenGrid Hub - Andheri West"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <Input
            label="Address Line 1"
            required
            placeholder="Link Road, Near Metro Station"
            value={form.addressLine1}
            onChange={(e) => setForm({ ...form, addressLine1: e.target.value })}
          />
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">City</label>
              <select
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
                value={form.city}
                onChange={(e) => handleCitySelect(e.target.value)}
              >
                {Object.keys(CITY_PRESETS).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <Input
              label="Pincode"
              required
              value={form.pincode}
              onChange={(e) => setForm({ ...form, pincode: e.target.value })}
            />
            <Input
              label="Operator Brand"
              required
              value={form.operatorName}
              onChange={(e) => setForm({ ...form, operatorName: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Latitude"
              type="number"
              step="0.0001"
              required
              value={form.latitude}
              onChange={(e) => setForm({ ...form, latitude: e.target.value })}
            />
            <Input
              label="Longitude"
              type="number"
              step="0.0001"
              required
              value={form.longitude}
              onChange={(e) => setForm({ ...form, longitude: e.target.value })}
            />
          </div>

          <div className="pt-2 border-t border-slate-100">
            <div className="text-xs font-bold uppercase text-slate-500 mb-2">Initial Connector</div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">Type</label>
                <select
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
                  value={form.connectorType}
                  onChange={(e) => setForm({ ...form, connectorType: e.target.value })}
                >
                  <option value="CCS">CCS</option>
                  <option value="TYPE2">TYPE2</option>
                  <option value="CHADEMO">CHADEMO</option>
                  <option value="BHARAT_DC001">BHARAT_DC001</option>
                  <option value="BHARAT_AC001">BHARAT_AC001</option>
                </select>
              </div>
              <Input
                label="Power (kW)"
                type="number"
                min="1"
                max="350"
                required
                value={form.powerKw}
                onChange={(e) => setForm({ ...form, powerKw: e.target.value })}
              />
              <Input
                label="Price (₹/kWh)"
                type="number"
                step="0.5"
                min="1"
                required
                value={form.pricePerKwh}
                onChange={(e) => setForm({ ...form, pricePerKwh: e.target.value })}
              />
            </div>
          </div>

          <div className="pt-3 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setDeployOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Deploy Station</Button>
          </div>
        </form>
      </Modal>

      {/* Manage Connectors Modal */}
      <Modal
        isOpen={Boolean(connectorsStation)}
        onClose={() => setConnectorsStation(null)}
        title={`Connectors — ${connectorsStation?.name || ''}`}
      >
        <div className="space-y-3">
          {connectorsStation?.connectors?.length ? (
            connectorsStation.connectors.map((c) => (
              <div key={c.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-slate-900 text-sm">{c.connectorCode}</div>
                  <div className="text-xs text-slate-500">
                    {c.connectorType} • {c.powerKw} kW • {formatCurrency(c.pricePerKwh)}/kWh
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {['AVAILABLE', 'OCCUPIED', 'OUT_OF_ORDER'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => handleUpdateConnectorStatus(connectorsStation.id, c.id, st)}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition ${
                        c.status === st
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {st === 'OUT_OF_ORDER' ? 'Out of Order' : st}
                    </button>
                  ))}
                </div>
              </div>
            ))
          ) : (
            <p className="text-sm text-slate-500 text-center py-4">No connectors configured.</p>
          )}
        </div>
      </Modal>

      {/* Configure / Edit Station Modal */}
      <Modal
        isOpen={Boolean(editStation)}
        onClose={() => setEditStation(null)}
        title="Configure Station"
      >
        <form onSubmit={handleUpdateStation} className="space-y-3">
          <Input
            label="Station Name"
            required
            value={editForm.name || ''}
            onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
          />
          <Input
            label="Address"
            required
            value={editForm.addressLine1 || ''}
            onChange={(e) => setEditForm({ ...editForm, addressLine1: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Operating Hours"
              value={editForm.operatingHours || ''}
              onChange={(e) => setEditForm({ ...editForm, operatingHours: e.target.value })}
            />
            <Input
              label="Operator Name"
              required
              value={editForm.operatorName || ''}
              onChange={(e) => setEditForm({ ...editForm, operatorName: e.target.value })}
            />
          </div>
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <Button
              type="button"
              variant="danger"
              size="sm"
              loading={saving}
              onClick={() => handleDeleteStation(editStation.id)}
            >
              <Trash2 className="w-3.5 h-3.5 mr-1" /> Delete Station
            </Button>
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => setEditStation(null)}>Cancel</Button>
              <Button type="submit" loading={saving}>Save Changes</Button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  )
}
