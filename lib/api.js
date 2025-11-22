import axios from 'axios';

const API_BASE_URL = 'https://price-validation-cme.onrender.com/api/pricing';
//const API_BASE_URL = 'http://localhost:8080/api/pricing';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});


api.interceptors.response.use(
  (response) => response,
  (error) => {

    console.error('API Error:', {
      url: error.config?.url,
      method: error.config?.method,
      status: error.response?.status,
      message: error.response?.data?.message || error.message
    });
    
    return Promise.reject(error);
  }
);

export const apiService = {
  uploadFile: async (file) => {
    if (!file) {
      throw new Error('No file provided');
    }
    
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await api.post('/validate-file', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 60000, // 60 seconds for file upload
    });
    
    if (!response.data) {
      throw new Error('No data received from server');
    }
    
    return response.data;
  },

  validateJson: async (records) => {
    if (!records || !Array.isArray(records)) {
      throw new Error('Invalid records data');
    }
    
    const response = await api.post('/validate-json', records, {
      timeout: 60000, // 60 seconds for JSON validation
    });
    
    if (!response.data) {
      throw new Error('No data received from server');
    }
    
    return response.data;
  },

  getAllRecords: async () => {
    const response = await api.get('/all');
    return response.data || [];
  },

  updateRecord: async (id, record) => {
    if (!id || !record) {
      throw new Error('Invalid update parameters');
    }
    
    const response = await api.put(`/${id}`, record);
    return response.data;
  },

  deleteRecord: async (id) => {
    if (!id) {
      throw new Error('No record ID provided');
    }
    
    const response = await api.delete(`/${id}`);
    return response.data;
  },

  getSummary: async () => {
    const response = await api.get('/summary');
    return response.data || { total: 0, valid: 0, invalid: 0 };
  },

  exportReport: async () => {
    const response = await api.get('/export-report', {
      responseType: 'blob', // Important for file downloads
      timeout: 60000, // 60 seconds for report generation
    });
    
    if (!response.data) {
      throw new Error('No report data received');
    }
    
    return response.data;
  },
};