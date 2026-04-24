export interface VerificationStatus {
  identity?: boolean;
  email?: boolean;
  phone?: boolean;
  role?: boolean;
  skills?: boolean;
  education?: boolean;
  background?: boolean;
  employer?: boolean;
  institution?: boolean;
  creator?: boolean;
}

export interface Certificate {
  name: string;
  issuer: string;
  date?: string;
  url?: string;
  verified?: boolean;
}

export interface HiringRole {
  title: string;
  level?: string;
  location?: string;
  mode?: string;
}

export interface CultureInfo {
  environment?: string;
  values?: string;
  benefits?: string;
  vibe?: string;
}

export interface FeaturedContent {
  title: string;
  url: string;
  type?: string;
}

export interface Endorsement {
  fromUserId: string;
  fromName: string;
  skill: string;
  message?: string;
  date: string;
}

export interface ActivityStats {
  lastActiveAt?: string;
  avgResponseTime?: number;
  postingFrequency?: string;
  engagementQuality?: string;
  consistency?: string;
}

export interface ExperienceEntry {
  title: string;
  company: string;
  startDate: string;
  endDate?: string;
  current?: boolean;
  description?: string;
}

export interface EducationEntry {
  school: string;
  degree: string;
  field?: string;
  year?: string;
}

export interface SocialLinks {
  github?: string;
  linkedin?: string;
  twitter?: string;
}

export interface UserSettings {
  profilePublic?: boolean;
  showEmail?: boolean;
  showPhone?: boolean;
  pushNotifications?: boolean;
  emailNotifications?: boolean;
  darkMode?: boolean;
}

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
  phone?: string;
  company?: string;
  jobTitle?: string;
  profileType?: 'jobseeker' | 'company' | 'college' | 'creator';
  provider?: 'email' | 'google' | 'linkedin' | 'github';
  postCount?: number;
  createdAt?: string;
  updatedAt?: string;

  // Skills & Experience
  skills?: string[];
  socialLinks?: SocialLinks;
  experience?: ExperienceEntry[];
  education?: EducationEntry[];

  // Trust & Verification
  trustScore?: number;
  trustLevel?: 'silver' | 'gold' | 'apex';
  verification?: VerificationStatus;

  // Resume & Certificates
  resumeUrl?: string;
  resumeVerified?: boolean;
  certificates?: Certificate[];

  // Languages & Availability
  languages?: string[];
  availability?: 'open_to_work' | 'hiring' | 'not_looking' | 'not_set';
  interestTags?: string[];
  careerGoal?: string;

  // Company-specific
  industry?: string;
  teamSize?: string;
  hiringStatus?: 'actively_hiring' | 'hiring' | 'paused' | 'not_hiring' | 'not_set';
  hiringRoles?: HiringRole[];
  culture?: CultureInfo;

  // College-specific
  departments?: string[];
  placementActive?: boolean;
  affiliations?: string[];

  // Creator-specific
  expertiseAreas?: string[];
  featuredContent?: FeaturedContent[];

  // Activity Intelligence
  activityStats?: ActivityStats;

  // Endorsements
  endorsements?: Endorsement[];

  // Relationship counts (from API)
  followerCount?: number;
  followingCount?: number;
  connectionCount?: number;
  subscriberCount?: number;

  // Settings
  settings?: UserSettings;
}
