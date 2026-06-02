import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { SeckillService } from './seckill.service';
import { CreateSeckillDto, PageSeckillDto } from './seckill.dto';
import { Result } from '@/utils/Result';
import { PageVo } from '@/vo/page.vo';
import { ADD_SUCCESS } from '@/constants';
import { JwtGuard } from '@/common/guards';
import { Public, User, Log } from '@/common/decorators';
import { CacheTTL } from '@nestjs/cache-manager';

@Controller('seckill')
export class SeckillController {
  constructor(private readonly seckillService: SeckillService) {}

  /**
   * 发布秒杀活动（需登录）
   */
  @Log('发布秒杀')
  @UseGuards(JwtGuard)
  @Post()
  async create(@User() user: any, @Body() dto: CreateSeckillDto) {
    const data = await this.seckillService.create(dto, user);
    return Result.ok(data, ADD_SUCCESS);
  }

  /**
   * 秒杀活动列表（所有人可访问）
   * ttl=1ms 即关掉全局 CacheInterceptor 对该接口的缓存
   */
  @Public()
  @CacheTTL(1)
  @Get()
  async findAll(@Query() query: PageSeckillDto) {
    const { page, pageSize } = query;
    const [rows, total] = await this.seckillService.findAll(query);
    return Result.ok(new PageVo(rows, total, page, pageSize));
  }

  /**
   * 秒杀详情
   */
  @Public()
  @CacheTTL(1)
  @Get(':id')
  async findOne(@Param('id') id: string) {
    const data = await this.seckillService.findOne(id);
    return Result.ok(data);
  }

  /**
   * 参与秒杀（需登录，每人每场限抢一次）
   */
  @Log('参与秒杀')
  @UseGuards(JwtGuard)
  @Post(':id/participate')
  async participate(@User() user: any, @Param('id') id: string) {
    const data = await this.seckillService.participate(id, user);
    return Result.ok(data, '抢购成功');
  }
}
