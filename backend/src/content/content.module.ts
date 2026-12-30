import { Module } from "@nestjs/common";
import { AuditModule } from "../audit/audit.module.js";
import { StorageModule } from "../storage/storage.module.js";
import { AudioService } from "./audio.service.js";
import { ContentController } from "./content.controller.js";
import { ContentService } from "./content.service.js";
import { QuranSourceImportService } from "./quran-source-import.service.js";

@Module({
  imports: [AuditModule, StorageModule],
  controllers: [ContentController],
  providers: [ContentService, QuranSourceImportService, AudioService],
})
export class ContentModule {}
