import { IsString, IsEnum, IsOptional } from 'class-validator';
import { RelationshipStatus } from '../entities/relationship.entity';

export class UpdateRelationshipDto {
    @IsEnum(RelationshipStatus)
    @IsOptional()
    status?: RelationshipStatus;

    @IsString()
    @IsOptional()
    message?: string;
}
