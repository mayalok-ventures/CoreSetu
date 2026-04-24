import { AnyProfile, ProfileType } from '../../types/profile.types'

export function detectProfileType(profileData: AnyProfile): ProfileType {
  return profileData.profile_type
}
