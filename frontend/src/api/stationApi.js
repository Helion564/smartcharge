import api from './axiosConfig.js'

export const stationApi = {
  getNearbyStations: (latitude, longitude, radiusKm = 50, params = {}) =>
    api
      .get('/api/v1/stations/nearby', { params: { latitude, longitude, radiusKm, ...params } })
      .then((r) => r.data),

  getStation: (stationId) =>
    api.get(`/api/v1/stations/${stationId}`).then((r) => r.data),

  getStationAvailability: (stationId) =>
    api.get(`/api/v1/stations/${stationId}/availability`).then((r) => r.data),

  updateConnectorStatus: (connectorId, status) =>
    api
      .put(`/api/v1/stations/connectors/${connectorId}/status`, null, { params: { status } })
      .then((r) => r.data),

  getAllStations: (params = {}) =>
    api.get('/api/v1/stations', { params }).then((r) => r.data),

  getOperatorStations: () =>
    api.get('/api/v1/stations/my').then((r) => r.data),

  createStation: (data) =>
    api.post('/api/v1/stations', data).then((r) => r.data),

  updateStation: (stationId, data) =>
    api.put(`/api/v1/stations/${stationId}`, data).then((r) => r.data),

  deleteStation: (stationId) =>
    api.delete(`/api/v1/stations/${stationId}`).then((r) => r.data),

  triggerOcmImport: (maxResults = 20) =>
    api.post('/api/v1/stations/import/ocm', null, { params: { maxResults } }).then((r) => r.data),
}
