import { IsEmail, IsString, MinLength, Matches, IsOptional } from 'class-validator';
import { Transform } from 'class-transformer';

export class RegisterDto {
  @IsEmail({}, { message: 'Invalid email format' })
  @Transform(({ value }) => value?.toLowerCase().trim())
  email: string;

  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters' })
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/, {
    message: 'Password must contain uppercase, lowercase, number and special character'
  })
  password: string;

  @IsString()
  @MinLength(2, { message: 'Name must be at least 2 characters' })
  @Matches(/^[a-zA-Z\s]+$/, { message: 'Name can only contain letters and spaces' })
  @Transform(({ value }) => value?.trim())
  name: string;
}

export class LoginDto {
  @IsEmail({}, { message: 'Invalid email format' })
  @Transform(({ value }) => value?.toLowerCase().trim())
  email: string;

  @IsString()
  @MinLength(1, { message: 'Password is required' })
  password: string;
}

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'Name must be at least 2 characters' })
  @Matches(/^[a-zA-Z\s]+$/, { message: 'Name can only contain letters and spaces' })
  @Transform(({ value }) => value?.trim())
  name?: string;

  @IsOptional()
  @IsString()
  @MinLength(5, { message: 'Headline must be at least 5 characters' })
  @Transform(({ value }) => value?.trim())
  headline?: string;

  @IsOptional()
  @IsString()
  @MinLength(10, { message: 'Bio must be at least 10 characters' })
  @Transform(({ value }) => value?.trim())
  bio?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[a-zA-Z\s,]+$/, { message: 'Location can only contain letters, spaces, and commas' })
  @Transform(({ value }) => value?.trim())
  location?: string;

  @IsOptional()
  @IsString()
  @Matches(/^https?:\/\/.+\..+/, { message: 'Website must be a valid URL' })
  @Transform(({ value }) => value?.trim())
  website?: string;
}
