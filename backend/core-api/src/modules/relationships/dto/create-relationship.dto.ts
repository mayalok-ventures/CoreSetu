import { IsString, IsEnum, IsOptional, IsNotEmpty } from 'class-validator';
import { RelationshipType } from '../entities/relationship.entity';

export class CreateRelationshipDto {
    @IsString()
    @IsNotEmpty()
    followingId: string;

    @IsEnum(RelationshipType)
    type: RelationshipType;

    @IsString()
    @IsOptional()
    message?: string;
}
