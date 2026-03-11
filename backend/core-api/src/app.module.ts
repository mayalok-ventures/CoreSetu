import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { FeedModule } from './modules/feed/feed.module';
import { AuthModule } from './modules/auth/auth.module';
import { UserModule } from './modules/users/user.module';
import { UploadModule } from './modules/upload/upload.module';
import { KnowledgeModule } from './modules/knowledge/knowledge.module';
import { NotificationModule } from './modules/notifications/notification.module';
import { ChatModule } from './modules/chat/chat.module';
import { JobModule } from './modules/jobs/job.module';
import { HealthModule } from './modules/health/health.module';
import { RelationshipsModule } from './modules/relationships/relationships.module';
import { HashtagsModule } from './modules/hashtags/hashtags.module';
import { RateLimitMiddleware } from './middleware/rate-limit.middleware';

@Module({
    imports: [
        MongooseModule.forRoot(process.env.MONGODB_URI, {
            maxPoolSize: 10, // Maximum number of connections
            serverSelectionTimeoutMS: 5000,
            socketTimeoutMS: 45000,
        }),
        FeedModule,
        AuthModule,
        UserModule,
        UploadModule,
        KnowledgeModule,
        NotificationModule,
        ChatModule,
        JobModule,
        HealthModule,
        RelationshipsModule,
        HashtagsModule,
    ],
})
export class AppModule implements NestModule {
    configure(consumer: MiddlewareConsumer) {
        consumer
            .apply(RateLimitMiddleware)
            .forRoutes('*');
    }
}
