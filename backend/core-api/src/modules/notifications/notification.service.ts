import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Notification } from './entities/notification.entity';

@Injectable()
export class NotificationService {
    constructor(
        @InjectModel(Notification.name) private notificationModel: Model<Notification>,
    ) {}

    async createNotification(data: {
        recipient: string;
        sender: string;
        type: string;
        message: string;
        postId?: string;
        videoId?: string;
        relationshipId?: string;
    }): Promise<any> {
        if (data.recipient === data.sender) return null;
        const notification = new this.notificationModel(data);
        const saved = await notification.save();
        const populated = await saved.populate('sender', '-password');
        const obj = populated.toObject();
        return { ...obj, id: obj._id.toString(), sender: { ...obj.sender, id: obj.sender._id.toString() } };
    }

    async getNotifications(userId: string, page: number = 1, limit: number = 20): Promise<{ notifications: any[], total: number, unreadCount: number }> {
        const skip = (page - 1) * limit;
        const [notifications, total, unreadCount] = await Promise.all([
            this.notificationModel
                .find({ recipient: userId })
                .populate('sender', '-password')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .exec(),
            this.notificationModel.countDocuments({ recipient: userId }).exec(),
            this.notificationModel.countDocuments({ recipient: userId, read: false }).exec(),
        ]);

        return {
            notifications: notifications.map(n => {
                const obj = n.toObject();
                return {
                    ...obj,
                    id: obj._id.toString(),
                    sender: { ...obj.sender, id: obj.sender._id.toString() },
                };
            }),
            total,
            unreadCount,
        };
    }

    async markAsRead(userId: string, notificationId: string): Promise<void> {
        await this.notificationModel.findOneAndUpdate(
            { _id: notificationId, recipient: userId },
            { read: true },
        ).exec();
    }

    async markAllAsRead(userId: string): Promise<void> {
        await this.notificationModel.updateMany(
            { recipient: userId, read: false },
            { read: true },
        ).exec();
    }

    async getUnreadCount(userId: string): Promise<number> {
        return this.notificationModel.countDocuments({ recipient: userId, read: false }).exec();
    }
}
