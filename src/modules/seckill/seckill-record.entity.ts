import { Column, Entity, Index } from 'typeorm';
import { Base } from '@/modules/base.entity';

/**
 * 秒杀参与记录
 * 同一活动同一用户唯一，靠数据库唯一索引兜底防止一人多抢
 */
@Entity({ name: 'seckill_record', comment: '秒杀参与记录表' })
@Index('uniq_seckill_user', ['seckillId', 'userId'], { unique: true })
export class SeckillRecord extends Base {
  @Column({ name: 'seckill_id', length: 36, comment: '秒杀活动ID' })
  seckillId: string;

  @Column({ name: 'user_id', length: 36, comment: '用户ID' })
  userId: string;

  @Column({
    name: 'user_name',
    length: 50,
    nullable: true,
    comment: '用户名（冗余便于查询展示）',
  })
  userName: string;

  @Column({ name: 'seckill_title', length: 100, comment: '活动标题（冗余）' })
  seckillTitle: string;
}
