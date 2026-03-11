// backend/core-api/src/database/migrations/1234567890-CreateFeedTables.ts
import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateFeedTables1234567890 implements MigrationInterface {
    name = 'CreateFeedTables1234567890'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "posts" (
                "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
                "content" text NOT NULL,
                "mediaUrls" text,
                "likeCount" integer NOT NULL DEFAULT 0,
                "commentCount" integer NOT NULL DEFAULT 0,
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                "authorId" uuid
            );
            ALTER TABLE "posts" ADD CONSTRAINT "FK_posts_author" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE CASCADE;
        `);
        await queryRunner.query(`
            CREATE TABLE "comments" (
                "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
                "content" text NOT NULL,
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "authorId" uuid,
                "postId" uuid
            );
            ALTER TABLE "comments" ADD CONSTRAINT "FK_comments_author" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE CASCADE;
            ALTER TABLE "comments" ADD CONSTRAINT "FK_comments_post" FOREIGN KEY ("postId") REFERENCES "posts"("id") ON DELETE CASCADE;
        `);
        await queryRunner.query(`
            CREATE TABLE "likes" (
                "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
                "userId" uuid,
                "postId" uuid,
                CONSTRAINT "UQ_likes_user_post" UNIQUE ("userId", "postId")
            );
            ALTER TABLE "likes" ADD CONSTRAINT "FK_likes_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE;
            ALTER TABLE "likes" ADD CONSTRAINT "FK_likes_post" FOREIGN KEY ("postId") REFERENCES "posts"("id") ON DELETE CASCADE;
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "likes"`);
        await queryRunner.query(`DROP TABLE "comments"`);
        await queryRunner.query(`DROP TABLE "posts"`);
    }
}