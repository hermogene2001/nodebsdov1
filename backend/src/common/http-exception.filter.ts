import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: any, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse();
    const req = ctx.getRequest();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse() as any;
      const message =
        typeof body === 'string'
          ? body
          : Array.isArray(body?.message)
            ? body.message.join(', ')
            : body?.message || exception.message || 'Request failed';
      return res.status(status).json({
        success: false,
        message,
        error: body?.error || exception.name,
        statusCode: status,
        path: req?.url,
      });
    }

    const status = HttpStatus.INTERNAL_SERVER_ERROR;
    const message = exception?.message || 'Internal server error';
    return res.status(status).json({
      success: false,
      message,
      error: 'InternalServerError',
      statusCode: status,
      path: req?.url,
    });
  }
}
