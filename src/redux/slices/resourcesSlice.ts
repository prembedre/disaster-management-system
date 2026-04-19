import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Resource, CampResource } from '../../types';

interface ResourcesState {
  resources: Resource[];
  campResources: CampResource[];
  loading: boolean;
  error: string | null;
}

const initialState: ResourcesState = {
  resources: [],
  campResources: [],
  loading: false,
  error: null,
};

const resourcesSlice = createSlice({
  name: 'resources',
  initialState,
  reducers: {
    setResources: (state, action: PayloadAction<Resource[]>) => {
      state.resources = action.payload;
    },
    setCampResources: (state, action: PayloadAction<CampResource[]>) => {
      state.campResources = action.payload;
    },
    updateCampResource: (state, action: PayloadAction<CampResource>) => {
      const index = state.campResources.findIndex(
        (cr) => cr.camp_resource_id === action.payload.camp_resource_id
      );
      if (index !== -1) {
        state.campResources[index] = action.payload;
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

export const { setResources, setCampResources, updateCampResource, setLoading, setError } =
  resourcesSlice.actions;
export default resourcesSlice.reducer;
