import { IsString, IsOptional, IsUrl, MaxLength, Matches } from 'class-validator';

export class UpdateProfileDto {
    @IsOptional()
    @IsString()
    @MaxLength(100)
    name?: string;

    @IsOptional()
    @IsString()
    @Matches(/^[a-z0-9_]+$/, { message: 'Username can only contain lowercase letters, numbers, and underscores' })
    username?: string;

    @IsOptional()
    @IsString()
    @MaxLength(200)
    headline?: string;

    @IsOptional()
    @IsString()
    @MaxLength(1000)
    bio?: string;

    @IsOptional()
    @IsString()
    @MaxLength(100)
    location?: string;

    @IsOptional()
    @IsString()
    website?: string;

    @IsOptional()
    @IsString()
    avatar?: string;

    @IsOptional()
    @IsString()
    bannerImage?: string;

    @IsOptional()
    @IsString()
    phone?: string;

    @IsOptional()
    @IsString()
    company?: string;

    @IsOptional()
    @IsString()
    jobTitle?: string;

    @IsOptional()
    skills?: string[];

    @IsOptional()
    socialLinks?: { github?: string; linkedin?: string; twitter?: string };

    @IsOptional()
    experience?: { title: string; company: string; startDate: string; endDate?: string; current?: boolean }[];

    @IsOptional()
    education?: { school: string; degree: string; field?: string; year?: string }[];

    @IsOptional()
    @IsString()
    profileType?: string;
}
