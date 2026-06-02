import { Column, Entity } from 'typeorm';
import { Base } from '@/modules/base.entity';

@Entity({ name: 'seckill', comment: '秒杀活动表' })
export class Seckill extends Base {
  @Column({ length: 100, comment: '物品名称' })
  title: string;

  @Column({ length: 500, comment: '物品图片URL' })
  image: string;

  @Column({ comment: '秒杀商品总数量' })
  quantity: number;

  @Column({ name: 'remaining', comment: '剩余可抢数量' })
  remaining: number;

  @Column({
    name: 'start_time',
    type: 'timestamp',
    comment: '秒杀开始时间（到点才可参与）',
  })
  startTime: Date;
}
