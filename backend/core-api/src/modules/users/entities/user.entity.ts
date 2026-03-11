import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ 
    timestamps: true, 
    toJSON: { virtuals: true }, 
    toObject: { virtuals: true }
})
export class User extends Document {
    @Prop({ unique: true })
    email: string;

    @Prop({ unique: true, sparse: true, maxlength: 20, lowercase: true })
    username: string;

    @Prop()
    name: string;

    @Prop()
    avatar: string;

    @Prop()
    bannerImage: string;

    @Prop()
    headline: string;

    @Prop()
    bio: string;

    @Prop()
    location: string;

    @Prop()
    website: string;

    @Prop()
    phone: string;

    @Prop()
    company: string;

    @Prop()
    jobTitle: string;

    @Prop({ type: [String], default: [] })
    skills: string[];

    @Prop({ type: Object, default: {} })
    socialLinks: { github?: string; linkedin?: string; twitter?: string };

    @Prop({ type: [Object], default: [] })
    experience: { title: string; company: string; startDate: string; endDate?: string; current?: boolean }[];

    @Prop({ type: [Object], default: [] })
    education: { school: string; degree: string; field?: string; year?: string }[];

    @Prop({ default: 'jobseeker', enum: ['jobseeker', 'company', 'college', 'creator'] })
    profileType: string;

    @Prop({ select: false })
    password: string;

    @Prop({ type: Object, default: {} })
    settings: {
        profilePublic?: boolean;
        showEmail?: boolean;
        showPhone?: boolean;
        pushNotifications?: boolean;
        emailNotifications?: boolean;
        darkMode?: boolean;
    };

    @Prop({ default: 'email' })
    provider: string;

    createdAt: Date;
    updatedAt: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);

// Add indexes for performance
UserSchema.index({ email: 1 }); // Unique index for email lookups
UserSchema.index({ username: 1 }); // Unique index for username lookups
UserSchema.index({ provider: 1 }); // Index for provider lookups
UserSchema.index({ profileType: 1 }); // Index for profile type filtering
UserSchema.index({ createdAt: -1 }); // Index for sorting by creation date
UserSchema.index({ name: 'text', username: 'text', headline: 'text', bio: 'text' }); // Text search index
