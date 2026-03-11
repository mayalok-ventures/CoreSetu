import { Controller, Post, UseGuards, UseInterceptors, UploadedFile, BadRequestException, Logger } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { extname } from 'path';
import { randomBytes } from 'crypto';

const S3_BUCKET = process.env.S3_BUCKET || 'coresetu-uploads';
const S3_REGION = process.env.S3_REGION || 'ap-south-1';

const s3 = new S3Client({ region: S3_REGION });

@Controller('upload')
@UseGuards(JwtAuthGuard)
export class UploadController {
    private readonly logger = new Logger(UploadController.name);

    @Post()
    @UseInterceptors(FileInterceptor('file', {
        limits: {
            fileSize: 5 * 1024 * 1024,
            files: 1,
        },
        fileFilter: (req, file: Express.Multer.File, cb) => {
            if (!file) return cb(new BadRequestException('No file provided'), false);
            const allowedMimes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
            const allowedExts = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
            const ext = extname(file.originalname || '').toLowerCase();
            if (!allowedMimes.includes(file.mimetype || '') || !allowedExts.includes(ext)) {
                return cb(new BadRequestException('Only image files (JPG, PNG, GIF, WebP) are allowed'), false);
            }
            cb(null, true);
        },
    }))
    async uploadFile(@UploadedFile() file: any) {
        if (!file) throw new BadRequestException('No file provided');

        const key = `images/${randomBytes(16).toString('hex')}${extname(file.originalname)}`;

        await s3.send(new PutObjectCommand({
            Bucket: S3_BUCKET,
            Key: key,
            Body: file.buffer,
            ContentType: file.mimetype,
        }));

        const url = `https://${S3_BUCKET}.s3.${S3_REGION}.amazonaws.com/${key}`;
        this.logger.log(`File uploaded to S3: ${key}`);

        return {
            url,
            filename: key,
            originalName: file.originalname,
            size: file.size,
            mimetype: file.mimetype,
        };
    }

    @Post('video')
    @UseInterceptors(FileInterceptor('file', {
        limits: { fileSize: 100 * 1024 * 1024 },
        fileFilter: (req, file, cb) => {
            if (file.mimetype.match(/\/(mp4|webm|quicktime|x-msvideo)$/)) {
                cb(null, true);
            } else {
                cb(new BadRequestException('Only video files are allowed (mp4, webm, mov, avi)'), false);
            }
        },
    }))
    async uploadVideo(@UploadedFile() file: any) {
        if (!file) throw new BadRequestException('No file provided');

        const key = `videos/${Date.now()}-${Math.round(Math.random() * 1e9)}${extname(file.originalname)}`;

        await s3.send(new PutObjectCommand({
            Bucket: S3_BUCKET,
            Key: key,
            Body: file.buffer,
            ContentType: file.mimetype,
        }));

        const url = `https://${S3_BUCKET}.s3.${S3_REGION}.amazonaws.com/${key}`;
        return { url, filename: key };
    }
}
