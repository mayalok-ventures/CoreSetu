import 'dotenv/config';
import { setServers } from 'dns';
setServers(['8.8.8.8', '8.8.4.4']);
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AllExceptionsFilter } from './filters/all-exceptions.filter';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { existsSync, mkdirSync } from 'fs';

async function bootstrap() {
    const uploadDir = join(process.cwd(), 'uploads');
    const videosDir = join(uploadDir, 'videos');
    if (!existsSync(uploadDir)) mkdirSync(uploadDir, { recursive: true });
    if (!existsSync(videosDir)) mkdirSync(videosDir, { recursive: true });

    const app = await NestFactory.create<NestExpressApplication>(AppModule);
    
    // Security headers
    app.use(helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'", "'unsafe-inline'"],
                styleSrc: ["'self'", "'unsafe-inline'"],
                imgSrc: ["'self'", "data:", "https:"],
                connectSrc: ["'self'", "https://coresetu.com"],
                fontSrc: ["'self'"],
                objectSrc: ["'none'"],
                mediaSrc: ["'self'"],
                frameSrc: ["'none'"],
            },
        },
        crossOriginEmbedderPolicy: false,
    }));
    
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    app.useGlobalFilters(new AllExceptionsFilter());
    app.use(cookieParser());
    app.useStaticAssets(uploadDir, { prefix: '/uploads' });
    
    const allowedOrigins = process.env.CORS_ORIGINS 
        ? process.env.CORS_ORIGINS.split(',').map(o => o.trim())
        : ['http://localhost:3000', 'https://coresetu.com', 'https://www.coresetu.com', 'http://coreset-api-alb-2142716096.ap-south-1.elb.amazonaws.com'];
    
    app.enableCors({
        origin: allowedOrigins,
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
    });
    const port = process.env.PORT || 4000;
    await app.listen(port);
    console.log(`Backend running on port ${port}`);
}
bootstrap();
