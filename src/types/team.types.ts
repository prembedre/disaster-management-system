export interface RescueTeam {
  team_id: number;
  disaster_id: number;
  team_name: string;
  team_type: 'Search and Rescue' | 'Medical' | 'Evacuation' | 'Supply Distribution' | 'Engineering' | 'Communication';
  organization: string;
  team_leader_name: string;
  team_leader_contact: string;
  member_count: number;
  deployment_status: 'Standby' | 'Deployed' | 'On Mission' | 'Returned' | 'Decommissioned';
  deployment_date: string | null;
  area_assigned: string | null;
  created_at: string;
  updated_at: string;
}

export interface TeamCreateRequest {
  disaster_id: number;
  team_name: string;
  team_type: string;
  organization: string;
  team_leader_name: string;
  team_leader_contact: string;
  member_count: number;
}
