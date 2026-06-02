import { IsNotEmpty, IsOptional, IsString, Length } from 'class-validator';

/**
 * 注册数据流通对象
 */
export class RegisterDto {
  @IsString()
  @IsNotEmpty({ message: '用户名不能为空' })
  @Length(2, 10, { message: '用户名长度在2-10之间' })
  username: string;

  @IsString()
  @IsNotEmpty({ message: '密码不能为空' })
  @Length(6, 20, { message: '密码长度在6-20之间' })
  password: string;

  /**
   * 头像 URL（先调 /upload 拿到 url 再传过来，可选）
   */
  @IsOptional()
  @IsString()
  avatar?: string;
}
