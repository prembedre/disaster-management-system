import axiosInstance from './axiosInstance';

export const reportApi = {
  // Get disaster comprehensive report
  getDisasterReport: async (disasterId: number) => {
    const { data } = await axiosInstance.get(`/reports/disaster/${disasterId}`);
    return data.data;
  },

  // Get camp report
  getCampReport: async (campId: number) => {
    const { data } = await axiosInstance.get(`/reports/camp/${campId}`);
    return data.data;
  },

  // Get resource report
  getResourceReport: async (disasterId: number) => {
    const { data } = await axiosInstance.get(`/reports/resources/${disasterId}`);
    return data.data;
  },

  // Export report to PDF
  exportReportPDF: async (type: 'disaster' | 'camp' | 'resource', id: number) => {
    const { data } = await axiosInstance.get(
      `/reports/export/${type}/${id}`,
      { responseType: 'blob' }
    );
    return data;
  },

  // Get dashboard analytics
  getDashboardAnalytics: async () => {
    const { data } = await axiosInstance.get('/analytics/dashboard');
    return data.data;
  },

  // Get alerts
  getAlerts: async (page = 1, limit = 10, resolved = false) => {
    const { data } = await axiosInstance.get('/alerts', {
      params: { page, limit, is_resolved: resolved },
    });
    return data;
  },

  // Resolve alert
  resolveAlert: async (alertId: number) => {
    const { data } = await axiosInstance.put(`/alerts/${alertId}`, { is_resolved: true });
    return data.data;
  },
};
