import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { KnowledgeService } from './knowledge.service';
import { KnowledgeController } from './knowledge.controller';
import { Video, VideoSchema } from './entities/video.entity';
import { VideoComment, VideoCommentSchema } from './entities/video-comment.entity';
import { VideoLike, VideoLikeSchema } from './entities/video-like.entity';
import { NotificationModule } from '../notifications/notification.module';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: Video.name, schema: VideoSchema },
            { name: VideoComment.name, schema: VideoCommentSchema },
            { name: VideoLike.name, schema: VideoLikeSchema },
        ]),
        NotificationModule,
    ],
    controllers: [KnowledgeController],
    providers: [KnowledgeService],
    exports: [KnowledgeService],
})
export class KnowledgeModule {}
