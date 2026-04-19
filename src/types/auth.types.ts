export interface User {
  user_id: number;
  username: string;
  email: string;
  role: 'Admin' | 'Camp Manager' | 'Volunteer Coordinator' | 'Volunteer';
  full_name: string;
  avatar_url?: string;
  last_login?: string;
  is_active: boolean;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse extends AuthResponse {
  expires_in: number;
}
