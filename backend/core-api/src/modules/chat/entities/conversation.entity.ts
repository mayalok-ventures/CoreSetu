import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } })
export class Conversation extends Document {
    @Prop({ enum: ['direct', 'community'], default: 'direct' })
    type: string;

    @Prop()
    name: string;

    @Prop()
    description: string;

    @Prop()
    avatar: string;

    @Prop({ type: [{ type: Types.ObjectId, ref: 'User' }], default: [] })
    members: Types.ObjectId[];

    @Prop({ type: [{ type: Types.ObjectId, ref: 'User' }], default: [] })
    admins: Types.ObjectId[];

    @Prop({ type: Types.ObjectId, ref: 'User' })
    createdBy: Types.ObjectId;

    @Prop()
    lastMessageText: string;

    @Prop()
    lastMessageAt: Date;

    @Prop({ default: false })
    adminOnlyMessages: boolean;

    createdAt: Date;
    updatedAt: Date;
}

export const ConversationSchema = SchemaFactory.createForClass(Conversation);
