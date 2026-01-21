import { Injectable } from '@nestjs/common';

export interface User {
  id: string;
  email: string;
  name: string;
  picture: string;
}

@Injectable()
export class AuthService {
  private users: Map<string, User> = new Map();

  async validateUser(profile: any): Promise<User> {
    const { id, emails, displayName, photos } = profile;

    let user = this.users.get(id);

    if (!user) {
      user = {
        id,
        email: emails?.[0]?.value || '',
        name: displayName || '',
        picture: photos?.[0]?.value || '',
      };
      this.users.set(id, user);
    }

    return user;
  }

  async findById(id: string): Promise<User | null> {
    return this.users.get(id) || null;
  }
}
