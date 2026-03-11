import { Controller, Get, Post, Body, Param, UseGuards, Query } from '@nestjs/common';
import { HashtagsService } from './hashtags.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('hashtags')
@UseGuards(JwtAuthGuard)
export class HashtagsController {
    constructor(private readonly hashtagsService: HashtagsService) {}

    @Get('trending')
    async getTrendingHashtags() {
        return this.hashtagsService.getTrendingHashtags();
    }

    @Get('search')
    async searchHashtags(@Query('q') query: string) {
        return this.hashtagsService.searchHashtags(query);
    }

    @Get(':tag')
    async getHashtag(@Param('tag') tag: string) {
        return this.hashtagsService.getHashtag(tag);
    }

    @Post()
    async createHashtag(@Body() body: { tag: string }) {
        return this.hashtagsService.createHashtag(body.tag);
    }
}
