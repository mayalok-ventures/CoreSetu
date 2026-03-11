import { Controller, Get, Put, Param, Query, UseGuards, Req, HttpCode, HttpStatus } from '@nestjs/common';
import { NotificationService } from './notification.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Request } from 'express';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationController {
    constructor(private readonly notificationService: NotificationService) {}

    @Get()
    async getNotifications(
        @Req() req: Request,
        @Query('page') page: string = '1',
        @Query('limit') limit: string = '20',
    ) {
        const user = req.user as any;
        return this.notificationService.getNotifications(user.id, parseInt(page), parseInt(limit));
    }

    @Get('unread-count')
    async getUnreadCount(@Req() req: Request) {
        const user = req.user as any;
        const count = await this.notificationService.getUnreadCount(user.id);
        return { count };
    }

    @Put(':id/read')
    @HttpCode(HttpStatus.OK)
    async markAsRead(@Req() req: Request, @Param('id') id: string) {
        const user = req.user as any;
        await this.notificationService.markAsRead(user.id, id);
        return { message: 'Marked as read' };
    }

    @Put('read-all')
    @HttpCode(HttpStatus.OK)
    async markAllAsRead(@Req() req: Request) {
        const user = req.user as any;
        await this.notificationService.markAllAsRead(user.id);
        return { message: 'All marked as read' };
    }
}
