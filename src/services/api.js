import axios from 'axios'

export const DEMO_TOKEN = 'demo-token-no-backend'

export const isDemoSession = () => {
  const token = localStorage.getItem('bizflow_token')
  return token === DEMO_TOKEN
}

const BASE_URL = import.meta.env.VITE_API_URL || '/api'

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
})

// Attach valid JWT token to every request (never send demo or malformed placeholder tokens)
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('bizflow_token')
    if (token && token !== DEMO_TOKEN && token !== 'undefined' && token !== 'null') {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Handle 401 globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !isDemoSession()) {
      localStorage.removeItem('bizflow_token')
      localStorage.removeItem('bizflow_user')
      localStorage.removeItem('bizflow_business')
      if (!['/login', '/register'].includes(window.location.pathname)) {
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

export default api
