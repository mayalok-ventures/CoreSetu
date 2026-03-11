import { Controller, Get, Put, Body, Req, Param, Query, UseGuards, NotFoundException, Delete } from '@nestjs/common';
import { UserService } from './user.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { Request } from 'express';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UserController {
    constructor(private readonly userService: UserService) {}

    @Get('me')
    async getProfile(@Req() req: Request) {
        const user = req.user as any;
        const profile = await this.userService.findById(user.id);
        const [postCount, counts] = await Promise.all([
            this.userService.getUserPostCount(user.id),
            this.userService.getRelationshipCounts(user.id),
        ]);
        const obj = profile.toObject();
        delete obj.password;
        return { ...obj, id: obj._id.toString(), postCount, ...counts };
    }

    @Put('me')
    async updateProfile(@Req() req: Request, @Body() updateProfileDto: UpdateProfileDto) {
        const user = req.user as any;
        const updated = await this.userService.updateProfile(user.id, updateProfileDto);
        const obj = updated.toObject();
        delete obj.password;
        return { ...obj, id: obj._id.toString() };
    }

    // IMPORTANT: 'me/data' and 'me' (DELETE) must be declared BEFORE ':id' so NestJS
    // does not match the literal string "me" as the :id parameter.
    @Get('me/data')
    async getUserData(@Req() req: Request) {
        const user = req.user as any;
        return this.userService.getUserData(user.id);
    }

    @Delete('me')
    async deleteAccount(@Req() req: Request) {
        const user = req.user as any;
        await this.userService.deleteAccount(user.id);
        return { message: 'Account deleted successfully' };
    }

    @Get('search')
    async searchUsers(
        @Query('q') q: string,
        @Query('page') page: string = '1',
        @Query('limit') limit: string = '20',
    ) {
        if (!q || q.trim().length === 0) return { users: [], total: 0 };
        return this.userService.searchUsers(q, parseInt(page), parseInt(limit));
    }

    @Get('check-username')
    async checkUsername(@Query('q') q: string) {
        if (!q || q.length < 3 || q.length > 20 || !/^[a-z0-9_]+$/.test(q)) {
            return { available: false, reason: 'Invalid format or length' };
        }
        const existing = await this.userService.findByUsername(q);
        return { available: !existing };
    }

    @Get(':id')
    async getPublicProfile(@Param('id') id: string) {
        const user = await this.userService.findById(id);
        if (!user) throw new NotFoundException('User not found');
        const [postCount, counts] = await Promise.all([
            this.userService.getUserPostCount(id),
            this.userService.getRelationshipCounts(id),
        ]);
        const obj = user.toObject();
        delete obj.password;
        return { ...obj, id: obj._id.toString(), postCount, ...counts };
    }
}
