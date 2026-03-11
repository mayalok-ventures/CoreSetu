import { IsString, IsOptional, IsEnum, IsNumber } from 'class-validator';

export class SendMessageDto {
    @IsOptional()
    @IsString()
    content?: string;

    @IsOptional()
    @IsEnum(['text', 'image', 'file'])
    type?: string;

    @IsOptional()
    @IsString()
    fileUrl?: string;

    @IsOptional()
    @IsString()
    fileName?: string;

    @IsOptional()
    @IsNumber()
    fileSize?: number;
}
