import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import type { Request, Response } from "express";

type ErrorBody = {
  code: string;
  message: string;
  fields: Record<string, unknown>;
  requestId: string;
};

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request & { id?: string }>();
    const response = http.getResponse<Response>();
    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;
    const body: ErrorBody = {
      code:
        status === HttpStatus.INTERNAL_SERVER_ERROR
          ? "INTERNAL_ERROR"
          : "HTTP_ERROR",
      message:
        status === HttpStatus.INTERNAL_SERVER_ERROR
          ? "An unexpected error occurred."
          : "Request could not be completed.",
      fields: {},
      requestId: request.id ?? "unavailable",
    };
    response.status(status).json(body);
  }
}
