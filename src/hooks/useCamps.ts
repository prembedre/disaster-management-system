import { useDispatch, useSelector } from 'react-redux';
import { useCallback } from 'react';
import { campApi } from '../api/camps.api';
import { setCamps, setCurrentCamp, setLoading, setError } from '../redux/slices/campsSlice';
import { CampCreateRequest } from '../types';

export const useCamps = () => {
  const dispatch = useDispatch();
  const { data: camps, currentCamp, loading, error } = useSelector((state: any) => state.camps);

  const fetchCamps = useCallback(async (disasterId?: number, page = 1, limit = 10) => {
    dispatch(setLoading(true));
    try {
      const response = await campApi.getCamps(disasterId, page, limit);
      dispatch(setCamps(response));
    } catch (err: any) {
      dispatch(setError(err.message));
    } finally {
      dispatch(setLoading(false));
    }
  }, [dispatch]);

  const fetchCamp = useCallback(async (id: number) => {
    dispatch(setLoading(true));
    try {
      const camp = await campApi.getCamp(id);
      dispatch(setCurrentCamp(camp));
    } catch (err: any) {
      dispatch(setError(err.message));
    } finally {
      dispatch(setLoading(false));
    }
  }, [dispatch]);

  const createCamp = useCallback(async (payload: CampCreateRequest) => {
    try {
      const newCamp = await campApi.createCamp(payload);
      return { success: true, data: newCamp };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, []);

  const updateCamp = useCallback(async (id: number, payload: Partial<CampCreateRequest>) => {
    try {
      const updated = await campApi.updateCamp(id, payload);
      return { success: true, data: updated };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, []);

  const closeCamp = useCallback(async (id: number) => {
    try {
      const closed = await campApi.closeCamp(id);
      return { success: true, data: closed };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, []);

  const fetchCampResources = useCallback(async (campId: number) => {
    try {
      const resources = await campApi.getCampResources(campId);
      return { success: true, data: resources };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, []);

  const fetchCampVictims = useCallback(async (campId: number, page = 1, limit = 10) => {
    try {
      const response = await campApi.getCampVictims(campId, page, limit);
      return { success: true, data: response };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, []);

  return {
    camps,
    currentCamp,
    loading,
    error,
    fetchCamps,
    fetchCamp,
    createCamp,
    updateCamp,
    closeCamp,
    fetchCampResources,
    fetchCampVictims,
  };
};
