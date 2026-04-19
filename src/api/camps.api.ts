import axiosInstance from './axiosInstance';
import { RelieefCamp, CampCreateRequest, CampWithStats, PaginatedResponse } from '../types';

export const campApi = {
  getCamps: async (disasterId?: number, page = 1, limit = 10): Promise<PaginatedResponse<CampWithStats>> => {
    const { data } = await axiosInstance.get('/camps', {
      params: { disaster_id: disasterId, page, limit },
    });
    return data;
  },

  getCamp: async (campId: number): Promise<CampWithStats> => {
    const { data } = await axiosInstance.get(`/camps/${campId}`);
    return data.data;
  },

  createCamp: async (payload: CampCreateRequest): Promise<RelieefCamp> => {
    const { data } = await axiosInstance.post('/camps', payload);
    return data.data;
  },

  updateCamp: async (campId: number, payload: Partial<CampCreateRequest>): Promise<RelieefCamp> => {
    const { data } = await axiosInstance.put(`/camps/${campId}`, payload);
    return data.data;
  },

  closeCamp: async (campId: number): Promise<RelieefCamp> => {
    const { data } = await axiosInstance.post(`/camps/${campId}/close`);
    return data.data;
  },

  // Get camp resources
  getCampResources: async (campId: number) => {
    const { data } = await axiosInstance.get(`/camps/${campId}/resources`);
    return data.data;
  },

  // Get camp victims
  getCampVictims: async (campId: number, page = 1, limit = 10) => {
    const { data } = await axiosInstance.get(`/camps/${campId}/victims`, {
      params: { page, limit },
    });
    return data;
  },
};
