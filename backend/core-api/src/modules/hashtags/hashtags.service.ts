import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Hashtag } from './entities/hashtag.entity';

@Injectable()
export class HashtagsService {
    constructor(
        @InjectModel(Hashtag.name)
        private hashtagModel: Model<Hashtag>,
    ) {}

    async createHashtag(tag: string): Promise<Hashtag> {
        const existingHashtag = await this.hashtagModel.findOne({ tag: tag.toLowerCase() }).exec();
        if (existingHashtag) {
            existingHashtag.count += 1;
            return existingHashtag.save();
        }

        const newHashtag = new this.hashtagModel({
            tag: tag.toLowerCase(),
            count: 1,
        });
        return newHashtag.save();
    }

    async getHashtag(tag: string): Promise<Hashtag | null> {
        return this.hashtagModel.findOne({ tag: tag.toLowerCase() }).exec();
    }

    async searchHashtags(query: string): Promise<Hashtag[]> {
        const regex = new RegExp(query, 'i');
        return this.hashtagModel
            .find({ tag: { $regex: regex } })
            .sort({ count: -1 })
            .limit(20)
            .exec();
    }

    async getTrendingHashtags(): Promise<Hashtag[]> {
        return this.hashtagModel
            .find()
            .sort({ count: -1 })
            .limit(10)
            .exec();
    }

    async updateHashtagCount(tag: string, increment: number = 1): Promise<void> {
        await this.hashtagModel.updateOne(
            { tag: tag.toLowerCase() },
            { $inc: { count: increment } }
        ).exec();
    }
}
