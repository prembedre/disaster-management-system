import axiosInstance from './axiosInstance';
import { Resource, CampResource, ResourceDistribution, ResourceAllocationRequest } from '../types';

export const resourceApi = {
  // Get all resources
  getResources: async (): Promise<Resource[]> => {
    const { data } = await axiosInstance.get('/resources');
    return data.data;
  },

  // Get camp resources
  getCampResources: async (campId: number) => {
    const { data } = await axiosInstance.get(`/camp-resources`, {
      params: { camp_id: campId },
    });
    return data.data;
  },

  // Allocate resources by priority (core procedure call)
  allocateResourcesByPriority: async (payload: ResourceAllocationRequest) => {
    const { data } = await axiosInstance.post('/resources/allocate-by-priority', payload);
    return data.data;
  },

  // Restock camp resource
  restockResource: async (campId: number, resourceId: number, quantity: number) => {
    const { data } = await axiosInstance.post(`/camp-resources/${campId}/${resourceId}/restock`, {
      quantity,
    });
    return data.data;
  },

  // Get resource distributions
  getDistributions: async (campId?: number, page = 1, limit = 10) => {
    const { data } = await axiosInstance.get('/distributions', {
      params: { camp_id: campId, page, limit },
    });
    return data;
  },

  // Get resource shortage alerts
  getShortages: async (disasterId: number) => {
    const { data } = await axiosInstance.get('/resources/shortages', {
      params: { disaster_id: disasterId },
    });
    return data.data;
  },

  // Distribute resource to victim
  distributeToVictim: async (campResourceId: number, victimId: number, quantity: number, volunteerId?: number) => {
    const { data } = await axiosInstance.post('/distributions', {
      camp_resource_id: campResourceId,
      victim_id: victimId,
      quantity_distributed: quantity,
      distributed_by_volunteer_id: volunteerId,
    });
    return data.data;
  },
};
