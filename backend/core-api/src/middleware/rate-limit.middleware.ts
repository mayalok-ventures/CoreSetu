import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';

@Injectable()
export class RateLimitMiddleware implements NestMiddleware {
  // Strict limit for login/register only (prevent brute force)
  private static authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 50, // 50 attempts per window (was 20 — too strict)
    message: {
      message: 'Too many authentication attempts, please try again later.',
      error: 'Too Many Requests',
      statusCode: 429
    },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req: Request) => {
      // Use real IP behind proxy/ALB
      return (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip || 'unknown';
    },
  });

  private static generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 2000, // 2000 requests per 15 min (was 300 — too low for polling app)
    message: {
      message: 'Too many requests, please try again later.',
      error: 'Too Many Requests',
      statusCode: 429
    },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req: Request) => {
      return (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip || 'unknown';
    },
  });

  use(req: Request, res: Response, next: NextFunction) {
    // Skip rate limiting for health checks
    if (req.path === '/health' || req.path === '/') {
      return next();
    }
    // Only strict rate limit on login/register/google-token
    if (req.path === '/auth/login' || req.path === '/auth/register' || req.path === '/auth/google/token') {
      RateLimitMiddleware.authLimiter(req, res, next);
    } else {
      RateLimitMiddleware.generalLimiter(req, res, next);
    }
  }
}
