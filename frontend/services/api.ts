import axios from 'axios';
import Constants from 'expo-constants';

const API_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL || '';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const profileAPI = {
  create: (profile: any) => api.post('/profile', profile),
  get: (userId: string) => api.get(`/profile/${userId}`),
};

export const workoutAPI = {
  create: (workout: any) => api.post('/workouts', workout),
  getAll: (userId: string) => api.get(`/workouts/${userId}`),
  delete: (workoutId: string) => api.delete(`/workouts/${workoutId}`),
};

export const progressAPI = {
  create: (entry: any) => api.post('/progress', entry),
  getAll: (userId: string) => api.get(`/progress/${userId}`),
};

export const statsAPI = {
  get: (userId: string) => api.get(`/stats/${userId}`),
};

export const aiAPI = {
  getRecommendations: (data: any) => api.post('/ai/recommendations', data),
};

export const exerciseAPI = {
  getLibrary: () => api.get('/exercises'),
};

export default api;
