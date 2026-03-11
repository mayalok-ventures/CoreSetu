import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from './entities/user.entity';
import { Post, PostSchema } from '../feed/entities/post.entity';
import { Relationship, RelationshipSchema } from '../relationships/entities/relationship.entity';
import { UserService } from './user.service';
import { UserController } from './user.controller';

@Module({
    imports: [MongooseModule.forFeature([
        { name: User.name, schema: UserSchema },
        { name: Post.name, schema: PostSchema },
        { name: Relationship.name, schema: RelationshipSchema },
    ])],
    controllers: [UserController],
    providers: [UserService],
    exports: [UserService],
})
export class UserModule {}
