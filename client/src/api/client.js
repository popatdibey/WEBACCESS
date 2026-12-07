import axios from 'axios';

export const apiClient = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export async function getHealthStatus() {
  const { data } = await apiClient.get('/health');
  return data;
}
