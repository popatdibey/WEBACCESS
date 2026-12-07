import { apiClient } from './client.js';

export const fixApi = {
  async getFix(id) {
    const { data } = await apiClient.get(`/fixes/${id}`);
    return data;
  },
  async verifyFix(id) {
    const { data } = await apiClient.post(`/fixes/${id}/verify`);
    return data;
  },
};
