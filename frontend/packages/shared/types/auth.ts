export interface User {
    id: string;
    email: string;
    username?: string;
    name?: string;
    avatar?: string;
    profileType?: 'jobseeker' | 'company' | 'college' | 'creator';
    provider?: 'email' | 'google' | 'linkedin' | 'github';
}

export interface LoginCredentials {
    email: string;
    password: string;
}

export interface RegisterData extends LoginCredentials {
    name: string;
}

export interface AuthResponse {
    user: User;
    accessToken?: string;
    refreshToken?: string;
}
