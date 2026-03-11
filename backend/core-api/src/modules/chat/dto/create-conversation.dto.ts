import { IsString, IsOptional, IsArray, IsEnum } from 'class-validator';

export class CreateConversationDto {
    @IsOptional()
    @IsEnum(['direct', 'community'])
    type?: string;

    @IsOptional()
    @IsString()
    name?: string;

    @IsOptional()
    @IsString()
    description?: string;

    @IsArray()
    @IsString({ each: true })
    memberIds: string[];
}
