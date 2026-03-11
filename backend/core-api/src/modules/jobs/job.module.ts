import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Job, JobSchema } from './entities/job.entity';
import { JobService } from './job.service';
import { JobController } from './job.controller';

@Module({
    imports: [MongooseModule.forFeature([{ name: Job.name, schema: JobSchema }])],
    controllers: [JobController],
    providers: [JobService],
    exports: [JobService],
})
export class JobModule {}
