import api from './axiosConfig.js'

export const bookingApi = {
  createBooking: (data) =>
    api.post('/api/v1/bookings', data).then((r) => r.data),

  getMyBookings: (params = {}) =>
    api.get('/api/v1/bookings/my', { params }).then((r) => r.data),

  getBooking: (bookingId) =>
    api.get(`/api/v1/bookings/${bookingId}`).then((r) => r.data),

  cancelBooking: (bookingId, reason = 'Cancelled by user') =>
    api
      .put(`/api/v1/bookings/${bookingId}/cancel`, { reason })
      .then((r) => r.data),

  getStationBookings: (stationId, params = {}) =>
    api.get(`/api/v1/bookings/station/${stationId}`, { params }).then((r) => r.data),
}
