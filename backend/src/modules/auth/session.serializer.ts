import { Injectable } from '@nestjs/common';
import { PassportSerializer } from '@nestjs/passport';
import { AuthService, User } from './auth.service';

@Injectable()
export class SessionSerializer extends PassportSerializer {
  constructor(private authService: AuthService) {
    super();
  }

  serializeUser(user: User, done: (err: Error | null, id?: string) => void): void {
    done(null, user.id);
  }

  async deserializeUser(id: string, done: (err: Error | null, user?: User | null) => void): Promise<void> {
    const user = await this.authService.findById(id);
    done(null, user);
  }
}
