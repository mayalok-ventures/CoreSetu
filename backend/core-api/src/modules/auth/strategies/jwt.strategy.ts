import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-jwt';
import { Request } from 'express';
import { UserService } from '../../users/user.service';

function extractJwt(req: Request): string | null {
    if (req?.cookies?.access_token) {
        return req.cookies.access_token;
    }
    const auth = req?.headers?.authorization;
    if (auth && auth.startsWith('Bearer ')) {
        return auth.slice(7);
    }
    return null;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
    constructor(private userService: UserService) {
        super({
            jwtFromRequest: extractJwt,
            ignoreExpiration: false,
            secretOrKey: process.env.JWT_SECRET || 'coreset-dev-secret',
        });
    }

    async validate(payload: { sub: string; email: string }) {
        const user = await this.userService.findById(payload.sub);
        if (!user) throw new UnauthorizedException();
        const obj = user.toObject();
        return { ...obj, id: obj._id.toString() };
    }
}
