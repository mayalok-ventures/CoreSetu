import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Conversation } from './entities/conversation.entity';
import { Message } from './entities/message.entity';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { SendMessageDto } from './dto/send-message.dto';

@Injectable()
export class ChatService {
    constructor(
        @InjectModel(Conversation.name) private conversationModel: Model<Conversation>,
        @InjectModel(Message.name) private messageModel: Model<Message>,
    ) {}

    async createConversation(userId: string, dto: CreateConversationDto): Promise<any> {
        if (!dto.type || dto.type === 'direct') {
            if (dto.memberIds.length !== 1) {
                throw new ForbiddenException('Direct chat requires exactly one other member');
            }
            const existing = await this.conversationModel.findOne({
                type: 'direct',
                members: { $all: [userId, dto.memberIds[0]], $size: 2 },
            }).populate('members', '-password').exec();
            if (existing) {
                const obj = existing.toObject();
                return { ...obj, id: obj._id.toString(), members: obj.members.map((m: any) => ({ ...m, id: m._id.toString() })) };
            }
        }

        const allMembers = [userId, ...dto.memberIds.filter(id => id !== userId)];
        const conversation = new this.conversationModel({
            type: dto.type || 'direct',
            name: dto.name,
            description: dto.description,
            members: allMembers,
            admins: [userId],
            createdBy: userId,
        });
        const saved = await conversation.save();
        const populated = await saved.populate('members', '-password');
        const obj = populated.toObject();
        return {
            ...obj,
            id: obj._id.toString(),
            members: obj.members.map((m: any) => ({ ...m, id: m._id.toString() })),
        };
    }

    async getConversations(userId: string): Promise<any[]> {
        const conversations = await this.conversationModel
            .find({ members: userId })
            .populate('members', '-password')
            .populate('admins', '-password')
            .sort({ lastMessageAt: -1, createdAt: -1 })
            .exec();

        return conversations.map(c => {
            const obj = c.toObject();
            return {
                ...obj,
                id: obj._id.toString(),
                members: obj.members.map((m: any) => ({ ...m, id: m._id.toString() })),
                admins: obj.admins.map((a: any) => (typeof a === 'object' && a._id ? { ...a, id: a._id.toString() } : { id: a.toString() })),
            };
        });
    }

    async getConversation(userId: string, conversationId: string): Promise<any> {
        const conversation = await this.conversationModel
            .findById(conversationId)
            .populate('members', '-password')
            .populate('admins', '-password')
            .exec();
        if (!conversation) throw new NotFoundException('Conversation not found');
        if (!conversation.members.some((m: any) => m._id.toString() === userId)) {
            throw new ForbiddenException('You are not a member of this conversation');
        }
        const obj = conversation.toObject();
        return {
            ...obj,
            id: obj._id.toString(),
            members: obj.members.map((m: any) => ({ ...m, id: m._id.toString() })),
            admins: obj.admins.map((a: any) => (typeof a === 'object' && a._id ? { ...a, id: a._id.toString() } : { id: a.toString() })),
        };
    }

    async sendMessage(conversationId: string, userId: string, dto: SendMessageDto): Promise<any> {
        const conversation = await this.conversationModel.findById(conversationId).exec();
        if (!conversation) throw new NotFoundException('Conversation not found');
        
        // Check if user is a member
        if (!conversation.members.some((m: any) => m.toString() === userId)) {
            throw new ForbiddenException('You are not a member of this conversation');
        }
        
        // Check admin-only message restriction
        if (conversation.adminOnlyMessages && !conversation.admins.some((a: any) => a.toString() === userId)) {
            throw new ForbiddenException('Only admins can send messages in this conversation');
        }

        const message = new this.messageModel({
            conversation: conversationId,
            sender: userId,
            content: dto.content,
            type: dto.type || 'text',
            fileUrl: dto.fileUrl,
            fileName: dto.fileName,
            fileSize: dto.fileSize,
            status: 'sent',
        });

        const saved = await message.save();
        const lastText = dto.content || (dto.type === 'image' ? '📷 Photo' : dto.type === 'file' ? '📎 File' : '');
        await this.conversationModel.findByIdAndUpdate(conversationId, {
            lastMessageText: lastText,
            lastMessageAt: new Date(),
        }).exec();

        const populated = await saved.populate('sender', '-password');
        const obj = populated.toObject();
        return { ...obj, id: obj._id.toString(), sender: { ...obj.sender, id: obj.sender._id.toString() } };
    }

    async getMessages(userId: string, conversationId: string, page: number = 1, limit: number = 50): Promise<{ messages: any[], total: number }> {
        const conversation = await this.conversationModel.findById(conversationId).exec();
        if (!conversation) throw new NotFoundException('Conversation not found');
        if (!conversation.members.some((m: any) => m.toString() === userId)) {
            throw new ForbiddenException('You are not a member of this conversation');
        }

        // Auto-mark undelivered messages from other users as delivered
        await this.messageModel.updateMany(
            { conversation: conversationId, sender: { $ne: userId }, status: 'sent' },
            { $set: { status: 'delivered' } },
        ).exec();

        const skip = (page - 1) * limit;
        const [messages, total] = await Promise.all([
            this.messageModel
                .find({ conversation: conversationId })
                .populate('sender', '-password')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .exec(),
            this.messageModel.countDocuments({ conversation: conversationId }).exec(),
        ]);

        return {
            messages: messages.map(m => {
                const obj = m.toObject();
                return {
                    ...obj,
                    id: obj._id.toString(),
                    sender: { ...obj.sender, id: (obj.sender as any)._id.toString() },
                };
            }),
            total,
        };
    }

    async addMember(userId: string, conversationId: string, memberId: string): Promise<any> {
        const conversation = await this.conversationModel.findById(conversationId).exec();
        if (!conversation) throw new NotFoundException('Conversation not found');
        if (conversation.type !== 'community') throw new ForbiddenException('Can only add members to communities');
        if (!conversation.admins.some((a: any) => a.toString() === userId)) {
            throw new ForbiddenException('Only admins can add members');
        }
        if (conversation.members.some((m: any) => m.toString() === memberId)) {
            return this.getConversation(userId, conversationId);
        }

        conversation.members.push(memberId as any);
        await conversation.save();
        return this.getConversation(userId, conversationId);
    }

    async removeMember(userId: string, conversationId: string, memberId: string): Promise<any> {
        const conversation = await this.conversationModel.findById(conversationId).exec();
        if (!conversation) throw new NotFoundException('Conversation not found');
        if (conversation.type !== 'community') throw new ForbiddenException('Can only remove members from communities');
        if (!conversation.admins.some((a: any) => a.toString() === userId)) {
            throw new ForbiddenException('Only admins can remove members');
        }
        conversation.members = conversation.members.filter((m: any) => m.toString() !== memberId);
        await conversation.save();
        return this.getConversation(userId, conversationId);
    }

    async deleteMessage(userId: string, messageId: string): Promise<void> {
        const message = await this.messageModel.findById(messageId).exec();
        if (!message) throw new NotFoundException('Message not found');
        if (message.sender.toString() !== userId) throw new ForbiddenException('You can only delete your own messages');
        await message.deleteOne();
    }

    async leaveConversation(userId: string, conversationId: string): Promise<void> {
        const conversation = await this.conversationModel.findById(conversationId).exec();
        if (!conversation) throw new NotFoundException('Conversation not found');
        conversation.members = conversation.members.filter((m: any) => m.toString() !== userId);
        conversation.admins = conversation.admins.filter((a: any) => a.toString() !== userId);
        if (conversation.members.length === 0) {
            await this.messageModel.deleteMany({ conversation: conversationId }).exec();
            await conversation.deleteOne();
        } else {
            await conversation.save();
        }
    }

    async deleteConversation(userId: string, conversationId: string): Promise<void> {
        const conversation = await this.conversationModel.findById(conversationId).exec();
        if (!conversation) throw new NotFoundException('Conversation not found');
        
        // Only creator can delete the community
        if (conversation.createdBy.toString() !== userId) {
            throw new ForbiddenException('Only the creator can delete this conversation');
        }

        // Delete all messages and then the conversation
        await this.messageModel.deleteMany({ conversation: conversationId }).exec();
        await conversation.deleteOne();
    }

    // WhatsApp-like features
    async markMessageAsDelivered(messageId: string): Promise<void> {
        await this.messageModel.findByIdAndUpdate(messageId, {
            status: 'delivered'
        }).exec();
    }

    async markMessageAsRead(userId: string, messageId: string): Promise<void> {
        const message = await this.messageModel.findById(messageId).exec();
        if (!message) throw new NotFoundException('Message not found');
        
        // Check if user is a member of the conversation
        const conversation = await this.conversationModel.findById(message.conversation).exec();
        if (!conversation || !conversation.members.some((m: any) => m.toString() === userId)) {
            throw new ForbiddenException('You are not a member of this conversation');
        }

        // Add to read receipts if not already read by this user
        const alreadyRead = message.readReceipts.some((receipt: any) => receipt.user.toString() === userId);
        if (!alreadyRead) {
            message.readReceipts.push({ user: new (require('mongoose').Types.ObjectId)(userId), readAt: new Date() });
            message.status = 'read';
            await message.save();
        }
    }

    async editMessage(userId: string, messageId: string, newContent: string): Promise<any> {
        const message = await this.messageModel.findById(messageId).exec();
        if (!message) throw new NotFoundException('Message not found');
        if (message.sender.toString() !== userId) throw new ForbiddenException('You can only edit your own messages');
        if (message.type !== 'text') throw new ForbiddenException('You can only edit text messages');

        message.content = newContent;
        message.isEdited = true;
        message.editedAt = new Date();
        
        const saved = await message.save();
        const populated = await saved.populate('sender', '-password');
        const obj = populated.toObject();
        return { ...obj, id: obj._id.toString(), sender: { ...obj.sender, id: obj.sender._id.toString() } };
    }

    async deleteMessageForEveryone(userId: string, messageId: string): Promise<void> {
        const message = await this.messageModel.findById(messageId).exec();
        if (!message) throw new NotFoundException('Message not found');
        if (message.sender.toString() !== userId) throw new ForbiddenException('You can only delete your own messages');

        message.isDeleted = true;
        message.deletedAt = new Date();
        message.deletedBy = new (require('mongoose').Types.ObjectId)(userId);
        message.content = 'This message was deleted';
        
        await message.save();
    }

    async getUnreadMessageCount(userId: string, conversationId: string): Promise<number> {
        const conversation = await this.conversationModel.findById(conversationId).exec();
        if (!conversation || !conversation.members.some((m: any) => m.toString() === userId)) {
            throw new ForbiddenException('You are not a member of this conversation');
        }

        return await this.messageModel.countDocuments({
            conversation: conversationId,
            sender: { $ne: userId },
            'readReceipts.user': { $ne: userId }
        }).exec();
    }

    async markConversationAsRead(userId: string, conversationId: string): Promise<void> {
        const conversation = await this.conversationModel.findById(conversationId).exec();
        if (!conversation || !conversation.members.some((m: any) => m.toString() === userId)) {
            throw new ForbiddenException('You are not a member of this conversation');
        }

        await this.messageModel.updateMany(
            {
                conversation: conversationId,
                sender: { $ne: userId },
                'readReceipts.user': { $ne: userId }
            },
            {
                $push: {
                    readReceipts: { user: new (require('mongoose').Types.ObjectId)(userId), readAt: new Date() }
                },
                $set: { status: 'read' }
            }
        ).exec();
    }

    async updateConversation(conversationId: string, userId: string, updates: { name?: string; description?: string; avatar?: string; adminOnlyMessages?: boolean }): Promise<any> {
        const conversation = await this.conversationModel.findById(conversationId).exec();
        if (!conversation) throw new NotFoundException('Conversation not found');
        
        if (!conversation.admins.some((a: any) => a.toString() === userId)) {
            throw new ForbiddenException('Only admins can update conversation');
        }

        const updated = await this.conversationModel.findByIdAndUpdate(
            conversationId,
            { $set: updates },
            { new: true }
        ).populate('members', '-password').populate('admins', '-password').exec();

        const obj = updated.toObject();
        return {
            ...obj,
            id: obj._id.toString(),
            members: obj.members.map((m: any) => ({ ...m, id: m._id.toString() })),
            admins: obj.admins.map((a: any) => (typeof a === 'object' && a._id ? { ...a, id: a._id.toString() } : { id: a.toString() })),
        };
    }

    async addAdmin(conversationId: string, userId: string, adminId: string): Promise<void> {
        const conversation = await this.conversationModel.findById(conversationId).exec();
        if (!conversation) throw new NotFoundException('Conversation not found');
        
        if (!conversation.admins.some((a: any) => a.toString() === userId)) {
            throw new ForbiddenException('Only admins can add other admins');
        }

        if (!conversation.members.some((m: any) => m.toString() === adminId)) {
            throw new ForbiddenException('User must be a member to become an admin');
        }

        await this.conversationModel.findByIdAndUpdate(conversationId, {
            $addToSet: { admins: adminId }
        }).exec();
    }

    async removeAdmin(conversationId: string, userId: string, adminId: string): Promise<void> {
        const conversation = await this.conversationModel.findById(conversationId).exec();
        if (!conversation) throw new NotFoundException('Conversation not found');
        
        // Only creator can remove admins, or admin can remove themselves
        if (conversation.createdBy.toString() !== userId && userId !== adminId) {
            throw new ForbiddenException('Only creator can remove admins');
        }

        await this.conversationModel.findByIdAndUpdate(conversationId, {
            $pull: { admins: adminId }
        }).exec();
    }
}
