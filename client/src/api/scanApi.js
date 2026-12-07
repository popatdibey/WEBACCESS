import { apiClient } from './client.js';

export const scanApi = {
  async startScan(url) {
    const { data } = await apiClient.post('/scans', { url });
    return data;
  },
  async listScans() {
    const { data } = await apiClient.get('/scans');
    return data;
  },
  async getScan(id) {
    const { data } = await apiClient.get(`/scans/${id}`);
    return data;
  },
  async getViolations(id) {
    const { data } = await apiClient.get(`/scans/${id}/violations`);
    return data;
  },
  async getGraph(id) {
    const { data } = await apiClient.get(`/scans/${id}/graph`);
    return data;
  },
  async getPage(pageId) {
    const { data } = await apiClient.get(`/pages/${pageId}`);
    return data;
  },
};
