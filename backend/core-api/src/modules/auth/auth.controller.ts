import { Controller, Post, Get, Body, Req, Res, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RegisterDto, LoginDto } from '../../dto/auth.dto';
import { Request, Response } from 'express';

@Controller('auth')
export class AuthController {
    constructor(private readonly authService: AuthService) { }

    @Post('register')
    async register(@Body() body: RegisterDto) {
        const result = await this.authService.register(body.email, body.password, body.name);
        return result;
    }

    @Post('login')
    @HttpCode(HttpStatus.OK)
    async login(@Body() body: LoginDto) {
        const result = await this.authService.login(body.email, body.password);
        return result;
    }

    @Get('me')
    @UseGuards(JwtAuthGuard)
    async getMe(@Req() req: Request) {
        const user = req.user as any;
        return this.authService.getMe(user.id);
    }

    @Post('logout')
    @HttpCode(HttpStatus.OK)
    async logout() {
        return { message: 'Logged out' };
    }

    @Post('google/token')
    @HttpCode(HttpStatus.OK)
    async googleToken(@Body() body: { code: string; redirectUri: string }, @Res({ passthrough: true }) res: Response) {
        const result = await this.authService.exchangeGoogleCode(body.code, body.redirectUri);
        return result;
    }
}
