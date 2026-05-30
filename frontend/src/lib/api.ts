import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT from localStorage
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('vg_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Redirect to login on 401
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('vg_token');
      localStorage.removeItem('vg_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const authAPI = {
  register: (data: any) => api.post('/auth/register', data),
  login: (data: any) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
  updateProfile: (data: any) => api.put('/auth/profile', data),
};

export const patientAPI = {
  getAll: (params?: any) => api.get('/patients', { params }),
  getById: (id: string) => api.get(`/patients/${id}`),
  getMyProfile: () => api.get('/patients/me/profile'),
  getCompliance: (id: string) => api.get(`/patients/${id}/compliance`),
  logLocation: (data: any) => api.post('/patients/location', data),
  requestSupport: (data: any) => api.post('/patients/support-request', data),
  assignDoctor: (id: string, doctorId: string) => api.put(`/patients/${id}/assign-doctor`, { doctorId }),
};

export const assessmentAPI = {
  submit: (data: any) => api.post('/assessments', data),
  getAll: (params?: any) => api.get('/assessments', { params }),
  getLatest: () => api.get('/assessments/latest'),
};

export const appointmentAPI = {
  create: (data: any) => api.post('/appointments', data),
  getAll: () => api.get('/appointments'),
  updateStatus: (id: string, status: string) => api.put(`/appointments/${id}/status`, { status }),
  getDoctors: () => api.get('/appointments/doctors'),
  getVaccines: () => api.get('/appointments/vaccines'),
  bookVaccine: (data: any) => api.post('/appointments/vaccines/book', data),
};

export const reportAPI = {
  submit: (data: any) => api.post('/reports', data),
  getAll: (params?: any) => api.get('/reports', { params }),
  getTemperatureTrend: (patientId?: string) => api.get('/reports/temperature-trend', { params: { patientId } }),
};

export const messageAPI = {
  getConversations: () => api.get('/messages/conversations'),
  getWith: (userId: string) => api.get(`/messages/${userId}`),
  send: (data: any) => api.post('/messages', data),
};

export const adminAPI = {
  getOverview: () => api.get('/admin/overview'),
  getHeatmap: () => api.get('/admin/heatmap'),
  getAlerts: () => api.get('/admin/alerts'),
  resolveAlert: (id: string) => api.put(`/admin/alerts/${id}/resolve`),
  getConfig: () => api.get('/admin/config'),
  updateConfig: (data: any) => api.put('/admin/config', data),
  getUsers: (params?: any) => api.get('/admin/users', { params }),
  toggleUser: (id: string) => api.put(`/admin/users/${id}/toggle`),
};

export default api;
