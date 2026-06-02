import {
  IsInt,
  IsISO8601,
  IsNotEmpty,
  IsString,
  Min,
  MaxLength,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PageDto } from '../page.dto';

export class CreateSeckillDto {
  @IsNotEmpty({ message: '物品名称不能为空' })
  @IsString()
  @MaxLength(100, { message: '物品名称过长' })
  title: string;

  @IsNotEmpty({ message: '请上传物品图片' })
  @IsString()
  image: string;

  @Type(() => Number)
  @IsInt({ message: '数量必须是整数' })
  @Min(1, { message: '数量至少为 1' })
  quantity: number;

  @IsNotEmpty({ message: '请选择秒杀开始时间' })
  @IsISO8601({}, { message: '开始时间格式不正确' })
  startTime: string;
}

export class PageSeckillDto extends PageDto {}
