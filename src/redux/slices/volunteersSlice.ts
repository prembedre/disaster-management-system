import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Volunteer, VolunteerAssignment, PaginatedResponse } from '../../types';

interface VolunteersState {
  data: Volunteer[];
  currentVolunteer: Volunteer | null;
  assignments: VolunteerAssignment[];
  loading: boolean;
  error: string | null;
  pagination: any;
}

const initialState: VolunteersState = {
  data: [],
  currentVolunteer: null,
  assignments: [],
  loading: false,
  error: null,
  pagination: {},
};

const volunteersSlice = createSlice({
  name: 'volunteers',
  initialState,
  reducers: {
    setVolunteers: (state, action: PayloadAction<PaginatedResponse<Volunteer>>) => {
      state.data = action.payload.data;
      state.pagination = action.payload.pagination;
    },
    setCurrentVolunteer: (state, action: PayloadAction<Volunteer>) => {
      state.currentVolunteer = action.payload;
    },
    addVolunteer: (state, action: PayloadAction<Volunteer>) => {
      state.data.unshift(action.payload);
    },
    updateVolunteer: (state, action: PayloadAction<Volunteer>) => {
      const index = state.data.findIndex((v) => v.volunteer_id === action.payload.volunteer_id);
      if (index !== -1) {
        state.data[index] = action.payload;
      }
      if (state.currentVolunteer?.volunteer_id === action.payload.volunteer_id) {
        state.currentVolunteer = action.payload;
      }
    },
    setAssignments: (state, action: PayloadAction<VolunteerAssignment[]>) => {
      state.assignments = action.payload;
    },
    addAssignment: (state, action: PayloadAction<VolunteerAssignment>) => {
      state.assignments.unshift(action.payload);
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

export const {
  setVolunteers,
  setCurrentVolunteer,
  addVolunteer,
  updateVolunteer,
  setAssignments,
  addAssignment,
  setLoading,
  setError,
} = volunteersSlice.actions;
export default volunteersSlice.reducer;
