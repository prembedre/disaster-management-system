import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Victim, PaginatedResponse } from '../../types';

interface VictimsState {
  data: Victim[];
  currentVictim: Victim | null;
  loading: boolean;
  error: string | null;
  pagination: any;
}

const initialState: VictimsState = {
  data: [],
  currentVictim: null,
  loading: false,
  error: null,
  pagination: {},
};

const victimsSlice = createSlice({
  name: 'victims',
  initialState,
  reducers: {
    setVictims: (state, action: PayloadAction<PaginatedResponse<Victim>>) => {
      state.data = action.payload.data;
      state.pagination = action.payload.pagination;
    },
    setCurrentVictim: (state, action: PayloadAction<Victim>) => {
      state.currentVictim = action.payload;
    },
    addVictim: (state, action: PayloadAction<Victim>) => {
      state.data.unshift(action.payload);
    },
    updateVictim: (state, action: PayloadAction<Victim>) => {
      const index = state.data.findIndex((v) => v.victim_id === action.payload.victim_id);
      if (index !== -1) {
        state.data[index] = action.payload;
      }
      if (state.currentVictim?.victim_id === action.payload.victim_id) {
        state.currentVictim = action.payload;
      }
    },
    removeVictim: (state, action: PayloadAction<number>) => {
      state.data = state.data.filter((v) => v.victim_id !== action.payload);
      if (state.currentVictim?.victim_id === action.payload) {
        state.currentVictim = null;
      }
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    setError: (state, action: PayloadAction<string>) => {
      state.error = action.payload;
      state.loading = false;
    },
  },
});

export const { setVictims, setCurrentVictim, addVictim, updateVictim, removeVictim, setLoading, setError } =
  victimsSlice.actions;
export default victimsSlice.reducer;
