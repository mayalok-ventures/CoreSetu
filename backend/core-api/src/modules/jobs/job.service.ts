import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Job } from './entities/job.entity';
import { CreateJobDto } from './dto/create-job.dto';

@Injectable()
export class JobService {
    constructor(
        @InjectModel(Job.name) private jobModel: Model<Job>,
    ) {}

    async createJob(userId: string, createJobDto: CreateJobDto): Promise<any> {
        const job = new this.jobModel({
            ...createJobDto,
            postedBy: userId,
        });
        const saved = await job.save();
        const populated = await saved.populate('postedBy', '-password');
        const obj = populated.toObject();
        return { ...obj, id: obj._id.toString() };
    }

    async getJobs(page: number = 1, limit: number = 20, search?: string, type?: string): Promise<{ jobs: any[], total: number }> {
        const skip = (page - 1) * limit;
        const filter: any = {};
        if (type && type !== 'All') filter.type = type;
        if (search) {
            filter.$or = [
                { title: { $regex: search, $options: 'i' } },
                { companyName: { $regex: search, $options: 'i' } },
                { tags: { $regex: search, $options: 'i' } },
            ];
        }
        const [jobs, total] = await Promise.all([
            this.jobModel.find(filter).populate('postedBy', '-password').sort({ createdAt: -1 }).skip(skip).limit(limit).exec(),
            this.jobModel.countDocuments(filter).exec(),
        ]);
        return {
            jobs: jobs.map(j => {
                const obj = j.toObject();
                return {
                    ...obj,
                    id: obj._id.toString(),
                    company: {
                        name: obj.companyName,
                        logo: obj.companyLogo || null,
                        id: obj.postedBy?._id?.toString() || '',
                    },
                };
            }),
            total,
        };
    }

    async getJobById(jobId: string): Promise<any> {
        const job = await this.jobModel.findById(jobId).populate('postedBy', '-password').exec();
        if (!job) throw new NotFoundException('Job not found');
        const obj = job.toObject();
        return {
            ...obj,
            id: obj._id.toString(),
            company: {
                name: obj.companyName,
                logo: obj.companyLogo || null,
                id: obj.postedBy?._id?.toString() || '',
            },
        };
    }

    async deleteJob(userId: string, jobId: string): Promise<void> {
        const job = await this.jobModel.findById(jobId).exec();
        if (!job) throw new NotFoundException('Job not found');
        if (job.postedBy.toString() !== userId) throw new ForbiddenException('You can only delete your own jobs');
        await job.deleteOne();
    }

    async getJobsByUser(userId: string): Promise<any[]> {
        const jobs = await this.jobModel.find({ postedBy: userId }).sort({ createdAt: -1 }).exec();
        return jobs.map(j => {
            const obj = j.toObject();
            return {
                ...obj,
                id: obj._id.toString(),
                company: {
                    name: obj.companyName,
                    logo: obj.companyLogo || null,
                    id: userId,
                },
            };
        });
    }

    async getJobCountByUser(userId: string): Promise<number> {
        return this.jobModel.countDocuments({ postedBy: userId }).exec();
    }
}
