import { useDispatch, useSelector } from 'react-redux';
import { useCallback } from 'react';
import { victimApi } from '../api/victims.api';
import { setVictims, setCurrentVictim, setLoading, setError } from '../redux/slices/victimsSlice';
import { VictimCreateRequest, VictimUpdateRequest } from '../types';

export const useVictims = () => {
  const dispatch = useDispatch();
  const { data: victims, currentVictim, loading, error } = useSelector((state: any) => state.victims);

  const fetchVictims = useCallback(async (disasterId?: number, page = 1, limit = 10, filters?: any) => {
    dispatch(setLoading(true));
    try {
      const response = await victimApi.getVictims(disasterId, page, limit, filters);
      dispatch(setVictims(response));
    } catch (err: any) {
      dispatch(setError(err.message));
    } finally {
      dispatch(setLoading(false));
    }
  }, [dispatch]);

  const fetchVictim = useCallback(async (id: number) => {
    dispatch(setLoading(true));
    try {
      const victim = await victimApi.getVictim(id);
      dispatch(setCurrentVictim(victim));
    } catch (err: any) {
      dispatch(setError(err.message));
    } finally {
      dispatch(setLoading(false));
    }
  }, [dispatch]);

  const createVictim = useCallback(async (payload: VictimCreateRequest) => {
    try {
      const newVictim = await victimApi.createVictim(payload);
      return { success: true, data: newVictim };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, []);

  const updateVictim = useCallback(async (id: number, payload: VictimUpdateRequest) => {
    try {
      const updated = await victimApi.updateVictim(id, payload);
      return { success: true, data: updated };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, []);

  const transferVictim = useCallback(async (victimId: number, newCampId: number) => {
    try {
      const result = await victimApi.transferVictim(victimId, newCampId);
      return { success: true, data: result };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, []);

  const fetchCriticalVictims = useCallback(async (disasterId: number) => {
    try {
      const criticalVictims = await victimApi.getCriticalVictims(disasterId);
      return { success: true, data: criticalVictims };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, []);

  const deleteVictim = useCallback(async (id: number) => {
    try {
      await victimApi.deleteVictim(id);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, []);

  return {
    victims,
    currentVictim,
    loading,
    error,
    fetchVictims,
    fetchVictim,
    createVictim,
    updateVictim,
    transferVictim,
    fetchCriticalVictims,
    deleteVictim,
  };
};
