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
import { KnowledgeService } from './knowledge.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateVideoDto } from './dto/create-video.dto';
import { UpdateVideoDto } from './dto/update-video.dto';
import { CreateVideoCommentDto } from './dto/create-video-comment.dto';
import { Request } from 'express';

@Controller('knowledge')
@UseGuards(JwtAuthGuard)
export class KnowledgeController {
    constructor(private readonly knowledgeService: KnowledgeService) { }

    @Post('videos')
    async createVideo(@Req() req: Request, @Body() createVideoDto: CreateVideoDto) {
        const user = req.user as any;
        return this.knowledgeService.createVideo(user, createVideoDto);
    }

    @Get('videos')
    async getVideos(
        @Req() req: Request,
        @Query('page') page: string = '1',
        @Query('limit') limit: string = '10',
        @Query('search') search?: string,
        @Query('tag') tag?: string,
    ) {
        const user = req.user as any;
        return this.knowledgeService.getVideos(user.id, parseInt(page), parseInt(limit), search, tag);
    }

    @Get('videos/:id/suggestions')
    async getSuggestions(
        @Req() req: Request,
        @Param('id') id: string,
        @Query('limit') limit: string = '10',
    ) {
        const user = req.user as any;
        return this.knowledgeService.getSuggestions(id, user.id, parseInt(limit));
    }

    @Get('videos/:id')
    async getVideo(@Req() req: Request, @Param('id') id: string) {
        const user = req.user as any;
        return this.knowledgeService.getVideoById(id, user.id);
    }

    @Put('videos/:id')
    async updateVideo(
        @Req() req: Request,
        @Param('id') id: string,
        @Body() updateVideoDto: UpdateVideoDto,
    ) {
        const user = req.user as any;
        return this.knowledgeService.updateVideo(user.id, id, updateVideoDto);
    }

    @Delete('videos/:id')
    @HttpCode(HttpStatus.NO_CONTENT)
    async deleteVideo(@Req() req: Request, @Param('id') id: string) {
        const user = req.user as any;
        await this.knowledgeService.deleteVideo(user.id, id);
    }

    @Post('videos/:id/like')
    async likeVideo(@Req() req: Request, @Param('id') id: string) {
        const user = req.user as any;
        await this.knowledgeService.likeVideo(user.id, id);
        return { message: 'Liked' };
    }

    @Delete('videos/:id/like')
    @HttpCode(HttpStatus.NO_CONTENT)
    async unlikeVideo(@Req() req: Request, @Param('id') id: string) {
        const user = req.user as any;
        await this.knowledgeService.unlikeVideo(user.id, id);
    }

    @Post('videos/:id/comments')
    async addComment(
        @Req() req: Request,
        @Param('id') id: string,
        @Body() createVideoCommentDto: CreateVideoCommentDto,
    ) {
        const user = req.user as any;
        return this.knowledgeService.addComment(user.id, id, createVideoCommentDto);
    }

    @Get('videos/:id/comments')
    async getComments(
        @Param('id') id: string,
        @Query('page') page: string = '1',
        @Query('limit') limit: string = '20',
    ) {
        return this.knowledgeService.getComments(id, parseInt(page), parseInt(limit));
    }

    @Delete('comments/:id')
    @HttpCode(HttpStatus.NO_CONTENT)
    async deleteComment(@Req() req: Request, @Param('id') id: string) {
        const user = req.user as any;
        await this.knowledgeService.deleteComment(user.id, id);
    }
}
