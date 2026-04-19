export interface Victim {
  victim_id: number;
  disaster_id: number;
  camp_id: number | null;
  full_name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  contact_phone: string;
  family_size: number;
  medical_condition: string | null;
  priority_level: 'Low' | 'Medium' | 'High' | 'Critical';
  status: 'Rescued' | 'In Camp' | 'Hospitalized' | 'Relocated' | 'Deceased' | 'Missing';
  rescue_date: string;
  special_needs: string | null;
  created_at: string;
  updated_at: string;
}

export interface VictimCreateRequest {
  disaster_id: number;
  full_name: string;
  age: number;
  gender: string;
  contact_phone: string;
  family_size: number;
  medical_condition?: string;
  priority_level?: string;
  special_needs?: string;
}

export interface VictimUpdateRequest extends Partial<VictimCreateRequest> {
  camp_id?: number | null;
  status?: string;
}
