export interface Volunteer {
  volunteer_id: number;
  full_name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  contact_phone: string;
  contact_email: string;
  skills: string[];
  availability_status: 'Available' | 'Assigned' | 'On Leave' | 'Inactive';
  blood_group: 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';
  id_proof_type: string;
  id_proof_number: string;
  created_at: string;
  updated_at: string;
}

export interface VolunteerAssignment {
  assignment_id: number;
  volunteer_id: number;
  disaster_id: number;
  camp_id: number | null;
  team_id: number | null;
  role_assigned: string;
  shift_start: string;
  shift_end: string | null;
  assignment_status: 'Active' | 'Completed' | 'Cancelled';
  created_at: string;
}

export interface VolunteerAssignmentRequest {
  volunteer_id: number;
  disaster_id: number;
  camp_id?: number | null;
  team_id?: number | null;
  role_assigned: string;
  shift_start: string;
  shift_end?: string;
}
