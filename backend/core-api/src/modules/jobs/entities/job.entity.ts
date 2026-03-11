import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } })
export class Job extends Document {
    @Prop({ required: true })
    title: string;

    @Prop({ required: true })
    companyName: string;

    @Prop()
    companyLogo: string;

    @Prop({ required: true })
    location: string;

    @Prop({ required: true, enum: ['Full-time', 'Part-time', 'Contract', 'Internship', 'Remote'] })
    type: string;

    @Prop()
    salary: string;

    @Prop({ type: [String], default: [] })
    tags: string[];

    @Prop({ required: true })
    description: string;

    @Prop({ type: Types.ObjectId, ref: 'User', required: true })
    postedBy: Types.ObjectId;

    @Prop({ default: 0 })
    applicants: number;

    createdAt: Date;
    updatedAt: Date;
}

export const JobSchema = SchemaFactory.createForClass(Job);
