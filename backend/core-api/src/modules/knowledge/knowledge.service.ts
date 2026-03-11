import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Video } from './entities/video.entity';
import { VideoComment } from './entities/video-comment.entity';
import { VideoLike } from './entities/video-like.entity';
import { CreateVideoDto } from './dto/create-video.dto';
import { UpdateVideoDto } from './dto/update-video.dto';
import { CreateVideoCommentDto } from './dto/create-video-comment.dto';
import { NotificationService } from '../notifications/notification.service';

@Injectable()
export class KnowledgeService {
    constructor(
        @InjectModel(Video.name) private videoModel: Model<Video>,
        @InjectModel(VideoComment.name) private videoCommentModel: Model<VideoComment>,
        @InjectModel(VideoLike.name) private videoLikeModel: Model<VideoLike>,
        private notificationService: NotificationService,
    ) {}

    async createVideo(user: any, createVideoDto: CreateVideoDto): Promise<any> {
        const video = new this.videoModel({
            ...createVideoDto,
            author: user._id || user.id,
        });
        const saved = await video.save();
        const populated = await saved.populate('author', '-password');
        const obj = populated.toObject();
        return { ...obj, id: obj._id.toString(), author: { ...obj.author, id: obj.author._id.toString() } };
    }

    async getVideos(userId: string, page: number = 1, limit: number = 10, search?: string, tag?: string): Promise<{ videos: any[], total: number }> {
        const skip = (page - 1) * limit;
        const filter: any = {};

        if (search) {
            filter.title = { $regex: search, $options: 'i' };
        }
        if (tag) {
            filter.tags = tag;
        }

        const [videos, total] = await Promise.all([
            this.videoModel
                .find(filter)
                .populate('author', '-password')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .exec(),
            this.videoModel.countDocuments(filter).exec(),
        ]);

        const videosWithStatus = await Promise.all(
            videos.map(async (video) => {
                const videoId = video._id.toString();
                const liked = await this.videoLikeModel.findOne({ user: userId, video: video._id }).exec();
                const obj = video.toObject();
                return {
                    ...obj,
                    id: videoId,
                    author: { ...obj.author, id: obj.author._id.toString() },
                    likedByUser: !!liked,
                };
            }),
        );

        return { videos: videosWithStatus, total };
    }

    async getVideoById(videoId: string, userId: string): Promise<any> {
        const video = await this.videoModel.findById(videoId).populate('author', '-password').exec();
        if (!video) throw new NotFoundException('Video not found');

        await this.videoModel.findByIdAndUpdate(videoId, { $inc: { viewCount: 1 } }).exec();

        const liked = await this.videoLikeModel.findOne({ user: userId, video: video._id }).exec();
        const obj = video.toObject();
        return {
            ...obj,
            id: obj._id.toString(),
            author: { ...obj.author, id: obj.author._id.toString() },
            viewCount: obj.viewCount + 1,
            likedByUser: !!liked,
        };
    }

    async updateVideo(userId: string, videoId: string, updateVideoDto: UpdateVideoDto): Promise<any> {
        const video = await this.videoModel.findById(videoId).populate('author', '-password').exec();
        if (!video) throw new NotFoundException('Video not found');
        if (video.author._id.toString() !== userId) throw new ForbiddenException('You can only edit your own videos');

        Object.assign(video, updateVideoDto);
        const saved = await video.save();
        const obj = saved.toObject();
        return { ...obj, id: obj._id.toString(), author: { ...obj.author, id: obj.author._id.toString() } };
    }

    async deleteVideo(userId: string, videoId: string): Promise<void> {
        const video = await this.videoModel.findById(videoId).populate('author').exec();
        if (!video) throw new NotFoundException('Video not found');
        if (video.author._id.toString() !== userId) throw new ForbiddenException('You can only delete your own videos');

        await Promise.all([
            this.videoCommentModel.deleteMany({ video: video._id }).exec(),
            this.videoLikeModel.deleteMany({ video: video._id }).exec(),
            video.deleteOne(),
        ]);
    }

    async likeVideo(userId: string, videoId: string): Promise<void> {
        const video = await this.videoModel.findById(videoId).exec();
        if (!video) throw new NotFoundException('Video not found');

        const existing = await this.videoLikeModel.findOne({ user: userId, video: videoId }).exec();
        if (existing) return;

        await new this.videoLikeModel({ user: userId, video: videoId }).save();
        await this.videoModel.findByIdAndUpdate(videoId, { $inc: { likeCount: 1 } }).exec();

        await this.notificationService.createNotification({
            recipient: video.author.toString(),
            sender: userId,
            type: 'video_like',
            message: 'liked your video',
            videoId,
        });
    }

    async unlikeVideo(userId: string, videoId: string): Promise<void> {
        const result = await this.videoLikeModel.findOneAndDelete({ user: userId, video: videoId }).exec();
        if (result) {
            await this.videoModel.findByIdAndUpdate(videoId, { $inc: { likeCount: -1 } }).exec();
        }
    }

    async addComment(userId: string, videoId: string, createVideoCommentDto: CreateVideoCommentDto): Promise<any> {
        const video = await this.videoModel.findById(videoId).exec();
        if (!video) throw new NotFoundException('Video not found');

        const comment = new this.videoCommentModel({
            content: createVideoCommentDto.content,
            author: userId,
            video: videoId,
        });
        await comment.save();
        await this.videoModel.findByIdAndUpdate(videoId, { $inc: { commentCount: 1 } }).exec();

        await this.notificationService.createNotification({
            recipient: video.author.toString(),
            sender: userId,
            type: 'video_comment',
            message: 'commented on your video',
            videoId,
        });

        const populated = await comment.populate('author', '-password');
        const obj = populated.toObject();
        return { ...obj, id: obj._id.toString(), author: { ...obj.author, id: obj.author._id.toString() } };
    }

    async getComments(videoId: string, page: number = 1, limit: number = 20): Promise<{ comments: any[], total: number }> {
        const skip = (page - 1) * limit;
        const [comments, total] = await Promise.all([
            this.videoCommentModel
                .find({ video: videoId })
                .populate('author', '-password')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .exec(),
            this.videoCommentModel.countDocuments({ video: videoId }).exec(),
        ]);
        return {
            comments: comments.map(c => {
                const obj = c.toObject();
                return { ...obj, id: obj._id.toString(), author: { ...obj.author, id: obj.author._id.toString() } };
            }),
            total,
        };
    }

    async deleteComment(userId: string, commentId: string): Promise<void> {
        const comment = await this.videoCommentModel.findById(commentId).populate('author').exec();
        if (!comment) throw new NotFoundException('Comment not found');
        if (comment.author._id.toString() !== userId) throw new ForbiddenException('You can only delete your own comments');

        const videoId = comment.video;
        await comment.deleteOne();
        await this.videoModel.findByIdAndUpdate(videoId, { $inc: { commentCount: -1 } }).exec();
    }

    async getSuggestions(videoId: string, userId: string, limit: number = 10): Promise<any[]> {
        const video = await this.videoModel.findById(videoId).exec();
        if (!video) throw new NotFoundException('Video not found');

        const filter: any = { _id: { $ne: video._id } };

        let videos: any[];
        if (video.tags.length > 0) {
            // First get videos with matching tags
            const tagMatches = await this.videoModel
                .find({ ...filter, tags: { $in: video.tags } })
                .populate('author', '-password')
                .sort({ viewCount: -1, createdAt: -1 })
                .limit(limit)
                .exec();

            if (tagMatches.length < limit) {
                const excludeIds = [video._id, ...tagMatches.map(v => v._id)];
                const remaining = await this.videoModel
                    .find({ _id: { $nin: excludeIds } })
                    .populate('author', '-password')
                    .sort({ viewCount: -1, createdAt: -1 })
                    .limit(limit - tagMatches.length)
                    .exec();
                videos = [...tagMatches, ...remaining];
            } else {
                videos = tagMatches;
            }
        } else {
            videos = await this.videoModel
                .find(filter)
                .populate('author', '-password')
                .sort({ viewCount: -1, createdAt: -1 })
                .limit(limit)
                .exec();
        }

        return videos.map(v => {
            const obj = v.toObject();
            return {
                ...obj,
                id: obj._id.toString(),
                author: { ...obj.author, id: obj.author._id.toString() },
            };
        });
    }

    async getVideosByUser(userId: string, page: number = 1, limit: number = 10): Promise<{ videos: any[], total: number }> {
        const skip = (page - 1) * limit;
        const [videos, total] = await Promise.all([
            this.videoModel
                .find({ author: userId })
                .populate('author', '-password')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .exec(),
            this.videoModel.countDocuments({ author: userId }).exec(),
        ]);
        return {
            videos: videos.map(v => {
                const obj = v.toObject();
                return { ...obj, id: obj._id.toString(), author: { ...obj.author, id: obj.author._id.toString() } };
            }),
            total,
        };
    }
}
