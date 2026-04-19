import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { RescueTeam, PaginatedResponse } from '../../types';

interface TeamsState {
  data: RescueTeam[];
  currentTeam: RescueTeam | null;
  loading: boolean;
  error: string | null;
  pagination: any;
}

const initialState: TeamsState = {
  data: [],
  currentTeam: null,
  loading: false,
  error: null,
  pagination: {},
};

const teamsSlice = createSlice({
  name: 'teams',
  initialState,
  reducers: {
    setTeams: (state, action: PayloadAction<PaginatedResponse<RescueTeam>>) => {
      state.data = action.payload.data;
      state.pagination = action.payload.pagination;
    },
    setCurrentTeam: (state, action: PayloadAction<RescueTeam>) => {
      state.currentTeam = action.payload;
    },
    addTeam: (state, action: PayloadAction<RescueTeam>) => {
      state.data.unshift(action.payload);
    },
    updateTeam: (state, action: PayloadAction<RescueTeam>) => {
      const index = state.data.findIndex((t) => t.team_id === action.payload.team_id);
      if (index !== -1) {
        state.data[index] = action.payload;
      }
      if (state.currentTeam?.team_id === action.payload.team_id) {
        state.currentTeam = action.payload;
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

export const { setTeams, setCurrentTeam, addTeam, updateTeam, setLoading, setError } =
  teamsSlice.actions;
export default teamsSlice.reducer;
