import { 
    Controller, 
    Get, 
    Post, 
    Put, 
    Delete, 
    Body, 
    Param, 
    Query, 
    Req, 
    UseGuards,
    NotFoundException,
    BadRequestException
} from '@nestjs/common';
import { RelationshipsService } from './relationships.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateRelationshipDto } from './dto/create-relationship.dto';
import { UpdateRelationshipDto } from './dto/update-relationship.dto';
import { RelationshipType } from './entities/relationship.entity';
import { Request } from 'express';

@Controller('relationships')
@UseGuards(JwtAuthGuard)
export class RelationshipsController {
    constructor(private readonly relationshipsService: RelationshipsService) {}

    @Post()
    async createRelationship(@Req() req: Request, @Body() createRelationshipDto: CreateRelationshipDto) {
        const user = req.user as any;
        const relationship = await this.relationshipsService.createRelationship(user.id, createRelationshipDto);
        return { ...relationship.toObject(), id: relationship._id.toString() };
    }

    @Put(':id')
    async updateRelationship(
        @Req() req: Request,
        @Param('id') id: string,
        @Body() updateRelationshipDto: UpdateRelationshipDto
    ) {
        const user = req.user as any;
        const relationship = await this.relationshipsService.updateRelationship(id, updateRelationshipDto, user.id);
        return { ...relationship.toObject(), id: relationship._id.toString() };
    }

    @Delete(':id')
    async removeRelationship(@Req() req: Request, @Param('id') id: string) {
        const user = req.user as any;
        await this.relationshipsService.removeRelationship(id, user.id);
        return { message: 'Relationship removed successfully' };
    }

    @Get()
    async getRelationships(
        @Req() req: Request,
        @Query('type') type?: RelationshipType,
        @Query('status') status?: string,
        @Query('page') page?: string,
        @Query('limit') limit?: string,
    ) {
        const user = req.user as any;
        return this.relationshipsService.getRelationships(
            user.id,
            type,
            status as any,
            parseInt(page) || 1,
            parseInt(limit) || 20
        );
    }

    @Get('followers')
    async getFollowers(
        @Req() req: Request,
        @Query('page') page?: string,
        @Query('limit') limit?: string,
    ) {
        const user = req.user as any;
        return this.relationshipsService.getFollowers(
            user.id,
            parseInt(page) || 1,
            parseInt(limit) || 20
        );
    }

    @Get('following')
    async getFollowing(
        @Req() req: Request,
        @Query('page') page?: string,
        @Query('limit') limit?: string,
    ) {
        const user = req.user as any;
        return this.relationshipsService.getFollowing(
            user.id,
            parseInt(page) || 1,
            parseInt(limit) || 20
        );
    }

    @Get('pending-requests')
    async getPendingConnectRequests(
        @Req() req: Request,
        @Query('page') page?: string,
        @Query('limit') limit?: string,
    ) {
        const user = req.user as any;
        return this.relationshipsService.getPendingConnectRequests(
            user.id,
            parseInt(page) || 1,
            parseInt(limit) || 20
        );
    }

    @Get('status/:userId')
    async getRelationshipStatus(
        @Req() req: Request,
        @Param('userId') targetUserId: string,
        @Query('type') type?: RelationshipType,
    ) {
        const user = req.user as any;
        const relationshipTypes = type ? [type] : [RelationshipType.FOLLOW, RelationshipType.CONNECT, RelationshipType.SUBSCRIBE];
        
        const statuses = await Promise.all(
            relationshipTypes.map(async (relType) => {
                const relationship = await this.relationshipsService.getRelationshipStatus(
                    user.id,
                    targetUserId,
                    relType
                );
                return {
                    type: relType,
                    status: relationship?.status || null,
                    relationshipId: relationship?._id.toString() || null,
                    isInitiator: relationship?.followerId === user.id,
                };
            })
        );

        return { statuses };
    }

    @Post(':userId/follow')
    async followUser(@Req() req: Request, @Param('userId') userId: string) {
        const user = req.user as any;
        const createRelationshipDto: CreateRelationshipDto = {
            followingId: userId,
            type: RelationshipType.FOLLOW,
        };
        const relationship = await this.relationshipsService.createRelationship(user.id, createRelationshipDto);
        return { ...relationship.toObject(), id: relationship._id.toString() };
    }

    @Post(':userId/connect')
    async connectUser(
        @Req() req: Request, 
        @Param('userId') userId: string,
        @Body('message') message?: string
    ) {
        const user = req.user as any;
        const createRelationshipDto: CreateRelationshipDto = {
            followingId: userId,
            type: RelationshipType.CONNECT,
            message,
        };
        const relationship = await this.relationshipsService.createRelationship(user.id, createRelationshipDto);
        return { ...relationship.toObject(), id: relationship._id.toString() };
    }

    @Post(':userId/subscribe')
    async subscribeUser(@Req() req: Request, @Param('userId') userId: string) {
        const user = req.user as any;
        const createRelationshipDto: CreateRelationshipDto = {
            followingId: userId,
            type: RelationshipType.SUBSCRIBE,
        };
        const relationship = await this.relationshipsService.createRelationship(user.id, createRelationshipDto);
        return { ...relationship.toObject(), id: relationship._id.toString() };
    }
}
