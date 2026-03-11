import { Injectable, NotFoundException, ConflictException, BadRequestException, forwardRef, Inject } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Relationship, RelationshipType, RelationshipStatus } from './entities/relationship.entity';
import { CreateRelationshipDto } from './dto/create-relationship.dto';
import { UpdateRelationshipDto } from './dto/update-relationship.dto';
import { NotificationService } from '../notifications/notification.service';

@Injectable()
export class RelationshipsService {
    constructor(
        @InjectModel(Relationship.name)
        private relationshipModel: Model<Relationship>,
        @Inject(forwardRef(() => NotificationService))
        private notificationService: NotificationService,
    ) {}

    async createRelationship(followerId: string, createRelationshipDto: CreateRelationshipDto): Promise<Relationship> {
        const { followingId, type, message } = createRelationshipDto;

        // Check if user is trying to follow/connect/subscribe to themselves
        if (followerId === followingId) {
            throw new BadRequestException('You cannot follow/connect/subscribe to yourself');
        }

        // Check if relationship already exists
        const existingRelationship = await this.relationshipModel.findOne({
            followerId,
            followingId,
            type,
        }).exec();

        if (existingRelationship) {
            throw new ConflictException('Relationship already exists');
        }

        // For follow and subscribe, auto-accept
        // For connect, keep as pending
        const status = type === RelationshipType.CONNECT ? RelationshipStatus.PENDING : RelationshipStatus.ACCEPTED;

        const relationship = new this.relationshipModel({
            followerId,
            followingId,
            type,
            status,
            message,
        });

        const saved = await relationship.save();

        // Create notification for the recipient
        if (status === RelationshipStatus.ACCEPTED) {
            let notificationType = '';
            let notificationMessage = '';
            
            switch (type) {
                case RelationshipType.FOLLOW:
                    notificationType = 'follow_request';
                    notificationMessage = 'started following you';
                    break;
                case RelationshipType.SUBSCRIBE:
                    notificationType = 'subscribe';
                    notificationMessage = 'subscribed to your content';
                    break;
            }
            
            if (notificationType) {
                await this.notificationService.createNotification({
                    recipient: followingId,
                    sender: followerId,
                    type: notificationType,
                    message: notificationMessage,
                    relationshipId: saved._id.toString(),
                });
            }
        } else if (status === RelationshipStatus.PENDING) {
            await this.notificationService.createNotification({
                recipient: followingId,
                sender: followerId,
                type: 'connect_request',
                message: message || 'sent you a connection request',
                relationshipId: saved._id.toString(),
            });
        }

        return saved;
    }

    async updateRelationship(
        relationshipId: string,
        updateRelationshipDto: UpdateRelationshipDto,
        userId: string
    ): Promise<Relationship> {
        const relationship = await this.relationshipModel.findById(relationshipId).exec();
        
        if (!relationship) {
            throw new NotFoundException('Relationship not found');
        }

        // Only the following user can update the status (accept/reject connect requests)
        if (relationship.followingId !== userId) {
            throw new BadRequestException('You can only update relationships where you are the recipient');
        }

        Object.assign(relationship, updateRelationshipDto);
        const updated = await relationship.save();

        // Create notification for accepted connection
        if (updateRelationshipDto.status === RelationshipStatus.ACCEPTED && relationship.type === RelationshipType.CONNECT) {
            await this.notificationService.createNotification({
                recipient: relationship.followerId,
                sender: relationship.followingId,
                type: 'connect_accepted',
                message: 'accepted your connection request',
                relationshipId: relationship._id.toString(),
            });
        }

        return updated;
    }

    async removeRelationship(relationshipId: string, userId: string): Promise<void> {
        const relationship = await this.relationshipModel.findById(relationshipId).exec();
        
        if (!relationship) {
            throw new NotFoundException('Relationship not found');
        }

        // Only the follower can remove the relationship
        if (relationship.followerId !== userId) {
            throw new BadRequestException('You can only remove relationships you initiated');
        }

        await this.relationshipModel.findByIdAndDelete(relationshipId).exec();
    }

    async getRelationships(
        userId: string,
        type?: RelationshipType,
        status?: RelationshipStatus,
        page: number = 1,
        limit: number = 20
    ): Promise<{ relationships: any[], total: number }> {
        const skip = (page - 1) * limit;
        
        const filter: any = {
            $or: [
                { followerId: userId },
                { followingId: userId }
            ]
        };

        if (type) {
            filter.type = type;
        }

        if (status) {
            filter.status = status;
        }

        const [relationships, total] = await Promise.all([
            this.relationshipModel
                .find(filter)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .exec(),
            this.relationshipModel.countDocuments(filter).exec(),
        ]);

        return {
            relationships: relationships.map(r => ({
                ...r.toObject(),
                id: r._id.toString(),
                isInitiator: r.followerId === userId,
            })),
            total,
        };
    }

    async getFollowers(userId: string, page: number = 1, limit: number = 20): Promise<{ followers: any[], total: number }> {
        const skip = (page - 1) * limit;
        
        const filter = {
            followingId: userId,
            type: RelationshipType.FOLLOW,
            status: RelationshipStatus.ACCEPTED,
        };

        const [relationships, total] = await Promise.all([
            this.relationshipModel
                .find(filter)
                .populate('followerId', 'name email avatar headline')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .exec(),
            this.relationshipModel.countDocuments(filter).exec(),
        ]);

        return {
            followers: relationships.map(r => ({
                ...r.toObject(),
                id: r._id.toString(),
                user: r.followerId,
            })),
            total,
        };
    }

    async getFollowing(userId: string, page: number = 1, limit: number = 20): Promise<{ following: any[], total: number }> {
        const skip = (page - 1) * limit;
        
        const filter = {
            followerId: userId,
            type: RelationshipType.FOLLOW,
            status: RelationshipStatus.ACCEPTED,
        };

        const [relationships, total] = await Promise.all([
            this.relationshipModel
                .find(filter)
                .populate('followingId', 'name email avatar headline')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .exec(),
            this.relationshipModel.countDocuments(filter).exec(),
        ]);

        return {
            following: relationships.map(r => ({
                ...r.toObject(),
                id: r._id.toString(),
                user: r.followingId,
            })),
            total,
        };
    }

    async getRelationshipStatus(
        followerId: string,
        followingId: string,
        type: RelationshipType
    ): Promise<Relationship | null> {
        return this.relationshipModel.findOne({
            followerId,
            followingId,
            type,
        }).exec();
    }

    async getPendingConnectRequests(userId: string, page: number = 1, limit: number = 20): Promise<{ requests: any[], total: number }> {
        const skip = (page - 1) * limit;
        
        const filter = {
            followingId: userId,
            type: RelationshipType.CONNECT,
            status: RelationshipStatus.PENDING,
        };

        const [relationships, total] = await Promise.all([
            this.relationshipModel
                .find(filter)
                .populate('followerId', 'name email avatar headline')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .exec(),
            this.relationshipModel.countDocuments(filter).exec(),
        ]);

        return {
            requests: relationships.map(r => ({
                ...r.toObject(),
                id: r._id.toString(),
                user: r.followerId,
            })),
            total,
        };
    }
}
