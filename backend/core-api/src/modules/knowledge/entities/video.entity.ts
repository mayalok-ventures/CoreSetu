import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } })
export class Video extends Document {
    @Prop({ required: true })
    title: string;

    @Prop()
    description: string;

    @Prop({ required: true })
    videoUrl: string;

    @Prop()
    thumbnailUrl: string;

    @Prop({ type: Types.ObjectId, ref: 'User', required: true })
    author: Types.ObjectId;

    @Prop({ default: 0 })
    viewCount: number;

    @Prop({ default: 0 })
    likeCount: number;

    @Prop({ default: 0 })
    commentCount: number;

    @Prop({ default: 0 })
    duration: number;

    @Prop({ type: [String], default: [] })
    tags: string[];

    @Prop({ default: 'public' })
    visibility: string;

    createdAt: Date;
    updatedAt: Date;
}

export const VideoSchema = SchemaFactory.createForClass(Video);
