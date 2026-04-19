export interface Disaster {
  disaster_id: number;
  disaster_name: string;
  disaster_type: 'Flood' | 'Earthquake' | 'Cyclone' | 'Tsunami' | 'Drought' | 'Wildfire' | 'Landslide' | 'Pandemic' | 'Other';
  severity_level: 'Low' | 'Medium' | 'High' | 'Critical';
  location_state: string;
  location_district: string;
  location_coordinates?: string;
  start_date: string;
  end_date: string | null;
  status: 'Active' | 'Contained' | 'Resolved';
  estimated_affected_population: number;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface DisasterCreateRequest {
  disaster_name: string;
  disaster_type: string;
  severity_level: string;
  location_state: string;
  location_district: string;
  start_date: string;
  estimated_affected_population: number;
  description?: string;
}

export interface DisasterStats {
  total_victims: number;
  total_camps: number;
  total_rescue_teams: number;
  total_volunteers: number;
  total_donations: number;
  critical_victims: number;
}
