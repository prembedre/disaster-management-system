import axiosInstance from './axiosInstance';
import { Victim, VictimCreateRequest, VictimUpdateRequest, PaginatedResponse } from '../types';

export const victimApi = {
  getVictims: async (disasterId?: number, page = 1, limit = 10, filters?: any): Promise<PaginatedResponse<Victim>> => {
    const { data } = await axiosInstance.get('/victims', {
      params: { disaster_id: disasterId, page, limit, ...filters },
    });
    return data;
  },

  getVictim: async (victimId: number): Promise<Victim> => {
    const { data } = await axiosInstance.get(`/victims/${victimId}`);
    return data.data;
  },

  createVictim: async (payload: VictimCreateRequest): Promise<Victim> => {
    const { data } = await axiosInstance.post('/victims', payload);
    return data.data;
  },

  updateVictim: async (victimId: number, payload: VictimUpdateRequest): Promise<Victim> => {
    const { data } = await axiosInstance.put(`/victims/${victimId}`, payload);
    return data.data;
  },

  transferVictim: async (victimId: number, newCampId: number) => {
    const { data } = await axiosInstance.post(`/victims/${victimId}/transfer`, { camp_id: newCampId });
    return data.data;
  },

  getCriticalVictims: async (disasterId: number) => {
    const { data } = await axiosInstance.get('/victims/critical', {
      params: { disaster_id: disasterId },
    });
    return data.data;
  },

  deleteVictim: async (victimId: number) => {
    const { data } = await axiosInstance.delete(`/victims/${victimId}`);
    return data;
  },
};
