import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from './entities/user.entity';
import { Post } from '../feed/entities/post.entity';
import { Relationship } from '../relationships/entities/relationship.entity';

@Injectable()
export class UserService {
    constructor(
        @InjectModel(User.name)
        private userModel: Model<User>,
        @InjectModel(Post.name)
        private postModel: Model<Post>,
        @InjectModel(Relationship.name)
        private relationshipModel: Model<Relationship>,
    ) {}

    async findById(id: string): Promise<User | null> {
        return this.userModel.findById(id).exec();
    }

    async findByEmail(email: string): Promise<User | null> {
        return this.userModel.findOne({ email }).exec();
    }

    async findByUsername(username: string): Promise<User | null> {
        return this.userModel.findOne({ username }).exec();
    }

    async findByEmailWithPassword(email: string): Promise<User | null> {
        return this.userModel.findOne({ email }).select('+password').exec();
    }

    async createUser(data: Partial<User>): Promise<User> {
        const user = new this.userModel(data);
        return user.save();
    }

    async updateProfile(userId: string, data: Partial<User>): Promise<User> {
        return this.userModel.findByIdAndUpdate(userId, data, { new: true }).exec();
    }

    async getUserPostCount(userId: string): Promise<number> {
        return this.postModel.countDocuments({ author: userId }).exec();
    }

    async searchUsers(query: string, page: number = 1, limit: number = 20): Promise<{ users: any[], total: number }> {
        const skip = (page - 1) * limit;
        const filter = {
            $or: [
                { name: { $regex: query, $options: 'i' } },
                { username: { $regex: query, $options: 'i' } },
                { headline: { $regex: query, $options: 'i' } },
            ],
        };
        const [users, total] = await Promise.all([
            this.userModel.find(filter).select('-password').skip(skip).limit(limit).exec(),
            this.userModel.countDocuments(filter).exec(),
        ]);
        return {
            users: users.map(u => {
                const obj = u.toObject();
                return { ...obj, id: obj._id.toString() };
            }),
            total,
        };
    }

    async getUserData(userId: string): Promise<any> {
        const user = await this.userModel.findById(userId).select('-password').exec();
        if (!user) return null;
        
        const [posts, conversations] = await Promise.all([
            this.postModel.find({ author: userId }).select('content createdAt updatedAt').exec(),
            this.postModel.countDocuments({ author: userId }).exec(),
        ]);

        return {
            profile: user.toObject(),
            posts: posts.map(p => ({ ...p.toObject(), id: p._id.toString() })),
            stats: {
                postCount: conversations,
                joinDate: user.createdAt,
                lastActive: user.updatedAt,
            }
        };
    }

    async getRelationshipCounts(userId: string): Promise<{ followerCount: number; followingCount: number; connectionCount: number; subscriberCount: number }> {
        const Relationship = this.relationshipModel;
        const [followerCount, followingCount, connectionCount, subscriberCount] = await Promise.all([
            Relationship.countDocuments({ followingId: userId, type: 'follow', status: 'accepted' }).exec(),
            Relationship.countDocuments({ followerId: userId, type: 'follow', status: 'accepted' }).exec(),
            Relationship.countDocuments({
                $or: [{ followerId: userId }, { followingId: userId }],
                type: 'connect',
                status: 'accepted',
            }).exec(),
            Relationship.countDocuments({ followingId: userId, type: 'subscribe', status: 'accepted' }).exec(),
        ]);
        return { followerCount, followingCount, connectionCount, subscriberCount };
    }

    async deleteAccount(userId: string): Promise<void> {
        // Delete user's posts
        await this.postModel.deleteMany({ author: userId });
        
        // Delete user account
        await this.userModel.findByIdAndDelete(userId).exec();
    }
}
