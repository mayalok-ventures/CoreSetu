import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } })
export class Notification extends Document {
    @Prop({ type: Types.ObjectId, ref: 'User', required: true })
    recipient: Types.ObjectId;

    @Prop({ type: Types.ObjectId, ref: 'User', required: true })
    sender: Types.ObjectId;

    @Prop({ required: true, enum: ['post_like', 'post_comment', 'video_like', 'video_comment', 'follow_request', 'connect_request', 'subscribe', 'connect_accepted', 'follow_accepted'] })
    type: string;

    @Prop()
    message: string;

    @Prop({ type: Types.ObjectId })
    postId: Types.ObjectId;

    @Prop({ type: Types.ObjectId })
    videoId: Types.ObjectId;

    @Prop({ type: Types.ObjectId })
    relationshipId: Types.ObjectId;

    @Prop({ default: false })
    read: boolean;

    createdAt: Date;
    updatedAt: Date;
}

export const NotificationSchema = SchemaFactory.createForClass(Notification);
