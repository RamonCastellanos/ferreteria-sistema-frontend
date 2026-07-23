import axios from 'axios'

// Auth usa axios con baseURL apuntando directamente al backend
const authAxios = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

export const authApi = {
  login:   (data) => authAxios.post('/auth/login', data),
  refresh: (refreshToken) => authAxios.post('/auth/refresh', { refreshToken }),
}