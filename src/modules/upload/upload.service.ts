import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class UploadService {
  constructor(private readonly configService: ConfigService) {}

  async uploadFile(file: Express.Multer.File): Promise<string> {
    // TODO: 到这里其实文件已经上传到服务器本地了，需要有后续的存储需求，比如要上传到云存储服务中，可以在这里继续处理
    const domain = this.configService.get('DOMAIN');
    const dest = this.configService.get<string>('MULTER_DEST') || '';
    // main.ts 中已注册 useStaticAssets(public, { prefix: '/static/' })
    // 所以物理目录里 public/upload/xxx 对应的访问 URL 为 /static/upload/xxx
    const relative = dest.replace(/^public[\\/]?/, '');
    const subDir = relative ? `${relative.replace(/\\/g, '/')}/` : '';
    return `${domain}/static/${subDir}${file.filename}`;
  }
}
