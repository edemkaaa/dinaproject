import { Controller, Get, Req, Res, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Request, Response } from 'express';

@Controller('auth')
export class AuthController {
  @Get('google')
  @UseGuards(AuthGuard('google'))
  async googleAuth() {
    // Initiates Google OAuth flow
  }

  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  async googleAuthCallback(@Req() req: Request, @Res() res: Response) {
    // Redirect to frontend after successful login
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    res.redirect(`${frontendUrl}/dashboard`);
  }

  @Get('me')
  async getMe(@Req() req: Request) {
    if (req.user) {
      return {
        success: true,
        data: req.user,
      };
    }

    return {
      success: false,
      message: 'Not authenticated',
    };
  }

  @Get('logout')
  async logout(@Req() req: Request, @Res() res: Response) {
    req.logout((err) => {
      if (err) {
        return res.status(500).json({ success: false, message: 'Logout failed' });
      }
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
      res.redirect(frontendUrl);
    });
  }

  // Мок-авторизация для разработки без Google OAuth
  @Get('dev-login')
  async devLogin(@Req() req: Request) {
    const mockUser = {
      id: 'dev-user-1',
      email: 'dev@logistics.local',
      name: 'Developer',
      picture: '',
    };

    // @ts-ignore
    req.session.user = mockUser;

    return {
      success: true,
      data: mockUser,
      message: 'Development login successful',
    };
  }
}
