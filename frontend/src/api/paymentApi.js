import api from './axiosConfig.js'

export const paymentApi = {
  getMyPayments: (params = {}) =>
    api.get('/api/v1/payments/my', { params }).then((r) => r.data),

  getWallet: () =>
    api.get('/api/v1/payments/wallet').then((r) => r.data),

  topupWallet: (amount, paymentMethod = 'UPI') =>
    api
      .post('/api/v1/payments/wallet/topup', { amount, paymentMethod })
      .then((r) => r.data),

  processPayment: (data) =>
    api.post('/api/v1/payments', data).then((r) => r.data),

  getSummary: () =>
    api.get('/api/v1/payments/summary').then((r) => r.data),
}
