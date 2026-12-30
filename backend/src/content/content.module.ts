import { Module } from "@nestjs/common";
import { AuditModule } from "../audit/audit.module.js";
import { StorageModule } from "../storage/storage.module.js";
import { AudioService } from "./audio.service.js";
import { ContentController } from "./content.controller.js";
import { ContentService } from "./content.service.js";
import { ContentWorkflowService } from "./content-workflow.service.js";
import { QuranSourceImportService } from "./quran-source-import.service.js";

@Module({
  imports: [AuditModule, StorageModule],
  controllers: [ContentController],
  providers: [
    ContentService,
    ContentWorkflowService,
    QuranSourceImportService,
    AudioService,
  ],
  exports: [ContentService, ContentWorkflowService, AudioService],
})
export class ContentModule {}
