// backend/core-api/src/modules/feed/dto/create-comment.dto.ts
import { IsString, MaxLength, IsOptional, IsMongoId } from 'class-validator';

export class CreateCommentDto {
    @IsString()
    @MaxLength(500)
    content: string;

    @IsOptional()
    @IsMongoId()
    replyTo?: string;
}