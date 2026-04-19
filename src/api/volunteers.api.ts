import axiosInstance from './axiosInstance';
import { Volunteer, VolunteerAssignment, VolunteerAssignmentRequest, PaginatedResponse } from '../types';

export const volunteerApi = {
  getVolunteers: async (page = 1, limit = 10, filters?: any): Promise<PaginatedResponse<Volunteer>> => {
    const { data } = await axiosInstance.get('/volunteers', {
      params: { page, limit, ...filters },
    });
    return data;
  },

  getVolunteer: async (volunteerId: number): Promise<Volunteer> => {
    const { data } = await axiosInstance.get(`/volunteers/${volunteerId}`);
    return data.data;
  },

  createVolunteer: async (payload: Partial<Volunteer>): Promise<Volunteer> => {
    const { data } = await axiosInstance.post('/volunteers', payload);
    return data.data;
  },

  updateVolunteer: async (volunteerId: number, payload: Partial<Volunteer>): Promise<Volunteer> => {
    const { data } = await axiosInstance.put(`/volunteers/${volunteerId}`, payload);
    return data.data;
  },

  // Volunteer assignments
  getAssignments: async (volunteerId?: number, page = 1, limit = 10) => {
    const { data } = await axiosInstance.get('/volunteer-assignments', {
      params: { volunteer_id: volunteerId, page, limit },
    });
    return data;
  },

  assignVolunteer: async (payload: VolunteerAssignmentRequest): Promise<VolunteerAssignment> => {
    const { data } = await axiosInstance.post('/volunteer-assignments', payload);
    return data.data;
  },

  completeAssignment: async (assignmentId: number) => {
    const { data } = await axiosInstance.post(`/volunteer-assignments/${assignmentId}/complete`);
    return data.data;
  },

  // Get volunteer workload
  getWorkload: async (volunteerId: number) => {
    const { data } = await axiosInstance.get(`/volunteers/${volunteerId}/workload`);
    return data.data;
  },
};
