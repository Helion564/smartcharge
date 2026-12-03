import api from './axiosConfig.js'

export const sessionApi = {
  startSession: (data) =>
    api.post('/api/v1/sessions/start', data).then((r) => r.data),

  addDataPoint: (sessionId, data) =>
    api.post(`/api/v1/sessions/${sessionId}/data`, data).then((r) => r.data),

  stopSession: (sessionId, data = { stopReason: 'USER_STOPPED' }) =>
    api.post(`/api/v1/sessions/${sessionId}/stop`, data).then((r) => r.data),

  getMySessions: (params = {}) =>
    api.get('/api/v1/sessions/my', { params }).then((r) => r.data),

  getSessionById: (sessionId) =>
    api.get(`/api/v1/sessions/${sessionId}`).then((r) => r.data),

  getStationSessions: (stationId, params = {}) =>
    api.get(`/api/v1/sessions/station/${stationId}`, { params }).then((r) => r.data),
}
