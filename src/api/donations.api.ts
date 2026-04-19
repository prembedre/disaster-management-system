import axiosInstance from './axiosInstance';
import { Donation, DonationCreateRequest, PaginatedResponse } from '../types';

export const donationApi = {
  getDonations: async (disasterId?: number, page = 1, limit = 10): Promise<PaginatedResponse<Donation>> => {
    const { data } = await axiosInstance.get('/donations', {
      params: { disaster_id: disasterId, page, limit },
    });
    return data;
  },

  getDonation: async (donationId: number): Promise<Donation> => {
    const { data } = await axiosInstance.get(`/donations/${donationId}`);
    return data.data;
  },

  createDonation: async (payload: DonationCreateRequest): Promise<Donation> => {
    const { data } = await axiosInstance.post('/donations', payload);
    return data.data;
  },

  acknowledgeDonation: async (donationId: number) => {
    const { data } = await axiosInstance.post(`/donations/${donationId}/acknowledge`);
    return data.data;
  },

  // Get donation summary
  getDonationSummary: async (disasterId: number) => {
    const { data } = await axiosInstance.get(`/donations/summary/${disasterId}`);
    return data.data;
  },
};
