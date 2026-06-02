import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Seckill } from './seckill.entity';
import { SeckillRecord } from './seckill-record.entity';
import { SeckillService } from './seckill.service';
import { SeckillController } from './seckill.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Seckill, SeckillRecord])],
  controllers: [SeckillController],
  providers: [SeckillService],
  exports: [SeckillService],
})
export class SeckillModule {}
