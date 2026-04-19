export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  timestamp: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    total_pages: number;
  };
}

export interface Alert {
  alert_id: number;
  disaster_id: number;
  camp_id: number | null;
  alert_type: 'Camp Full' | 'Low Resource' | 'Critical Victim' | 'New Disaster' | 'Team Deployed' | 'Resource Expired' | 'Custom';
  severity: 'Info' | 'Warning' | 'Critical';
  message: string;
  is_resolved: boolean;
  generated_at: string;
  resolved_at: string | null;
}

export interface FilterParams {
  page?: number;
  limit?: number;
  sort_by?: string;
  sort_order?: 'ASC' | 'DESC';
  search?: string;
  status?: string;
  priority?: string;
  disaster_id?: number;
  camp_id?: number;
}
