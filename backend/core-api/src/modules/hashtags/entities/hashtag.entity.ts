import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } })
export class Hashtag extends Document {
    @Prop({ required: true, unique: true, lowercase: true })
    tag: string;

    @Prop({ default: 0 })
    count: number;

    @Prop({ type: Types.ObjectId, ref: 'Post', default: [] })
    posts: Types.ObjectId[];

    createdAt: Date;
    updatedAt: Date;
}

export const HashtagSchema = SchemaFactory.createForClass(Hashtag);
