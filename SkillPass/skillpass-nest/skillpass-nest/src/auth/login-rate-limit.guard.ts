import { CanActivate, ExecutionContext, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/** Brute-force protection: limits login attempts per IP address within a time window (HTTP 429). */
@Injectable()
export class LoginRateLimitGuard implements CanActivate {
  private readonly hits = new Map<string, { count: number; resetAt: number }>();

  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const windowMs = Number(this.config.get('LOGIN_RATE_LIMIT_WINDOW_MS', 900000));
    const max = Number(this.config.get('LOGIN_RATE_LIMIT_MAX', 30));
    const now = Date.now();

    if (this.hits.size > 1000) {
      for (const [key, entry] of this.hits) {
        if (entry.resetAt <= now) this.hits.delete(key);
      }
    }

    const key = String(request.ip ?? 'unknown');
    let entry = this.hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      this.hits.set(key, entry);
    }
    entry.count += 1;

    if (entry.count > max) {
      throw new HttpException('Too many login attempts. Please try again later.', HttpStatus.TOO_MANY_REQUESTS);
    }
    return true;
  }
}
