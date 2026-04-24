import axios from 'axios';
import { AnyProfile } from '../../types/profile.types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

export const profileService = {
  getProfileByUsername: async (username: string): Promise<AnyProfile> => {
    const response = await axios.get(`${API_BASE_URL}/profiles/${username}/`);
    return response.data;
  },
  
  getMeProfile: async (type: string): Promise<AnyProfile> => {
    // This assumes the auth token is managed by an interceptor in a real app
    const response = await axios.get(`${API_BASE_URL}/profiles/me/${type}/`);
    return response.data;
  }
};
