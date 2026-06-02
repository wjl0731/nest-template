import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpException,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import * as svgCaptcha from 'svg-captcha';
import type { Response } from 'express';
import { LoginDto } from './login.dto';
import { RegisterDto } from './register.dto';
import { Result } from '@/utils/Result';
import {
  ADD_SUCCESS,
  EDIT_SUCCESS,
  LOGIN_SUCCESS,
  LOGOUT_SUCCESS,
} from '@/constants';
import { JwtGuard, LocalGuard } from '@/common/guards';
import { RedisService } from '@/shared/redis/redis.service';
import { UpdatePasswordDto } from '../user/dto/user.dto';
import { UserService } from '../user/user.service';
import { SharedService } from '@/shared/shared.service';
import { PermissionService } from '../permission/permission.service';
import { Meta, RouterVo } from '@/vo/router.vo';
import { Log, User, Public } from '@/common/decorators';
import { ProfileVo } from '@/vo/profile.vo';
import { CacheKey } from '@nestjs/cache-manager';

@Controller()
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly redisService: RedisService,
    private readonly userService: UserService,
    private readonly permissionService: PermissionService,
  ) {}

  @Log('登录')
  @Public()
  @UseGuards(LocalGuard) // 会将当前请求的user对象挂载到request上
  @Post('login')
  async login(
    @Req() req: any,
    @Res() res: Response,
    @Body() loginDto: LoginDto,
  ) {
    // 执行登录
    const tokens = await this.authService.login(req.user);
    const { accessToken, refreshToken } = tokens;
    res.setHeader('Authorization', accessToken);
    res.setHeader('RefreshToken', refreshToken);
    res.send(Result.ok(tokens, LOGIN_SUCCESS));
  }

  /**
   * 用户注册（仅需用户名和密码）
   * @param registerDto 注册参数
   */
  @Log('注册')
  @Public()
  @Post('register')
  async register(@Body() registerDto: RegisterDto) {
    const user = await this.userService.register(registerDto);
    delete user.password;
    return Result.ok(user, ADD_SUCCESS);
  }

  @UseGuards(JwtGuard)
  @Post('logout')
  async logout(@User('id') id: string) {
    id && (await this.authService.logout(id));
    return Result.ok(undefined, LOGOUT_SUCCESS);
  }

  /**
   * 获取菜单路由
   */
  @UseGuards(JwtGuard)
  @Get('route')
  async getRouteTree() {
    const menus = await this.permissionService.findMenuRoute();
    if (!menus.length)
      throw new HttpException('暂无菜单', HttpStatus.NOT_FOUND);
    const routes = menus.map((item) => {
      const routerVo = new RouterVo(item);
      routerVo.meta = new Meta(item);
      return routerVo;
    });
    return Result.ok(SharedService.handleTree(routes));
  }

  /**
   * 获取当前登录用户的个人信息（前端 userinfo 接口）
   */
  @UseGuards(JwtGuard)
  @Get('profile')
  async getUserInfo(@User() profileVo: ProfileVo) {
    return Result.ok(profileVo);
  }

  /**
   * 别名：/userinfo —— 与 /profile 等价，便于前端语义化调用
   */
  @UseGuards(JwtGuard)
  @Get('userinfo')
  async getUserinfoAlias(@User() profileVo: ProfileVo) {
    return Result.ok(profileVo);
  }

  /**
   * 重置当前登录账号的密码
   * @param id 当前登录用户id
   * @param body 请求体
   */
  @UseGuards(JwtGuard)
  @Post('reset-password')
  async changePassword(
    @User('id') id: string,
    @Body() body: UpdatePasswordDto,
  ) {
    const { password } = body;
    await this.userService.resetPassword(id, password);
    await this.authService.logout(id);
    return Result.ok(undefined, EDIT_SUCCESS);
  }

  @Log('刷新token')
  @Public()
  @Get('refresh-token')
  async refreshToken(@User() user: string, @Res() res: Response) {
    console.log(JSON.stringify(user), 'refreshToken');
    const result = await this.authService.refreshToken(user);
    const { accessToken, refreshToken } = result;
    res.setHeader('Authorization', accessToken);
    res.setHeader('RefreshToken', refreshToken);
    res.send(Result.ok(result));
  }
}
