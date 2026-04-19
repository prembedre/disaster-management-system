import axiosInstance from './axiosInstance';
import { Disaster, DisasterCreateRequest, DisasterStats, PaginatedResponse, ApiResponse } from '../types';

export const disasterApi = {
  // Get all disasters with pagination and filters
  getDisasters: async (page = 1, limit = 10, filters?: any): Promise<PaginatedResponse<Disaster>> => {
    const { data } = await axiosInstance.get('/disasters', {
      params: { page, limit, ...filters },
    });
    return data;
  },

  // Get single disaster
  getDisaster: async (disasterId: number): Promise<Disaster> => {
    const { data } = await axiosInstance.get(`/disasters/${disasterId}`);
    return data.data;
  },

  // Get disaster stats
  getDisasterStats: async (disasterId: number): Promise<DisasterStats> => {
    const { data } = await axiosInstance.get(`/disasters/${disasterId}/stats`);
    return data.data;
  },

  // Create disaster
  createDisaster: async (payload: DisasterCreateRequest): Promise<Disaster> => {
    const { data } = await axiosInstance.post('/disasters', payload);
    return data.data;
  },

  // Update disaster
  updateDisaster: async (disasterId: number, payload: Partial<DisasterCreateRequest>): Promise<Disaster> => {
    const { data } = await axiosInstance.put(`/disasters/${disasterId}`, payload);
    return data.data;
  },

  // Close/resolve disaster
  closeDisaster: async (disasterId: number): Promise<ApiResponse<any>> => {
    const { data } = await axiosInstance.post(`/disasters/${disasterId}/close`);
    return data;
  },
};
