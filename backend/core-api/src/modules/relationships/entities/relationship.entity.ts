import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export enum RelationshipType {
    FOLLOW = 'follow',
    CONNECT = 'connect',
    SUBSCRIBE = 'subscribe'
}

export enum RelationshipStatus {
    PENDING = 'pending',
    ACCEPTED = 'accepted',
    REJECTED = 'rejected',
    BLOCKED = 'blocked'
}

@Schema({ 
    timestamps: true, 
    toJSON: { virtuals: true }, 
    toObject: { virtuals: true }
})
export class Relationship extends Document {
    @Prop({ required: true })
    followerId: string;

    @Prop({ required: true })
    followingId: string;

    @Prop({ required: true, enum: RelationshipType })
    type: RelationshipType;

    @Prop({ required: true, enum: RelationshipStatus, default: RelationshipStatus.ACCEPTED })
    status: RelationshipStatus;

    @Prop()
    message?: string;

    createdAt: Date;
    updatedAt: Date;
}

export const RelationshipSchema = SchemaFactory.createForClass(Relationship);

// Add indexes for performance
RelationshipSchema.index({ followerId: 1, followingId: 1, type: 1 }, { unique: true });
RelationshipSchema.index({ followerId: 1 });
RelationshipSchema.index({ followingId: 1 });
RelationshipSchema.index({ type: 1 });
RelationshipSchema.index({ status: 1 });
