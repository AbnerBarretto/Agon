import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { maskEmail } from '../utils/mask-utils';

export interface ResponseFormat<T> {
  success: boolean;
  statusCode: number;
  data: T;
  timestamp: string;
}

function sanitizeObject(data: any): any {
  if (!data || typeof data !== 'object') {
    return data;
  }

  if (Array.isArray(data)) {
    return data.map(item => sanitizeObject(item));
  }

  const sanitized: Record<string, any> = { ...data };

  // Remove campos de credenciais confidenciais se vazarem acidentalmente
  delete sanitized.password;
  delete sanitized.passwordHash;
  delete sanitized.password_hash;
  delete sanitized.salt;

  // Mascara e-mail se existir e não for explicitamente solicitado puro
  if (typeof sanitized.email === 'string' && !sanitized.rawEmail) {
    sanitized.maskedEmail = maskEmail(sanitized.email);
  }

  // Sanitiza objetos aninhados
  for (const key of Object.keys(sanitized)) {
    if (sanitized[key] && typeof sanitized[key] === 'object') {
      sanitized[key] = sanitizeObject(sanitized[key]);
    }
  }

  return sanitized;
}

@Injectable()
export class TransformResponseInterceptor<T>
  implements NestInterceptor<T, ResponseFormat<T>>
{
  intercept(
    context: ExecutionContext,
    next: CallHandler
  ): Observable<ResponseFormat<T>> {
    const httpCtx = context.switchToHttp();
    const response = httpCtx.getResponse();
    const statusCode = response.statusCode || 200;

    return next.handle().pipe(
      map(data => ({
        success: true,
        statusCode,
        data: sanitizeObject(data),
        timestamp: new Date().toISOString()
      }))
    );
  }
}
