export interface RelieefCamp {
  camp_id: number;
  disaster_id: number;
  camp_name: string;
  camp_type: 'Temporary Shelter' | 'Medical Camp' | 'Food Distribution Center' | 'Multi-Purpose';
  location_address: string;
  location_district: string;
  total_capacity: number;
  current_occupancy: number;
  camp_status: 'Setting Up' | 'Operational' | 'Full' | 'Closed';
  camp_manager_name: string;
  camp_contact_phone: string;
  opened_date: string;
  closed_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface CampCreateRequest {
  disaster_id: number;
  camp_name: string;
  camp_type: string;
  location_address: string;
  location_district: string;
  total_capacity: number;
  camp_manager_name: string;
  camp_contact_phone: string;
  opened_date: string;
}

export interface CampWithStats extends RelieefCamp {
  availability_count: number;
  utilization_rate: number;
  critical_victims_count: number;
  low_resource_count: number;
}
