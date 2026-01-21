import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Interceptors for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized
      console.error('Unauthorized access');
    }
    return Promise.reject(error);
  }
);

export default apiClient;

// API methods
export const api = {
  // Shipments
  getShipments: (params?: { search?: string; consignee?: string }) =>
    apiClient.get('/sheets/shipments', { params }),

  searchShipments: (query: string) =>
    apiClient.get('/sheets/search', { params: { q: query } }),

  getConsignees: () => apiClient.get('/sheets/consignees'),

  // Movement
  getMovement: (container?: string) =>
    apiClient.get('/sheets/movement', { params: { container } }),

  // Auto Pickup
  getAutoPickup: () => apiClient.get('/sheets/auto-pickup'),

  // Documents
  getDocuments: (folderId?: string) =>
    apiClient.get('/documents', { params: { folderId } }),

  searchDocuments: (query: string) =>
    apiClient.get('/documents/search', { params: { q: query } }),

  getFolderStructure: (folderId?: string) =>
    apiClient.get('/documents/folders', { params: { folderId } }),

  // Statistics
  getDashboard: () => apiClient.get('/statistics/dashboard'),

  getStatistics: (params?: { period?: string; year?: string; consignee?: string }) =>
    apiClient.get('/statistics', { params }),

  getByClient: (client?: string) =>
    apiClient.get('/statistics/by-client', { params: { client } }),

  getByRoute: () => apiClient.get('/statistics/by-route'),

  getDeliveryTimes: () => apiClient.get('/statistics/delivery-times'),

  // Auth
  getCurrentUser: () => apiClient.get('/auth/me'),

  logout: () => apiClient.get('/auth/logout'),
};
