import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true })
export class VideoLike extends Document {
    @Prop({ type: Types.ObjectId, ref: 'User', required: true })
    user: Types.ObjectId;

    @Prop({ type: Types.ObjectId, ref: 'Video', required: true })
    video: Types.ObjectId;
}

export const VideoLikeSchema = SchemaFactory.createForClass(VideoLike);
VideoLikeSchema.index({ user: 1, video: 1 }, { unique: true });
