export const STORAGE_ADAPTER = Symbol("STORAGE_ADAPTER");

export type PutObjectInput = {
  key: string;
  body: Uint8Array;
  contentType: string;
};

export interface StorageAdapter {
  put(input: PutObjectInput): Promise<void>;
  get(key: string): Promise<Uint8Array>;
  remove(key: string): Promise<void>;
  createSignedReadUrl(key: string, ttlSeconds?: number): Promise<string>;
}
