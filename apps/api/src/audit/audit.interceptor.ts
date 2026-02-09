// apps/api/src/audit/audit.interceptor.ts
import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Observable, tap } from 'rxjs';
import { AuditLog } from '../database/entities/audit-log.entity';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    @InjectRepository(AuditLog)
    private readonly auditRepo: Repository<AuditLog>,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    const res = context.switchToHttp().getResponse();

    const writeLog = (statusCode: number) => {
      const userId =
        req?.rbacContext?.actorId ??
        req?.user?.userId ??
        req?.user?.id ??
        req?.user?.sub ??
        null;

      const organizationId =
        req?.rbacContext?.organizationId ??
        req?.params?.organizationId ??
        req?.body?.organizationId ??
        req?.query?.organizationId ??
        null;

      const log = this.auditRepo.create({
        userId,
        method: req.method,
        path: req.originalUrl ?? req.url,
        statusCode,
        organizationId,
      });

      // Fire-and-forget
      void this.auditRepo.save(log).catch(() => {
        /* swallow logging errors */
      });
    };

    return next.handle().pipe(
      tap({
        next: () => writeLog(res.statusCode),
        error: (err) => {
          const statusCode =
            typeof err?.getStatus === 'function'
              ? err.getStatus()
              : err?.status ?? 500;
          writeLog(statusCode);
        },
      }),
    );
  }
}