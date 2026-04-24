export type ProfileType = 'candidate' | 'college' | 'company' | 'creator'
export type TrustTier = 'bronze' | 'silver' | 'gold' | 'apex'
export type SkillVerificationStatus = 'ai_verified' | 'course_backed' | 'digilocker_backed' | 'endorsed' | 'claimed'
export type CompanyTrustStatus = 'verified' | 'caution' | 'under_review' | 'unverified'

export interface Skill {
  id: number;
  name: string;
}

export interface SkillOnProfile {
  id: number
  skill: Skill
  verification_status: SkillVerificationStatus
  verification_source: string
  endorsement_count: number
}

export interface TrustIntelligenceData {
  tier: TrustTier
  score: number
  max_score: number
  identity_verified: boolean
  education_verified: boolean
  skills_verified_count: number
  skills_total_count: number
  background_check_clear: boolean
  courses_completed: number
  next_tier: TrustTier | null
  next_tier_requirement: string
}

export interface Experience {
    id: number;
    role_title: string;
    company_name: string;
    company_profile?: CompanyProfile;
    is_current: boolean;
    start_date: string;
    end_date?: string;
    description: string;
    is_digilocker_verified: boolean;
}

export interface Education {
    id: number;
    degree: string;
    institution_name: string;
    institution_profile?: CollegeProfile;
    start_year: number;
    end_year?: number;
    cgpa_or_percentage: string;
    is_college_verified: boolean;
}

export interface DirectOpportunityEligibility {
    id: number;
    company_name: string;
    course_name: string;
    role: string;
    completed_date: string;
    badge_label: string;
}

export interface CandidateProfile {
  id: number
  username: string
  profile_type: 'candidate'
  display_name: string
  avatar_url: string
  banner_url: string
  headline: string
  bio: string
  location: string
  target_role: string
  open_to: string[]
  available_from: string | null
  is_open_to_work: boolean
  trust_intelligence: TrustIntelligenceData
  signal_strength_percent: number
  signal_strength_breakdown: Record<string, boolean | number>
  skills: SkillOnProfile[]
  experiences: Experience[]
  education: Education[]
  direct_opportunity_eligibilities: DirectOpportunityEligibility[]
  portfolio_count: number
  endorsement_count: number
  follower_count: number
  is_connected: boolean
  is_own_profile: boolean
  resume_url: string | null
}

export interface CollegeProgramme {
    id: number;
    name: string;
    duration_years: number;
    fees_per_year_inr?: number;
    total_seats?: number;
    is_applications_open: boolean;
    apply_url: string;
}

export interface CollegeProfile {
  id: number
  username: string
  profile_type: 'college'
  display_name: string
  logo_url: string
  banner_url: string
  description: string
  location: string
  is_coresetu_verified: boolean
  affiliation: string
  naac_grade: string
  students_on_platform: number
  placement_rate_percent: number
  avg_package_lpa: number
  highest_package_lpa: number
  median_days_to_placement: number
  total_placements_via_coresetu: number
  programmes: CollegeProgramme[]
  is_connected: boolean
  is_own_profile: boolean
}

export interface CompanyTrustBreakdown {
    identity_verified: boolean;
    response_rate: number;
    offer_integrity: number;
    candidate_rating: number;
    payment_verified: boolean;
    active_recruiter: boolean;
}

export interface CompanyBenefit {
    id: number;
    label: string;
    icon_key: string;
}

export interface CompanyProfile {
  id: number
  username: string
  profile_type: 'company'
  display_name: string
  logo_url: string
  banner_url: string
  tagline: string
  description: string
  industry: string
  company_size: string
  founded_year: number | null
  headquarters: string
  is_legally_verified: boolean
  trust_score_status: CompanyTrustStatus
  trust_score_breakdown: CompanyTrustBreakdown
  active_job_count: number
  total_hires_via_coresetu: number
  avg_response_time_days: number
  benefits: CompanyBenefit[]
  is_connected: boolean
  is_own_profile: boolean
}

export interface CreatorOutcomeRecord {
    id: number;
    role_title: string;
    company_name: string;
    hired_month_year: string;
    source_course_title: string;
    is_coresetu_verified: boolean;
}

export interface CreatorProfile {
  id: number
  username: string
  profile_type: 'creator'
  display_name: string
  avatar_url: string
  banner_url: string
  bio: string
  tagline: string
  expertise_areas: Skill[]
  years_of_experience: number
  past_employers: string
  is_verified: boolean
  total_learners: number
  total_courses_published: number
  avg_completion_rate_percent: number
  total_students_placed: number
  avg_learner_rating: number
  outcome_records: CreatorOutcomeRecord[]
  is_subscribed: boolean
  subscriber_count: number
  is_own_profile: boolean
}

export type AnyProfile = CandidateProfile | CollegeProfile | CompanyProfile | CreatorProfile

export type ProfileNotificationType =
  | 'endorsement_received'
  | 'connection_request'
  | 'skill_verified'
  | 'profile_view_digest'

export interface ResumeStatus {
  status: 'pending' | 'ready' | 'failed'
  resume_url: string | null
  last_generated: string | null
}
