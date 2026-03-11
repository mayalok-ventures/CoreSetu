import { IsString, IsOptional, IsArray, IsEnum } from 'class-validator';

export class CreateJobDto {
    @IsString()
    title: string;

    @IsString()
    companyName: string;

    @IsOptional()
    @IsString()
    companyLogo?: string;

    @IsString()
    location: string;

    @IsEnum(['Full-time', 'Part-time', 'Contract', 'Internship', 'Remote'])
    type: string;

    @IsOptional()
    @IsString()
    salary?: string;

    @IsOptional()
    @IsArray()
    tags?: string[];

    @IsString()
    description: string;
}
