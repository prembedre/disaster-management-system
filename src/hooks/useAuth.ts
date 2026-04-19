import { useDispatch, useSelector } from 'react-redux';
import { useCallback } from 'react';
import { login, logout, setUser } from '../redux/slices/authSlice';
import axiosInstance from '../api/axiosInstance';
import { LoginRequest, User } from '../types';

export const useAuth = () => {
  const dispatch = useDispatch();
  const { user, token, isLoading, error } = useSelector((state: any) => state.auth);

  const handleLogin = useCallback(
    async (credentials: LoginRequest) => {
      const userStr = credentials.username.trim().toLowerCase();
      const passStr = credentials.password.trim();
      
      // Temporary Mock Login for Frontend Development since backend is not connected
      if (userStr === 'admin' && passStr === 'password') {
        const mockData = {
          token: 'mock-jwt-token-12345',
          expires_in: 3600,
          user: {
            user_id: 1,
            username: 'admin',
            email: 'admin@relief.org',
            role: 'Admin' as any, // bypassing strict typescript for the mock string
            full_name: 'System Administrator',
            is_active: true
          }
        };
        localStorage.setItem('authToken', mockData.token);
        localStorage.setItem('user', JSON.stringify(mockData.user));
        dispatch(login(mockData));
        return { success: true };
      }

      try {
        const { data } = await axiosInstance.post('/auth/login', credentials);
        localStorage.setItem('authToken', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        dispatch(login(data));
        return { success: true };
      } catch (err: any) {
        const message = err.response?.data?.message || 'Login failed - backend not connected. Try admin / password';
        return { success: false, error: message };
      }
    },
    [dispatch]
  );

  const handleLogout = useCallback(() => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    dispatch(logout());
  }, [dispatch]);

  // redux-persist stores a _persist key on the persisted slice
  const isRehydrated = useSelector((state: any) => state.auth._persist?.rehydrated ?? true);

  return {
    user,
    token,
    isLoading,
    error,
    login: handleLogin,
    logout: handleLogout,
    isAuthenticated: !!token,
    isRehydrated,
  };
};
