// backend/core-api/src/modules/feed/dto/create-post.dto.ts
import { IsString, IsOptional, IsArray, MaxLength } from 'class-validator';

export class CreatePostDto {
    @IsString()
    @MaxLength(2200)
    content: string;

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    mediaUrls?: string[];
}