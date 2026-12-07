import { apiClient } from './client.js';

export const reviewApi = {
  async getQueue() {
    const { data } = await apiClient.get('/reviews/queue');
    return data;
  },
  async submitDecision(fixId, payload) {
    const { data } = await apiClient.post(`/reviews/${fixId}`, payload);
    return data;
  },
};
