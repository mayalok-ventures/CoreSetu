import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } })
export class Message extends Document {
    @Prop({ type: Types.ObjectId, ref: 'Conversation', required: true })
    conversation: Types.ObjectId;

    @Prop({ type: Types.ObjectId, ref: 'User', required: true })
    sender: Types.ObjectId;

    @Prop({ default: '' })
    content: string;

    @Prop({ enum: ['text', 'image', 'file'], default: 'text' })
    type: string;

    @Prop()
    fileUrl: string;

    @Prop()
    fileName: string;

    @Prop()
    fileSize: number;

    @Prop({ default: 'sent' })
    status: 'sent' | 'delivered' | 'read';

    @Prop({ default: false })
    isEdited: boolean;

    @Prop()
    editedAt: Date;

    @Prop({ default: false })
    isDeleted: boolean;

    @Prop()
    deletedAt: Date;

    @Prop({ type: Types.ObjectId, ref: 'User' })
    deletedBy: Types.ObjectId;

    @Prop({ type: [Types.ObjectId], ref: 'User', default: [] })
    readBy: Types.ObjectId[];

    @Prop({ type: [{ user: Types.ObjectId, readAt: Date }], default: [] })
    readReceipts: { user: Types.ObjectId; readAt: Date }[];

    createdAt: Date;
    updatedAt: Date;
}

export const MessageSchema = SchemaFactory.createForClass(Message);
