import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Request } from "express";
import { SessionTokenService } from "./session-token.service.js";
import { AuthorizationService } from "./authorization.service.js";
import {
  PUBLIC_ROUTE_KEY,
  ROUTE_ACTION_KEY,
  type RouteAction,
} from "./route-permissions.js";

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokens: SessionTokenService,
    private readonly authorization: AuthorizationService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const handler = context.getHandler();
    const controller = context.getClass();
    const isPublic = this.reflector.getAllAndOverride<boolean>(
      PUBLIC_ROUTE_KEY,
      [handler, controller],
    );
    if (isPublic) return true;

    const action = this.reflector.getAllAndOverride<RouteAction>(
      ROUTE_ACTION_KEY,
      [handler, controller],
    );
    if (!action) {
      throw new ForbiddenException("Protected route has no declared action.");
    }

    const request = context.switchToHttp().getRequest<Request>();
    const authorization = request.headers.authorization;
    if (
      typeof authorization !== "string" ||
      !authorization.startsWith("Bearer ")
    ) {
      throw new UnauthorizedException();
    }
    const token = authorization.slice("Bearer ".length).trim();
    if (!token) throw new UnauthorizedException();

    const user = await this.tokens.authenticateAccessToken(token);
    this.authorization.assertAllowed(user.roles, action);
    request.authUser = user;
    return true;
  }
}
