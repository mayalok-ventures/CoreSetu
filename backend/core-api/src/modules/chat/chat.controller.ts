import {
    Controller,
    Get,
    Post,
    Delete,
    Put,
    Body,
    Param,
    Query,
    UseGuards,
    Req,
    HttpCode,
    HttpStatus,
} from '@nestjs/common';
import { ChatService } from './chat.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { SendMessageDto } from './dto/send-message.dto';
import { Request } from 'express';

@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
    constructor(private readonly chatService: ChatService) {}

    @Post('conversations')
    async createConversation(@Req() req: Request, @Body() dto: CreateConversationDto) {
        const user = req.user as any;
        return this.chatService.createConversation(user.id || user._id.toString(), dto);
    }

    @Get('conversations')
    async getConversations(@Req() req: Request) {
        const user = req.user as any;
        return this.chatService.getConversations(user.id || user._id.toString());
    }

    @Get('conversations/:id')
    async getConversation(@Req() req: Request, @Param('id') id: string) {
        const user = req.user as any;
        return this.chatService.getConversation(user.id || user._id.toString(), id);
    }

    @Post('conversations/:id/messages')
    async sendMessage(
        @Req() req: Request,
        @Param('id') id: string,
        @Body() dto: SendMessageDto,
    ) {
        const user = req.user as any;
        return this.chatService.sendMessage(id, user.id || user._id.toString(), dto);
    }

    @Get('conversations/:id/messages')
    async getMessages(
        @Req() req: Request,
        @Param('id') id: string,
        @Query('page') page: string = '1',
        @Query('limit') limit: string = '50',
    ) {
        const user = req.user as any;
        return this.chatService.getMessages(user.id || user._id.toString(), id, parseInt(page), parseInt(limit));
    }

    @Post('conversations/:id/members/:memberId')
    async addMember(
        @Req() req: Request,
        @Param('id') id: string,
        @Param('memberId') memberId: string,
    ) {
        const user = req.user as any;
        return this.chatService.addMember(user.id || user._id.toString(), id, memberId);
    }

    @Delete('conversations/:id/members/:memberId')
    async removeMember(
        @Req() req: Request,
        @Param('id') id: string,
        @Param('memberId') memberId: string,
    ) {
        const user = req.user as any;
        return this.chatService.removeMember(user.id || user._id.toString(), id, memberId);
    }

    @Put('messages/:id/read')
    async markMessageAsRead(@Req() req: Request, @Param('id') id: string) {
        const user = req.user as any;
        await this.chatService.markMessageAsRead(user.id || user._id.toString(), id);
        return { success: true };
    }

    @Get('conversations/:id/unread-count')
    async getUnreadCount(@Req() req: Request, @Param('id') id: string) {
        const user = req.user as any;
        const count = await this.chatService.getUnreadMessageCount(user.id || user._id.toString(), id);
        return { count };
    }

    @Put('conversations/:id/read')
    async markConversationAsRead(@Req() req: Request, @Param('id') id: string) {
        const user = req.user as any;
        await this.chatService.markConversationAsRead(user.id || user._id.toString(), id);
        return { success: true };
    }

    @Delete('messages/:id')
    @HttpCode(HttpStatus.NO_CONTENT)
    async deleteMessage(@Req() req: Request, @Param('id') id: string) {
        const user = req.user as any;
        await this.chatService.deleteMessage(user.id || user._id.toString(), id);
    }

    @Delete('conversations/:id/leave')
    @HttpCode(HttpStatus.NO_CONTENT)
    async leaveConversation(@Req() req: Request, @Param('id') id: string) {
        const user = req.user as any;
        await this.chatService.leaveConversation(user.id || user._id.toString(), id);
    }

    @Delete('conversations/:id')
    @HttpCode(HttpStatus.NO_CONTENT)
    async deleteConversation(@Req() req: Request, @Param('id') id: string) {
        const user = req.user as any;
        await this.chatService.deleteConversation(user.id || user._id.toString(), id);
    }

    @Put('conversations/:id')
    async updateConversation(
        @Req() req: Request,
        @Param('id') id: string,
        @Body() updates: { name?: string; description?: string; avatar?: string; adminOnlyMessages?: boolean }
    ) {
        const user = req.user as any;
        return this.chatService.updateConversation(id, user.id || user._id.toString(), updates);
    }

    @Post('conversations/:id/admins')
    async addAdmin(
        @Req() req: Request,
        @Param('id') id: string,
        @Body() body: { adminId: string }
    ) {
        const user = req.user as any;
        await this.chatService.addAdmin(id, user.id || user._id.toString(), body.adminId);
        return { message: 'Admin added successfully' };
    }

    @Delete('conversations/:id/admins/:adminId')
    async removeAdmin(
        @Req() req: Request,
        @Param('id') id: string,
        @Param('adminId') adminId: string
    ) {
        const user = req.user as any;
        await this.chatService.removeAdmin(id, user.id || user._id.toString(), adminId);
        return { message: 'Admin removed successfully' };
    }
}
