import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { FeedService } from './feed.service';
import { FeedController } from './feed.controller';
import { Post, PostSchema } from './entities/post.entity';
import { Comment, CommentSchema } from './entities/comment.entity';
import { Like, LikeSchema } from './entities/like.entity';
import { Bookmark, BookmarkSchema } from './entities/bookmark.entity';
import { NotificationModule } from '../notifications/notification.module';
import { HashtagsModule } from '../hashtags/hashtags.module';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: Post.name, schema: PostSchema },
            { name: Comment.name, schema: CommentSchema },
            { name: Like.name, schema: LikeSchema },
            { name: Bookmark.name, schema: BookmarkSchema },
        ]),
        NotificationModule,
        HashtagsModule,
    ],
    controllers: [FeedController],
    providers: [FeedService],
    exports: [FeedService],
})
export class FeedModule {}
