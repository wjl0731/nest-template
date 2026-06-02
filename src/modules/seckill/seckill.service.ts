import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Seckill } from './seckill.entity';
import { SeckillRecord } from './seckill-record.entity';
import { CreateSeckillDto, PageSeckillDto } from './seckill.dto';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';

@Injectable()
export class SeckillService {
  constructor(
    @InjectRepository(Seckill) private seckillRep: Repository<Seckill>,
    private dataSource: DataSource,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  /**
   * 清掉全局 CacheInterceptor 的列表/详情缓存
   */
  private async invalidateCache() {
    try {
      // cache-manager v5 的清空方法
      const store: any = this.cacheManager;
      if (typeof store.reset === 'function') {
        await store.reset();
      } else if (typeof store.clear === 'function') {
        await store.clear();
      } else if (store.store && typeof store.store.reset === 'function') {
        await store.store.reset();
      }
    } catch (e) {
      Logger.warn(`清缓存失败: ${e?.message}`, 'SeckillService');
    }
  }

  async create(dto: CreateSeckillDto, user?: any) {
    const startTime = new Date(dto.startTime);
    if (startTime.getTime() <= Date.now()) {
      throw new BadRequestException('秒杀开始时间必须晚于当前时间');
    }
    const entity = this.seckillRep.create({
      title: dto.title,
      image: dto.image,
      quantity: dto.quantity,
      remaining: dto.quantity,
      startTime,
      createUserId: user?.id,
      createUserName: user?.username,
    });
    const saved = await this.seckillRep.save(entity);
    await this.invalidateCache();
    return saved;
  }

  async findAll(query: PageSeckillDto) {
    const { page, pageSize } = query;
    return this.seckillRep.findAndCount({
      where: { isDeleted: false },
      order: { createTime: 'DESC' },
      take: pageSize,
      skip: (page - 1) * pageSize,
    });
  }

  async findOne(id: string) {
    return this.seckillRep.findOne({ where: { id, isDeleted: false } });
  }

  /**
   * 参与秒杀：原子扣减剩余库存（防超卖）+ 唯一索引去重（防一人多抢）
   */
  async participate(id: string, user: { id: string; username?: string }) {
    if (!user?.id) throw new BadRequestException('请先登录');

    return await this.dataSource.transaction(async (manager) => {
      const seckillRepo = manager.getRepository(Seckill);
      const recordRepo = manager.getRepository(SeckillRecord);

      const item = await seckillRepo.findOne({
        where: { id, isDeleted: false },
      });
      if (!item) throw new BadRequestException('活动不存在');
      if (item.startTime.getTime() > Date.now()) {
        throw new BadRequestException('秒杀尚未开始');
      }

      // 先插记录：靠 uniq_seckill_user 防止一人多抢
      try {
        await recordRepo.insert({
          seckillId: id,
          userId: user.id,
          userName: user.username,
          seckillTitle: item.title,
          createUserId: user.id,
          createUserName: user.username,
        });
      } catch (e: any) {
        // MySQL 唯一索引冲突
        if (e?.code === 'ER_DUP_ENTRY' || e?.errno === 1062) {
          throw new BadRequestException('您已参与过本场秒杀');
        }
        throw e;
      }

      // 再原子扣库存
      const result = await seckillRepo
        .createQueryBuilder()
        .update(Seckill)
        .set({ remaining: () => 'remaining - 1' })
        .where('id = :id AND remaining > 0', { id })
        .execute();
      if (!result.affected) {
        // 库存抢光 → 回滚整个事务（包括上面那条 record）
        throw new BadRequestException('已被抢光');
      }

      const updated = await seckillRepo.findOne({ where: { id } });
      await this.invalidateCache();
      return updated;
    });
  }
}
