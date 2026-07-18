import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class PermissionMiddleware implements NestMiddleware {
  use(req: Request & { user?: { permissions?: string[] } }, res: Response, next: NextFunction): void {
    req.user = req.user ?? { permissions: [] };
    req.user.permissions = req.user.permissions ?? [];
    next();
  }
}
