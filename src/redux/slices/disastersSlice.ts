import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Disaster, PaginatedResponse } from '../../types';

interface DisastersState {
  data: Disaster[];
  currentDisaster: Disaster | null;
  loading: boolean;
  error: string | null;
  pagination: any;
}

const initialState: DisastersState = {
  data: [],
  currentDisaster: null,
  loading: false,
  error: null,
  pagination: {},
};

const disastersSlice = createSlice({
  name: 'disasters',
  initialState,
  reducers: {
    setDisasters: (state, action: PayloadAction<PaginatedResponse<Disaster>>) => {
      state.data = action.payload.data;
      state.pagination = action.payload.pagination;
    },
    setCurrentDisaster: (state, action: PayloadAction<Disaster>) => {
      state.currentDisaster = action.payload;
    },
    addDisaster: (state, action: PayloadAction<Disaster>) => {
      state.data.unshift(action.payload);
    },
    updateDisaster: (state, action: PayloadAction<Disaster>) => {
      const index = state.data.findIndex((d) => d.disaster_id === action.payload.disaster_id);
      if (index !== -1) {
        state.data[index] = action.payload;
      }
      if (state.currentDisaster?.disaster_id === action.payload.disaster_id) {
        state.currentDisaster = action.payload;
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

export const { setDisasters, setCurrentDisaster, addDisaster, updateDisaster, setLoading, setError } =
  disastersSlice.actions;
export default disastersSlice.reducer;
