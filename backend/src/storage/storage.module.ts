import { Module } from "@nestjs/common";
import { LocalObjectStorageAdapter } from "./local-object-storage.adapter.js";
import { STORAGE_ADAPTER } from "./storage.port.js";

@Module({
  providers: [
    LocalObjectStorageAdapter,
    { provide: STORAGE_ADAPTER, useExisting: LocalObjectStorageAdapter },
  ],
  exports: [STORAGE_ADAPTER],
})
export class StorageModule {}
