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
    const responseBody =
      exception instanceof HttpException ? exception.getResponse() : null;
    const supplied =
      responseBody && typeof responseBody === "object"
        ? (responseBody as Record<string, unknown>)
        : {};
    const fields =
      supplied.fields &&
      typeof supplied.fields === "object" &&
      !Array.isArray(supplied.fields)
        ? (supplied.fields as Record<string, unknown>)
        : {};
    const body: ErrorBody = {
      code: this.errorCode(status, supplied.code),
      message:
        status === HttpStatus.INTERNAL_SERVER_ERROR
          ? "An unexpected error occurred."
          : "Request could not be completed.",
      fields,
      requestId: request.id ?? "unavailable",
    };
    response.status(status).json(body);
  }

  private errorCode(status: number, supplied: unknown): string {
    if (
      typeof supplied === "string" &&
      /^[A-Z][A-Z0-9_]{2,63}$/.test(supplied)
    ) {
      return supplied;
    }
    if (status === HttpStatus.INTERNAL_SERVER_ERROR) return "INTERNAL_ERROR";
    if (status === HttpStatus.BAD_REQUEST) return "INVALID_REQUEST";
    if (status === HttpStatus.UNAUTHORIZED) return "UNAUTHENTICATED";
    if (status === HttpStatus.FORBIDDEN) return "FORBIDDEN";
    if (status === HttpStatus.NOT_FOUND) return "NOT_FOUND";
    if (status === HttpStatus.TOO_MANY_REQUESTS) return "RATE_LIMITED";
    if (status === HttpStatus.SERVICE_UNAVAILABLE) return "SERVICE_UNAVAILABLE";
    return "REQUEST_REJECTED";
  }
}
