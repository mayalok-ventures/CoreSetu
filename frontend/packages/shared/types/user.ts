export interface User {
  id: string;
  email: string;
  username?: string;
  name?: string;
  avatar?: string;
  bannerImage?: string;
  headline?: string;
  bio?: string;
  location?: string;
  website?: string;
  profileType?: 'jobseeker' | 'company' | 'college' | 'creator';
  provider?: 'email' | 'google' | 'linkedin' | 'github';
  postCount?: number;
  createdAt?: string;
}
