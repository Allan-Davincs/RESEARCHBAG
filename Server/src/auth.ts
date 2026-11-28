import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { Request } from 'express';

export type AuthenticatedRequest = Request & { researcherId: string; email: string };

@Injectable()
export class AuthGuard implements CanActivate {
  private readonly issuer: string;
  private readonly jwks: ReturnType<typeof createRemoteJWKSet>;

  constructor() {
    const base = process.env.SUPABASE_URL;
    if (!base) throw new Error('SUPABASE_URL is required');
    this.issuer = `${base.replace(/\/$/, '')}/auth/v1`;
    this.jwks = createRemoteJWKSet(new URL(`${this.issuer}/.well-known/jwks.json`));
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const header = request.headers.authorization;
    if (!header?.startsWith('Bearer ')) throw new UnauthorizedException('Bearer token required');
    try {
      const { payload } = await jwtVerify(header.slice(7), this.jwks, {
        issuer: this.issuer,
        audience: 'authenticated',
      });
      if (typeof payload.sub !== 'string' || typeof payload.email !== 'string') throw new Error('Missing identity');
      request.researcherId = payload.sub;
      request.email = payload.email;
      return true;
    } catch {
      throw new UnauthorizedException('Invalid access token');
    }
  }
}
