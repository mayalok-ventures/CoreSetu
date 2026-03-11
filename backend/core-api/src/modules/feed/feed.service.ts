import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Post } from './entities/post.entity';
import { Comment } from './entities/comment.entity';
import { Like } from './entities/like.entity';
import { Bookmark } from './entities/bookmark.entity';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { CreateCommentDto } from './dto/create-comment.dto';
import { NotificationService } from '../notifications/notification.service';
import { HashtagsService } from '../hashtags/hashtags.service';

@Injectable()
export class FeedService {
    constructor(
        @InjectModel(Post.name) private postModel: Model<Post>,
        @InjectModel(Comment.name) private commentModel: Model<Comment>,
        @InjectModel(Like.name) private likeModel: Model<Like>,
        @InjectModel(Bookmark.name) private bookmarkModel: Model<Bookmark>,
        private notificationService: NotificationService,
        private hashtagsService: HashtagsService,
    ) {}

    private extractHashtags(content: string): string[] {
        const hashtagRegex = /#(\w+)/g;
        const matches = content.match(hashtagRegex);
        return matches ? matches.map(match => match[1]) : [];
    }

    private extractMentions(content: string): string[] {
        const mentionRegex = /@(\w+)/g;
        const matches = content.match(mentionRegex);
        return matches ? matches.map(match => match[1]) : [];
    }

    async createPost(user: any, createPostDto: CreatePostDto): Promise<any> {
        const { content } = createPostDto;
        
        // Extract hashtags and mentions
        const hashtags = this.extractHashtags(content);
        const mentions = this.extractMentions(content);
        
        const post = new this.postModel({
            ...createPostDto,
            author: user._id || user.id,
            hashtags,
            mentions,
        });
        
        const saved = await post.save();
        
        // Update hashtag counts
        for (const hashtag of hashtags) {
            await this.hashtagsService.createHashtag(hashtag);
        }
        
        const populated = await saved.populate('author', '-password');
        const obj = populated.toObject();
        return { ...obj, id: obj._id.toString(), author: { ...obj.author, id: obj.author._id.toString() } };
    }

    async getFeed(userId: string, page: number = 1, limit: number = 10): Promise<{ posts: any[], total: number }> {
        const skip = (page - 1) * limit;
        const [posts, total] = await Promise.all([
            this.postModel
                .find()
                .populate('author', '-password')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .exec(),
            this.postModel.countDocuments().exec(),
        ]);

        const postsWithStatus = await Promise.all(
            posts.map(async (post) => {
                const postId = post._id.toString();
                const [liked, saved] = await Promise.all([
                    this.likeModel.findOne({ user: userId, post: post._id }).exec(),
                    this.bookmarkModel.findOne({ user: userId, post: post._id }).exec(),
                ]);
                const obj = post.toObject();
                return {
                    ...obj,
                    id: postId,
                    author: { ...obj.author, id: obj.author._id.toString() },
                    likedByUser: !!liked,
                    savedByUser: !!saved,
                };
            }),
        );

        return { posts: postsWithStatus, total };
    }

    async getPostsByUser(authorId: string, currentUserId: string, page: number = 1, limit: number = 50): Promise<{ posts: any[], total: number }> {
        const skip = (page - 1) * limit;
        const [posts, total] = await Promise.all([
            this.postModel
                .find({ author: authorId })
                .populate('author', '-password')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .exec(),
            this.postModel.countDocuments({ author: authorId }).exec(),
        ]);

        const postsWithStatus = await Promise.all(
            posts.map(async (post) => {
                const postId = post._id.toString();
                const [liked, saved] = await Promise.all([
                    this.likeModel.findOne({ user: currentUserId, post: post._id }).exec(),
                    this.bookmarkModel.findOne({ user: currentUserId, post: post._id }).exec(),
                ]);
                const obj = post.toObject();
                return {
                    ...obj,
                    id: postId,
                    author: { ...obj.author, id: obj.author._id.toString() },
                    likedByUser: !!liked,
                    savedByUser: !!saved,
                };
            }),
        );

        return { posts: postsWithStatus, total };
    }

    async getPostById(postId: string, userId: string): Promise<any> {
        const post = await this.postModel.findById(postId).populate('author', '-password').exec();
        if (!post) throw new NotFoundException('Post not found');

        const [liked, saved] = await Promise.all([
            this.likeModel.findOne({ user: userId, post: post._id }).exec(),
            this.bookmarkModel.findOne({ user: userId, post: post._id }).exec(),
        ]);
        const obj = post.toObject();
        return {
            ...obj,
            id: obj._id.toString(),
            author: { ...obj.author, id: obj.author._id.toString() },
            likedByUser: !!liked,
            savedByUser: !!saved,
        };
    }

    async updatePost(userId: string, postId: string, updatePostDto: UpdatePostDto): Promise<any> {
        const post = await this.postModel.findById(postId).populate('author', '-password').exec();
        if (!post) throw new NotFoundException('Post not found');
        if (post.author._id.toString() !== userId) throw new ForbiddenException('You can only edit your own posts');

        Object.assign(post, updatePostDto);
        const saved = await post.save();
        const obj = saved.toObject();
        return { ...obj, id: obj._id.toString(), author: { ...obj.author, id: obj.author._id.toString() } };
    }

    async deletePost(postId: string, userId: string): Promise<void> {
        const post = await this.postModel.findById(postId).exec();
        if (!post) throw new NotFoundException('Post not found');
        if (post.author.toString() !== userId) throw new ForbiddenException('You can only delete your own posts');
        await this.postModel.findByIdAndDelete(postId).exec();
    }

    async likePost(userId: string, postId: string): Promise<void> {
        const post = await this.postModel.findById(postId).exec();
        if (!post) throw new NotFoundException('Post not found');

        const existing = await this.likeModel.findOne({ user: userId, post: postId }).exec();
        if (existing) return;

        await new this.likeModel({ user: userId, post: postId }).save();
        await this.postModel.findByIdAndUpdate(postId, { $inc: { likeCount: 1 } }).exec();

        await this.notificationService.createNotification({
            recipient: post.author.toString(),
            sender: userId,
            type: 'post_like',
            message: 'liked your post',
            postId,
        });
    }

    async unlikePost(userId: string, postId: string): Promise<void> {
        const result = await this.likeModel.findOneAndDelete({ user: userId, post: postId }).exec();
        if (result) {
            await this.postModel.findByIdAndUpdate(postId, { $inc: { likeCount: -1 } }).exec();
        }
    }

    async addComment(userId: string, postId: string, createCommentDto: CreateCommentDto): Promise<any> {
        const post = await this.postModel.findById(postId).exec();
        if (!post) throw new NotFoundException('Post not found');

        const comment = new this.commentModel({
            content: createCommentDto.content,
            author: userId,
            post: postId,
            replyTo: createCommentDto.replyTo || null,
        });
        await comment.save();
        await this.postModel.findByIdAndUpdate(postId, { $inc: { commentCount: 1 } }).exec();

        await this.notificationService.createNotification({
            recipient: post.author.toString(),
            sender: userId,
            type: 'post_comment',
            message: 'commented on your post',
            postId,
        });

        const populated = await comment.populate('author', '-password');
        const obj = populated.toObject();
        return { ...obj, id: obj._id.toString(), author: { ...obj.author, id: obj.author._id.toString() } };
    }

    async searchPosts(query: string): Promise<{ posts: any[] }> {
        const regex = new RegExp(query, 'i');
        const posts = await this.postModel
            .find({ 
                $or: [
                    { content: { $regex: regex } },
                    { hashtags: { $in: [query.replace(/^#/, '')] } },
                    { mentions: { $in: [query.replace(/^@/, '')] } }
                ]
            })
            .populate('author', '-password')
            .sort({ createdAt: -1 })
            .limit(20)
            .exec();
        
        return { posts };
    }

    async deleteComment(userId: string, commentId: string): Promise<void> {
        const comment = await this.commentModel.findById(commentId).populate('author').exec();
        if (!comment) throw new NotFoundException('Comment not found');
        if (comment.author._id.toString() !== userId) throw new ForbiddenException('You can only delete your own comments');

        const postId = comment.post;
        await comment.deleteOne();
        await this.postModel.findByIdAndUpdate(postId, { $inc: { commentCount: -1 } }).exec();
    }

    async savePost(userId: string, postId: string): Promise<void> {
        const post = await this.postModel.findById(postId).exec();
        if (!post) throw new NotFoundException('Post not found');

        const existing = await this.bookmarkModel.findOne({ user: userId, post: postId }).exec();
        if (existing) return;

        await new this.bookmarkModel({ user: userId, post: postId }).save();
    }

    async unsavePost(userId: string, postId: string): Promise<void> {
        await this.bookmarkModel.findOneAndDelete({ user: userId, post: postId }).exec();
    }

    async getComments(postId: string, page: number = 1, limit: number = 20): Promise<{ comments: any[], total: number }> {
        const skip = (page - 1) * limit;
        const [comments, total] = await Promise.all([
            this.commentModel
                .find({ post: postId })
                .populate('author', '-password')
                .populate('replyTo')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .exec(),
            this.commentModel.countDocuments({ post: postId }).exec(),
        ]);
        return {
            comments: comments.map(c => {
                const obj = c.toObject();
                // Check if the caller likes this comment (we don't have caller ID here, so we will need to change feed controller? Actually getComments needs to know the user. If we don't have it, we just return the array of likes so frontend can check).
                return { 
                    ...obj, 
                    id: obj._id.toString(), 
                    author: { ...obj.author, id: obj.author._id.toString() },
                    likes: obj.likes.map((l: any) => l.toString())
                };
            }),
            total,
        };
    }

    async getUserComments(userId: string): Promise<{ comments: any[] }> {
        const comments = await this.commentModel
            .find({ author: userId })
            .populate('author', '-password')
            .sort({ createdAt: -1 })
            .limit(50)
            .exec();
        return {
            comments: comments.map(c => {
                const obj = c.toObject();
                return { ...obj, id: obj._id.toString(), author: { ...obj.author, id: obj.author._id.toString() } };
            }),
        };
    }

    async getPostCountByUser(userId: string): Promise<number> {
        return this.postModel.countDocuments({ author: userId }).exec();
    }

    async likeComment(userId: string, commentId: string): Promise<void> {
        const comment = await this.commentModel.findById(commentId).exec();
        if (!comment) throw new NotFoundException('Comment not found');

        // Check if already liked
        if (comment.likes.includes(new Types.ObjectId(userId))) return;

        comment.likes.push(new Types.ObjectId(userId));
        comment.likeCount += 1;
        await comment.save();

        if (comment.author.toString() !== userId) {
            await this.notificationService.createNotification({
                recipient: comment.author.toString(),
                sender: userId,
                type: 'post_like', // Reuse existing type for like
                message: 'liked your comment',
                postId: comment.post.toString(),
            });
        }
    }

    async unlikeComment(userId: string, commentId: string): Promise<void> {
        const comment = await this.commentModel.findById(commentId).exec();
        if (!comment) return;

        const index = comment.likes.findIndex(id => id.toString() === userId);
        if (index > -1) {
            comment.likes.splice(index, 1);
            comment.likeCount -= 1;
            await comment.save();
        }
    }
}
