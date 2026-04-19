import axiosInstance from './axiosInstance';
import { RescueTeam, TeamCreateRequest, PaginatedResponse } from '../types';

export const teamApi = {
  getTeams: async (disasterId?: number, page = 1, limit = 10): Promise<PaginatedResponse<RescueTeam>> => {
    const { data } = await axiosInstance.get('/teams', {
      params: { disaster_id: disasterId, page, limit },
    });
    return data;
  },

  getTeam: async (teamId: number): Promise<RescueTeam> => {
    const { data } = await axiosInstance.get(`/teams/${teamId}`);
    return data.data;
  },

  createTeam: async (payload: TeamCreateRequest): Promise<RescueTeam> => {
    const { data } = await axiosInstance.post('/teams', payload);
    return data.data;
  },

  updateTeam: async (teamId: number, payload: Partial<TeamCreateRequest>): Promise<RescueTeam> => {
    const { data } = await axiosInstance.put(`/teams/${teamId}`, payload);
    return data.data;
  },

  deployTeam: async (teamId: number, areaAssigned: string) => {
    const { data } = await axiosInstance.post(`/teams/${teamId}/deploy`, { area_assigned: areaAssigned });
    return data.data;
  },

  returnTeam: async (teamId: number) => {
    const { data } = await axiosInstance.post(`/teams/${teamId}/return`);
    return data.data;
  },
};
