import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } })
export class Post extends Document {
    @Prop({ required: true })
    content: string;

    @Prop({ type: [String], default: [] })
    mediaUrls: string[];

    @Prop({ type: Types.ObjectId, ref: 'User', required: true })
    author: Types.ObjectId;

    @Prop({ default: 0 })
    likeCount: number;

    @Prop({ default: 0 })
    commentCount: number;

    @Prop({ type: [String], default: [] })
    hashtags: string[];

    @Prop({ type: [Types.ObjectId], ref: 'User', default: [] })
    mentions: Types.ObjectId[];

    createdAt: Date;
    updatedAt: Date;
}

export const PostSchema = SchemaFactory.createForClass(Post);
