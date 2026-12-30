import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Req,
  Res,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { requirePermission, ROUTE_ACTION } from "../auth/route-permissions.js";
import { CatalogService } from "./catalog.service.js";

@Controller("catalog")
@ApiTags("learner catalog")
@ApiBearerAuth()
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get("curriculum")
  @requirePermission(ROUTE_ACTION.LEARNER_CATALOG_ACCESS)
  async curriculum(@Req() request: Request, @Res() response: Response) {
    await sendCatalog(response, request, await this.catalog.curriculum());
  }

  @Get("topics/:topicId/lessons")
  @requirePermission(ROUTE_ACTION.LEARNER_CATALOG_ACCESS)
  async topicLessons(
    @Param("topicId", ParseUUIDPipe) topicId: string,
    @Req() request: Request,
    @Res() response: Response,
  ) {
    await sendCatalog(
      response,
      request,
      await this.catalog.topicLessons(topicId),
    );
  }

  @Get("lessons/:lessonId")
  @requirePermission(ROUTE_ACTION.LEARNER_CATALOG_ACCESS)
  async lessonDetail(
    @Param("lessonId", ParseUUIDPipe) lessonId: string,
    @Req() request: Request,
    @Res() response: Response,
  ) {
    await sendCatalog(
      response,
      request,
      await this.catalog.lessonDetail(lessonId),
    );
  }

  @Get("disclaimer")
  @requirePermission(ROUTE_ACTION.LEARNER_CATALOG_ACCESS)
  async disclaimer(@Req() request: Request, @Res() response: Response) {
    await sendCatalog(response, request, await this.catalog.disclaimer());
  }
}

function sendCatalog(
  response: Response,
  request: Request,
  body: { version: string },
): void {
  const etag = `"${body.version}"`;
  response.setHeader("ETag", etag);
  response.setHeader("Cache-Control", "no-cache");
  response.setHeader("Vary", "Authorization");
  const header: string | string[] | undefined =
    request.headers["if-none-match"];
  const candidates: string[] = Array.isArray(header)
    ? header
    : header
      ? [header]
      : [];
  const matches = candidates.some((value: string) =>
    value
      .split(",")
      .map((entry) => entry.trim().replace(/^W\//, ""))
      .includes(etag),
  );
  if (matches) {
    response.status(304).end();
    return;
  }
  response.status(200).json(body);
}
