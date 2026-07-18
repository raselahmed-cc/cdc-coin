import { Injectable } from '@nestjs/common';

@Injectable()
export class UsersService {
  getStatus(): string {
    return 'Users module skeleton ready';
  }
}
