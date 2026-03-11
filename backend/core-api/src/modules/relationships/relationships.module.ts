import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RelationshipsService } from './relationships.service';
import { RelationshipsController } from './relationships.controller';
import { Relationship, RelationshipSchema } from './entities/relationship.entity';
import { NotificationModule } from '../notifications/notification.module';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: Relationship.name, schema: RelationshipSchema },
        ]),
        forwardRef(() => NotificationModule),
    ],
    controllers: [RelationshipsController],
    providers: [RelationshipsService],
    exports: [RelationshipsService],
})
export class RelationshipsModule {}
