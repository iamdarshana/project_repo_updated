import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';


const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});


api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);


api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    if (status === 401) {
      const isOnLoginPage = window.location.pathname === '/login';
      const isLoginRequest = error.config?.url?.includes('/auth/login');
      
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      
      if (!isOnLoginPage && !isLoginRequest) {
        window.location.href = '/login';
      }
    }
    
    return Promise.reject(error);
  }
);


export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/change-password', data),
};


export const usersAPI = {
  getUsers: (params) => api.get('/users', { params }),
  getUser: (id) => api.get(`/users/${id}`),
  createUser: (userData) => api.post('/users', userData),
  updateUser: (id, userData) => api.put(`/users/${id}`, userData),
  deleteUser: (id) => api.delete(`/users/${id}`),
  toggleUserStatus: (id) => api.patch(`/users/${id}/toggle-status`),
  resetPassword: (id, data) => api.patch(`/users/${id}/reset-password`, data),
  getUserStats: () => api.get('/users/stats'),
};


export const specimensAPI = {
  getSpecimens: (params) => api.get('/specimens', { params }),
  getSpecimen: (id) => api.get(`/specimens/${id}`),
  createSpecimen: (data) => api.post('/specimens', data),
  updateSpecimen: (id, data) => api.put(`/specimens/${id}`, data),
  deleteSpecimen: (id) => api.delete(`/specimens/${id}`),
  getSpecimenStats: () => api.get('/specimens/stats'),
};


export const storageAPI = {
  getStorages: (params) => api.get('/storage', { params }),
  getStorage: (id) => api.get(`/storage/${id}`),
  createStorage: (data) => api.post('/storage', data),
  updateStorage: (id, data) => api.put(`/storage/${id}`, data),
  deleteStorage: (id) => api.delete(`/storage/${id}`),
  getStorageStats: () => api.get('/storage/stats'),
};


export const projectsAPI = {
  getProjects: (params) => api.get('/projects', { params }),
  getProject: (id) => api.get(`/projects/${id}`),
  createProject: (data) => api.post('/projects', data),
  updateProject: (id, data) => api.put(`/projects/${id}`, data),
  deleteProject: (id) => api.delete(`/projects/${id}`),
  uploadDocuments: (id, formData) => api.post(`/projects/${id}/upload`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  downloadDocument: (projectId, filename) => api.get(`/projects/${projectId}/documents/${filename}`, {
    responseType: 'blob'
  }),
  deleteDocument: (projectId, filename) => api.delete(`/projects/${projectId}/documents/${filename}`),
  assignSpecimen: (projectId, specimenId, data) => api.post(`/projects/${projectId}/specimens/${specimenId}`, data),
  removeSpecimen: (projectId, specimenId) => api.delete(`/projects/${projectId}/specimens/${specimenId}`),
  getProjectStats: () => api.get('/projects/stats'),
};


export const inventoryAPI = {
  getInventoryItems: (params) => api.get('/inventory', { params }),
  getInventoryItem: (id) => api.get(`/inventory/${id}`),
  createInventoryItem: (data) => api.post('/inventory', data),
  updateInventoryItem: (id, data) => api.put(`/inventory/${id}`, data),
  deleteInventoryItem: (id) => api.delete(`/inventory/${id}`),
  updateStock: (id, data) => api.patch(`/inventory/${id}/stock`, data),
  getLowStockItems: () => api.get('/inventory/low-stock'),
  getInventoryStats: () => api.get('/inventory/stats'),
};


export const dashboardAPI = {
  getDashboardStats: () => api.get('/dashboard/stats'),
  getQuickStats: () => api.get('/dashboard/quick'),
};


export const reportsAPI = {
  generateSpecimensReport: (params) => api.get('/reports/specimens', { 
    params, 
    responseType: 'blob' 
  }),
  generateStorageReport: (params) => api.get('/reports/storage', { 
    params, 
    responseType: 'blob' 
  }),
  generateProjectsReport: (params) => api.get('/reports/projects', { 
    params, 
    responseType: 'blob' 
  }),
  generateInventoryReport: (params) => api.get('/reports/inventory', { 
    params, 
    responseType: 'blob' 
  }),
};

export default api;
