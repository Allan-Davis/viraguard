import { create } from 'zustand';

interface User {
  id: string;
  name: string;
  phone: string;
  email?: string;
  role: 'PATIENT' | 'DOCTOR' | 'ADMIN';
  patientProfile?: any;
  doctorProfile?: any;
}

interface AuthStore {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  setAuth: (user: User, token: string) => void;
  logout: () => void;
  loadFromStorage: () => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  token: null,
  isLoading: true,
  setAuth: (user, token) => {
    localStorage.setItem('vg_token', token);
    localStorage.setItem('vg_user', JSON.stringify(user));
    set({ user, token, isLoading: false });
  },
  logout: () => {
    localStorage.removeItem('vg_token');
    localStorage.removeItem('vg_user');
    set({ user: null, token: null });
    window.location.href = '/login';
  },
  loadFromStorage: () => {
    try {
      const token = localStorage.getItem('vg_token');
      const userStr = localStorage.getItem('vg_user');
      if (token && userStr) {
        set({ user: JSON.parse(userStr), token, isLoading: false });
      } else {
        set({ isLoading: false });
      }
    } catch {
      set({ isLoading: false });
    }
  },
}));
