import { Injectable, UnauthorizedException, ConflictException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UserService } from '../users/user.service';
import { User } from '../users/entities/user.entity';

@Injectable()
export class AuthService {
    constructor(
        private userService: UserService,
        private jwtService: JwtService,
    ) {}

    async register(email: string, password: string, name?: string): Promise<{ access_token: string; user: any }> {
        const existing = await this.userService.findByEmail(email);
        if (existing) throw new ConflictException('Email already registered');

        const hashedPassword = await bcrypt.hash(password, 12);
        const username = await this.generateUniqueUsername(name || email.split('@')[0]);

        const user = await this.userService.createUser({
            email,
            password: hashedPassword,
            name,
            username,
            provider: 'email',
        });

        const token = this.signToken(user);
        return { access_token: token, user: this.sanitizeUser(user) };
    }

    async login(email: string, password: string): Promise<{ access_token: string; user: any }> {
        const user = await this.validateUser(email, password);
        const token = this.signToken(user);
        return { access_token: token, user: this.sanitizeUser(user) };
    }

    async validateUser(email: string, password: string): Promise<User> {
        const user = await this.userService.findByEmailWithPassword(email);
        if (!user || !user.password) throw new UnauthorizedException('Invalid credentials');

        const valid = await bcrypt.compare(password, user.password);
        if (!valid) throw new UnauthorizedException('Invalid credentials');

        return user;
    }

    async getMe(userId: string): Promise<any> {
        const user = await this.userService.findById(userId);
        if (!user) throw new UnauthorizedException('User not found');
        return this.sanitizeUser(user);
    }

    private signToken(user: User): string {
        const id = (user._id || (user as any).id).toString();
        return this.jwtService.sign({ 
            sub: id, 
            email: user.email 
        }, {
            expiresIn: '10d', // 10 days expiration
        });
    }

    async handleOAuthLogin(oauthUser: { email: string; name: string; avatar?: string; provider: string }): Promise<{ access_token: string; user: any }> {
        let user = await this.userService.findByEmail(oauthUser.email);
        if (!user) {
            const username = await this.generateUniqueUsername(oauthUser.name);
            user = await this.userService.createUser({
                email: oauthUser.email,
                name: oauthUser.name,
                username,
                avatar: oauthUser.avatar,
                provider: oauthUser.provider,
            });
        }
        const token = this.signToken(user);
        return { access_token: token, user: this.sanitizeUser(user) };
    }

    async exchangeGoogleCode(code: string, redirectUri: string): Promise<{ access_token: string; user: any }> {
        const clientId = process.env.GOOGLE_CLIENT_ID;
        const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
        if (!clientId || !clientSecret) throw new BadRequestException('Google OAuth not configured');

        const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                code,
                client_id: clientId,
                client_secret: clientSecret,
                redirect_uri: redirectUri,
                grant_type: 'authorization_code',
            }).toString(),
        });
        if (!tokenRes.ok) {
            const err = await tokenRes.text();
            console.error('Google token exchange error:', err);
            throw new BadRequestException(`Google token exchange failed: ${err}`);
        }
        const tokenData = await tokenRes.json();
        const accessToken = tokenData.access_token;
        if (!accessToken) throw new BadRequestException('Google token exchange failed');

        const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
            headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (!userInfoRes.ok) throw new BadRequestException('Failed to fetch Google user info');
        const profile = await userInfoRes.json();
        const oauthUser = {
            email: profile.email,
            name: profile.name || profile.email?.split('@')[0] || 'User',
            avatar: profile.picture,
            provider: 'google',
        };
        return this.handleOAuthLogin(oauthUser);
    }

    private sanitizeUser(user: User): any {
        const obj = user.toObject ? user.toObject() : { ...user };
        delete obj.password;
        return { ...obj, id: (obj._id || obj.id).toString() };
    }

    private async generateUniqueUsername(baseName: string): Promise<string> {
        let base = baseName.toLowerCase().replace(/[^a-z0-9]/g, '').substring(0, 15);
        if (!base) base = 'user';
        
        let username = base;
        let suffix = 1;
        
        while (await this.userService.findByUsername(username)) {
            const randomChunk = Math.floor(Math.random() * 1000).toString();
            username = `${base}${randomChunk}`.substring(0, 20);
            suffix++;
            if (suffix > 50) {
                // Failsafe in extremely rare cases of collision looping
                username = `${base.substring(0, 10)}${Date.now().toString().substring(8)}`
            }
        }
        return username;
    }
}
