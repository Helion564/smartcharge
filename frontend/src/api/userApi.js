import api from './axiosConfig.js'

export const userApi = {
  getProfile: () =>
    api.get('/api/v1/users/profile').then((r) => r.data),

  updateProfile: (data) =>
    api.put('/api/v1/users/profile', data).then((r) => r.data),
}
