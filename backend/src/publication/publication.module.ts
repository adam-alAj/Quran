import { Module } from "@nestjs/common";
import { ContentModule } from "../content/content.module.js";
import { PublicationController } from "./publication.controller.js";
import { PublicationService } from "./publication.service.js";
import {
  createDefaultPublishCheckRegistry,
  PublishCheckRegistry,
} from "./publish-checks.js";

export const PUBLISH_CHECK_REGISTRY = Symbol("PUBLISH_CHECK_REGISTRY");

@Module({
  imports: [ContentModule],
  controllers: [PublicationController],
  providers: [
    {
      provide: PublishCheckRegistry,
      useFactory: () => createDefaultPublishCheckRegistry(),
    },
    PublicationService,
  ],
  exports: [PublicationService, PublishCheckRegistry],
})
export class PublicationModule {}
