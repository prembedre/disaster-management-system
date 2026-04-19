import { useDispatch, useSelector } from 'react-redux';
import { useCallback, useEffect } from 'react';
import { disasterApi } from '../api/disasters.api';
import { setDisasters, setCurrentDisaster, setLoading, setError } from '../redux/slices/disastersSlice';
import { Disaster, DisasterCreateRequest, FilterParams } from '../types';

export const useDisasters = () => {
  const dispatch = useDispatch();
  const { data: disasters, currentDisaster, loading, error, pagination } = useSelector((state: any) => state.disasters);

  const fetchDisasters = useCallback(
    async (page: number = 1, limit: number = 10, filters?: FilterParams) => {
      dispatch(setLoading(true));
      try {
        const response = await disasterApi.getDisasters(page, limit, filters);
        dispatch(setDisasters(response as any)); // Bypassing generic typing since response is correctly structured
      } catch (err: any) {
        dispatch(setError(err.response?.data?.message || 'Failed to fetch disasters'));
        // Mock fallback if backend is not connected
        dispatch(setDisasters({
          data: [
            {
              disaster_id: 1,
              disaster_name: 'Summer Wildfires - Region Alpha',
              disaster_type: 'Wildfire',
              severity_level: 'High',
              location_state: 'California',
              location_district: 'NorCal',
              start_date: new Date().toISOString(),
              end_date: null,
              description: 'Massive wildfires spreading across northern regions.',
              status: 'Active',
              estimated_affected_population: 15400,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            },
            {
              disaster_id: 2,
              disaster_name: 'Monsoon Flooding - Coastal Belt',
              disaster_type: 'Flood',
              severity_level: 'Critical',
              location_state: 'Kerala',
              location_district: 'Ernakulam',
              start_date: new Date().toISOString(),
              end_date: null,
              description: 'Heavy continuous rainfall causing severe flooding.',
              status: 'Active',
              estimated_affected_population: 250000,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            }
          ],
          pagination: { total: 2, page: 1, limit: 10, total_pages: 1 }
        }));
      } finally {
        dispatch(setLoading(false));
      }
    },
    [dispatch]
  );

  const fetchDisaster = useCallback(async (id: number) => {
    dispatch(setLoading(true));
    try {
      const disaster = await disasterApi.getDisaster(id);
      dispatch(setCurrentDisaster(disaster));
    } catch (err: any) {
      dispatch(setError(err.message));
    } finally {
      dispatch(setLoading(false));
    }
  }, [dispatch]);

  const createDisaster = useCallback(async (payload: DisasterCreateRequest) => {
    try {
      const newDisaster = await disasterApi.createDisaster(payload);
      return { success: true, data: newDisaster };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, []);

  const updateExistingDisaster = useCallback(async (id: number, payload: Partial<DisasterCreateRequest>) => {
    try {
      const updated = await disasterApi.updateDisaster(id, payload);
      return { success: true, data: updated };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, []);

  return {
    disasters,
    currentDisaster,
    loading,
    error,
    pagination,
    fetchDisasters,
    fetchDisaster,
    createDisaster,
    updateExistingDisaster,
  };
};
