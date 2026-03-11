import { IsString, IsOptional, IsArray, IsNumber, MaxLength } from 'class-validator';

export class CreateVideoDto {
    @IsString()
    @MaxLength(200)
    title: string;

    @IsOptional()
    @IsString()
    @MaxLength(5000)
    description?: string;

    @IsString()
    videoUrl: string;

    @IsOptional()
    @IsString()
    thumbnailUrl?: string;

    @IsOptional()
    @IsNumber()
    duration?: number;

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    tags?: string[];
}
