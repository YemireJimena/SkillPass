import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { Response } from 'express';
import { QueryFailedError } from 'typeorm';

/**
 * Every error leaves the API in the format from Lab 5:
 * { success: false, statusCode, message, errors: [...], timestamp }
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exceptions');

  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();

    let status: number = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let errors: string[] = ['An unexpected error occurred'];

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse() as any;
      if (typeof body === 'string') {
        message = body;
        errors = [body];
      } else if (Array.isArray(body?.message)) {
        message = 'Request validation failed';
        errors = body.message;
      } else {
        message = body?.message ?? exception.message;
        errors = Array.isArray(body?.errors) ? body.errors : [message];
      }
    } else if (exception instanceof QueryFailedError) {
      const code: string = (exception as any).code ?? (exception as any).driverError?.code;
      switch (code) {
        case 'ER_DUP_ENTRY':
          status = HttpStatus.CONFLICT;
          message = 'Resource already exists';
          errors = ['A record with the same unique value already exists'];
          break;
        case 'ER_ROW_IS_REFERENCED':
        case 'ER_ROW_IS_REFERENCED_2':
          status = HttpStatus.CONFLICT;
          message = 'Resource is in use';
          errors = ['This record is still referenced by other records and cannot be deleted'];
          break;
        case 'ER_NO_REFERENCED_ROW':
        case 'ER_NO_REFERENCED_ROW_2':
          status = HttpStatus.BAD_REQUEST;
          message = 'Invalid reference';
          errors = ['A referenced record does not exist'];
          break;
        case 'ER_DATA_TOO_LONG':
        case 'ER_TRUNCATED_WRONG_VALUE':
        case 'ER_WARN_DATA_OUT_OF_RANGE':
          status = HttpStatus.BAD_REQUEST;
          message = 'Malformed value';
          errors = ['A supplied value is too long or has an invalid format'];
          break;
        default:
          this.logger.error(exception.message, exception.stack);
      }
    } else {
      this.logger.error(String((exception as any)?.message ?? exception), (exception as any)?.stack);
    }

    response.status(status).json({
      success: false,
      statusCode: status,
      message,
      errors,
      timestamp: new Date().toISOString()
    });
  }
}
