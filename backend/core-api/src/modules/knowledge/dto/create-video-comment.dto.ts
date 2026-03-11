import { IsString, MaxLength } from 'class-validator';

export class CreateVideoCommentDto {
    @IsString()
    @MaxLength(2200)
    content: string;
}
