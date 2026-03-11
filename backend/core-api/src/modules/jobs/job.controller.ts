import { Controller, Get, Post, Delete, Body, Param, Query, UseGuards, Req, HttpCode, HttpStatus } from '@nestjs/common';
import { JobService } from './job.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateJobDto } from './dto/create-job.dto';
import { Request } from 'express';

@Controller('jobs')
@UseGuards(JwtAuthGuard)
export class JobController {
    constructor(private readonly jobService: JobService) {}

    @Post()
    async createJob(@Req() req: Request, @Body() createJobDto: CreateJobDto) {
        const user = req.user as any;
        return this.jobService.createJob(user.id, createJobDto);
    }

    @Get()
    async getJobs(
        @Query('page') page: string = '1',
        @Query('limit') limit: string = '20',
        @Query('search') search?: string,
        @Query('type') type?: string,
    ) {
        return this.jobService.getJobs(parseInt(page), parseInt(limit), search, type);
    }

    @Get('user/:userId')
    async getJobsByUser(@Param('userId') userId: string) {
        return this.jobService.getJobsByUser(userId);
    }

    @Get(':id')
    async getJobById(@Param('id') id: string) {
        return this.jobService.getJobById(id);
    }

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    async deleteJob(@Req() req: Request, @Param('id') id: string) {
        const user = req.user as any;
        await this.jobService.deleteJob(user.id, id);
    }
}
