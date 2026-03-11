// backend/core-api/src/modules/feed/feed.controller.ts
import {
    Controller,
    Get,
    Post,
    Put,
    Delete,
    Body,
    Param,
    Query,
    UseGuards,
    Req,
    HttpCode,
    HttpStatus,
} from '@nestjs/common';
import { FeedService } from './feed.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { CreateCommentDto } from './dto/create-comment.dto';
import { Request } from 'express';

@Controller('feed')
@UseGuards(JwtAuthGuard)
export class FeedController {
    constructor(private readonly feedService: FeedService) { }

    @Post('posts')
    async createPost(@Req() req: Request, @Body() createPostDto: CreatePostDto) {
        const user = req.user as any; // user attached by JwtAuthGuard
        return this.feedService.createPost(user, createPostDto);
    }

    @Get('posts')
    async getFeed(
        @Req() req: Request,
        @Query('page') page: string = '1',
        @Query('limit') limit: string = '10',
    ) {
        const user = req.user as any;
        return this.feedService.getFeed(user.id, parseInt(page), parseInt(limit));
    }

    @Get('posts/user/:userId')
    async getUserPosts(
        @Req() req: Request,
        @Param('userId') userId: string,
        @Query('page') page: string = '1',
        @Query('limit') limit: string = '50',
    ) {
        const currentUser = req.user as any;
        return this.feedService.getPostsByUser(userId, currentUser.id, parseInt(page), parseInt(limit));
    }

    @Get('posts/:id')
    async getPost(@Req() req: Request, @Param('id') id: string) {
        const user = req.user as any;
        return this.feedService.getPostById(id, user.id);
    }

    @Get('search')
    async searchPosts(@Query() query: { q?: string }) {
        if (!query.q) return { posts: [] };
        return this.feedService.searchPosts(query.q);
    }

    @Put('posts/:id')
    async updatePost(
        @Req() req: Request,
        @Param('id') id: string,
        @Body() updatePostDto: UpdatePostDto,
    ) {
        const user = req.user as any;
        return this.feedService.updatePost(user.id, id, updatePostDto);
    }

    @Delete('posts/:id')
    @HttpCode(HttpStatus.NO_CONTENT)
    async deletePost(@Req() req: Request, @Param('id') id: string) {
        const user = req.user as any;
        await this.feedService.deletePost(id, user.id);
    }

    @Post('posts/:id/like')
    async likePost(@Req() req: Request, @Param('id') id: string) {
        const user = req.user as any;
        await this.feedService.likePost(user.id, id);
        return { message: 'Liked' };
    }

    @Delete('posts/:id/like')
    @HttpCode(HttpStatus.NO_CONTENT)
    async unlikePost(@Req() req: Request, @Param('id') id: string) {
        const user = req.user as any;
        await this.feedService.unlikePost(user.id, id);
    }

    @Post('posts/:id/save')
    async savePost(@Req() req: Request, @Param('id') id: string) {
        const user = req.user as any;
        await this.feedService.savePost(user.id, id);
        return { message: 'Saved' };
    }

    @Delete('posts/:id/save')
    @HttpCode(HttpStatus.NO_CONTENT)
    async unsavePost(@Req() req: Request, @Param('id') id: string) {
        const user = req.user as any;
        await this.feedService.unsavePost(user.id, id);
    }

    @Post('posts/:id/comments')
    async addComment(
        @Req() req: Request,
        @Param('id') id: string,
        @Body() createCommentDto: CreateCommentDto,
    ) {
        const user = req.user as any;
        return this.feedService.addComment(user.id, id, createCommentDto);
    }

    @Get('posts/:id/comments')
    async getComments(
        @Param('id') id: string,
        @Query('page') page: string = '1',
        @Query('limit') limit: string = '20',
    ) {
        return this.feedService.getComments(id, parseInt(page), parseInt(limit));
    }

    @Get('user-comments')
    async getUserComments(@Req() req: Request) {
        const user = req.user as any;
        return this.feedService.getUserComments(user.id);
    }

    @Delete('comments/:id')
    @HttpCode(HttpStatus.NO_CONTENT)
    async deleteComment(@Req() req: Request, @Param('id') id: string) {
        const user = req.user as any;
        await this.feedService.deleteComment(user.id, id);
    }

    @Post('comments/:id/like')
    async likeComment(@Req() req: Request, @Param('id') id: string) {
        const user = req.user as any;
        await this.feedService.likeComment(user.id, id);
        return { message: 'Comment liked' };
    }

    @Delete('comments/:id/like')
    @HttpCode(HttpStatus.NO_CONTENT)
    async unlikeComment(@Req() req: Request, @Param('id') id: string) {
        const user = req.user as any;
        await this.feedService.unlikeComment(user.id, id);
    }
}