import { create } from 'zustand';

interface UserProfile {
  user_id: string;
  name: string;
  age?: number;
  height?: number;
  current_weight?: number;
  goal_weight?: number;
  fitness_goal: string;
  activity_level: string;
}

interface UserStore {
  profile: UserProfile | null;
  setProfile: (profile: UserProfile) => void;
  updateProfile: (updates: Partial<UserProfile>) => void;
}

export const useUserStore = create<UserStore>((set) => ({
  profile: null,
  setProfile: (profile) => set({ profile }),
  updateProfile: (updates) =>
    set((state) => ({
      profile: state.profile ? { ...state.profile, ...updates } : null,
    })),
}));
