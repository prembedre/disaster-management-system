import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { RelieefCamp, CampWithStats, PaginatedResponse } from '../../types';

interface CampsState {
  data: CampWithStats[];
  currentCamp: CampWithStats | null;
  loading: boolean;
  error: string | null;
  pagination: any;
}

const initialState: CampsState = {
  data: [],
  currentCamp: null,
  loading: false,
  error: null,
  pagination: {},
};

const campsSlice = createSlice({
  name: 'camps',
  initialState,
  reducers: {
    setCamps: (state, action: PayloadAction<PaginatedResponse<CampWithStats>>) => {
      state.data = action.payload.data;
      state.pagination = action.payload.pagination;
    },
    setCurrentCamp: (state, action: PayloadAction<CampWithStats>) => {
      state.currentCamp = action.payload;
    },
    addCamp: (state, action: PayloadAction<CampWithStats>) => {
      state.data.unshift(action.payload);
    },
    updateCamp: (state, action: PayloadAction<CampWithStats>) => {
      const index = state.data.findIndex((c) => c.camp_id === action.payload.camp_id);
      if (index !== -1) {
        state.data[index] = action.payload;
      }
      if (state.currentCamp?.camp_id === action.payload.camp_id) {
        state.currentCamp = action.payload;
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

export const { setCamps, setCurrentCamp, addCamp, updateCamp, setLoading, setError } =
  campsSlice.actions;
export default campsSlice.reducer;
