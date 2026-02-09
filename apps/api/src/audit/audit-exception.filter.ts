import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from '../database/entities/audit-log.entity';

@Catch()
export class AuditExceptionFilter implements ExceptionFilter {
  constructor(
    @InjectRepository(AuditLog)
    private readonly auditRepo: Repository<AuditLog>,
  ) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest();
    const res = ctx.getResponse();

    const statusCode =
      exception instanceof HttpException ? exception.getStatus() : 500;

    // Log DENY/ERROR (including guard errors like 401/403)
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

    void this.auditRepo.save(log).catch(() => {
      /* swallow logging errors */
    });

    // Re-throw in a standard way
    if (exception instanceof HttpException) {
      const body = exception.getResponse();
      return res.status(statusCode).json(body);
    }

    return res.status(500).json({ message: 'Internal server error' });
  }
}