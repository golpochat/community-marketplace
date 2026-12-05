import { Injectable } from '@nestjs/common';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { createHash, randomUUID } from 'node:crypto';
import { readdir, stat, unlink } from 'node:fs/promises';
import path from 'node:path';

import type { AvatarUploadUrlResponse } from '@community-marketplace/types';

import {
  buildDevUploadUrl,
  buildR2PublicUrl,
  extractStorageKeyFromUrl,
  isR2Configured,
} from '../../../libs/asset-url.lib';
import { LoggerLib } from '../../../libs/logger.lib';

export type R2AssetCategory =
  | 'user-avatars'
  | 'store-banners'
  | 'store-logos'
  | 'listing-images'
  | 'verification-documents'
  | 'dispute-evidence'
  | 'system-assets';

const CATEGORY_PREFIX: Record<R2AssetCategory, string> = {
  'user-avatars': 'user-avatars',
  'store-banners': 'store-banners',
  'store-logos': 'store-logos',
  'listing-images': 'listing-images',
  'verification-documents': 'verification-documents',
  'dispute-evidence': 'dispute-evidence',
  'system-assets': 'system-assets',
};

@Injectable()
export class R2StorageService {
  private readonly accountId = process.env.R2_ACCOUNT_ID;
  private readonly accessKeyId = process.env.R2_ACCESS_KEY_ID;
  private readonly secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  private readonly bucket = process.env.R2_BUCKET ?? 'community-marketplace';
  private readonly endpoint =
    process.env.R2_ENDPOINT ??
    (this.accountId ? `https://${this.accountId}.r2.cloudflarestorage.com` : undefined);
  private client: S3Client | null = null;
  private readonly localUploadRoot = path.join(process.cwd(), '.data', 'uploads');

  constructor(private readonly logger: LoggerLib) {}

  isConfigured(): boolean {
    return isR2Configured();
  }

  private getClient(): S3Client {
    if (!this.client) {
      if (!this.isConfigured()) {
        throw new Error('R2 storage is not configured');
      }
      this.client = new S3Client({
        region: 'auto',
        endpoint: this.endpoint,
        credentials: {
          accessKeyId: this.accessKeyId!,
          secretAccessKey: this.secretAccessKey!,
        },
      });
    }
    return this.client;
  }

  buildKey(category: R2AssetCategory, ownerId: string, fileName?: string, contentType?: string) {
    const ext =
      fileName?.split('.').pop() ??
      contentType?.split('/')[1]?.replace('jpeg', 'jpg') ??
      'bin';
    const prefix = CATEGORY_PREFIX[category];
    return `${prefix}/${ownerId}/${randomUUID()}.${ext}`;
  }

  devUploadUrl(key: string): string {
    return buildDevUploadUrl(key);
  }

  buildPublicUrl(key: string): string {
    if (!this.isConfigured()) {
      return this.devUploadUrl(key);
    }
    return buildR2PublicUrl(key);
  }

  async createSignedUploadUrl(input: {
    category: R2AssetCategory;
    ownerId: string;
    contentType: string;
    fileName?: string;
    expiresInSeconds?: number;
  }): Promise<AvatarUploadUrlResponse> {
    const key = this.buildKey(input.category, input.ownerId, input.fileName, input.contentType);
    const expiresInSeconds = input.expiresInSeconds ?? 900;

    if (!this.isConfigured()) {
      return {
        uploadUrl: this.devUploadUrl(key),
        publicUrl: this.buildPublicUrl(key),
        key,
        expiresInSeconds,
      };
    }

    const publicUrl = buildR2PublicUrl(key);

    // Browser uploads go through the API proxy to avoid R2 bucket CORS configuration.
    return {
      uploadUrl: this.devUploadUrl(key),
      publicUrl,
      key,
      expiresInSeconds,
    };
  }

  async createAvatarUploadUrl(
    userId: string,
    contentType: string,
    fileName?: string,
  ): Promise<AvatarUploadUrlResponse> {
    return this.createSignedUploadUrl({
      category: 'user-avatars',
      ownerId: userId,
      contentType,
      fileName,
    });
  }

  async createStoreBannerUploadUrl(
    userId: string,
    contentType: string,
    fileName?: string,
  ): Promise<AvatarUploadUrlResponse> {
    return this.createSignedUploadUrl({
      category: 'store-banners',
      ownerId: userId,
      contentType,
      fileName,
    });
  }

  async createStoreLogoUploadUrl(
    userId: string,
    contentType: string,
    fileName?: string,
  ): Promise<AvatarUploadUrlResponse> {
    return this.createSignedUploadUrl({
      category: 'store-logos',
      ownerId: userId,
      contentType,
      fileName,
    });
  }

  async createVerificationDocumentUploadUrl(
    userId: string,
    contentType: string,
    fileName?: string,
  ): Promise<AvatarUploadUrlResponse> {
    return this.createSignedUploadUrl({
      category: 'verification-documents',
      ownerId: userId,
      contentType,
      fileName,
    });
  }

  async createDisputeEvidenceUploadUrl(
    userId: string,
    contentType: string,
    fileName?: string,
  ): Promise<AvatarUploadUrlResponse> {
    return this.createSignedUploadUrl({
      category: 'dispute-evidence',
      ownerId: userId,
      contentType,
      fileName,
    });
  }

  verifyDisputeEvidenceKey(key: string, userId: string): boolean {
    return this.verifyKeyCategory(key, 'dispute-evidence', userId);
  }

  verifyKeyBelongsToUser(key: string, userId: string): boolean {
    return (
      key.startsWith(`user-avatars/${userId}/`) ||
      key.startsWith(`avatars/${userId}/`) ||
      key.startsWith(`store-banners/${userId}/`) ||
      key.startsWith(`store-logos/${userId}/`)
    );
  }

  verifyKeyCategory(key: string, category: R2AssetCategory, ownerId: string): boolean {
    return key.startsWith(`${CATEGORY_PREFIX[category]}/${ownerId}/`);
  }

  hashUploadKey(key: string): string {
    return createHash('sha256').update(key).digest('hex');
  }

  async createSignedDownloadUrl(keyOrUrl: string, expiresInSeconds = 300): Promise<string> {
    const key =
      extractStorageKeyFromUrl(keyOrUrl) ??
      (keyOrUrl.includes('://') ? null : keyOrUrl.replace(/^\//, '').trim());
    if (!key) {
      throw new Error('Unable to resolve storage key for signed download');
    }

    if (!this.isConfigured()) {
      return this.buildPublicUrl(key);
    }
    const command = new GetObjectCommand({ Bucket: this.bucket, Key: key });
    return getSignedUrl(this.getClient(), command, { expiresIn: expiresInSeconds });
  }

  async getObjectBuffer(key: string): Promise<Buffer> {
    if (!this.isConfigured()) {
      throw new Error('R2 storage is not configured');
    }
    const response = await this.getClient().send(
      new GetObjectCommand({ Bucket: this.bucket, Key: key }),
    );
    const body = response.Body;
    if (!body) {
      throw new Error(`Object not found: ${key}`);
    }
    const chunks: Uint8Array[] = [];
    for await (const chunk of body as AsyncIterable<Uint8Array>) {
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  }

  async putObject(key: string, body: Buffer, contentType: string): Promise<void> {
    if (!this.isConfigured()) {
      throw new Error('R2 storage is not configured');
    }
    await this.getClient().send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
        CacheControl: 'public, max-age=31536000, immutable',
      }),
    );
  }

  /**
   * Summarize object count + bytes under a storage prefix (ops usage only).
   * Caps pages so dashboard stats stay cheap.
   */
  async summarizePrefixUsage(
    prefix: string,
    options: { maxPages?: number } = {},
  ): Promise<{ bytes: number; objects: number }> {
    const normalized = prefix.replace(/^\//, '').replace(/\/?$/, '/');
    const maxPages = options.maxPages ?? 5;

    if (!this.isConfigured()) {
      return this.summarizeLocalPrefix(normalized);
    }

    let bytes = 0;
    let objects = 0;
    let continuationToken: string | undefined;
    for (let page = 0; page < maxPages; page += 1) {
      const response = await this.getClient().send(
        new ListObjectsV2Command({
          Bucket: this.bucket,
          Prefix: normalized,
          ContinuationToken: continuationToken,
          MaxKeys: 1000,
        }),
      );
      for (const item of response.Contents ?? []) {
        objects += 1;
        bytes += item.Size ?? 0;
      }
      if (!response.IsTruncated) break;
      continuationToken = response.NextContinuationToken;
      if (!continuationToken) break;
    }

    return { bytes, objects };
  }

  private async summarizeLocalPrefix(
    prefix: string,
  ): Promise<{ bytes: number; objects: number }> {
    const root = path.resolve(this.localUploadRoot, prefix);
    const uploadRoot = path.resolve(this.localUploadRoot);
    if (!root.startsWith(uploadRoot)) {
      return { bytes: 0, objects: 0 };
    }

    let bytes = 0;
    let objects = 0;

    const walk = async (dir: string) => {
      let entries;
      try {
        entries = await readdir(dir, { withFileTypes: true });
      } catch {
        return;
      }
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          await walk(fullPath);
          continue;
        }
        if (!entry.isFile()) continue;
        try {
          const info = await stat(fullPath);
          bytes += info.size;
          objects += 1;
        } catch {
          // skip missing/racy files
        }
      }
    };

    await walk(root);
    return { bytes, objects };
  }

  /**
   * Delete a stored object by bare key or stored URL/path.
   * When R2 is not configured, removes the matching local `.data/uploads` file.
   */
  async deleteObject(keyOrUrl: string | null | undefined): Promise<void> {
    if (!keyOrUrl?.trim()) return;

    const key =
      extractStorageKeyFromUrl(keyOrUrl) ??
      (keyOrUrl.includes('://') ? null : keyOrUrl.replace(/^\//, '').trim());
    if (!key || key.includes('..')) return;

    try {
      if (!this.isConfigured()) {
        const resolved = path.resolve(this.localUploadRoot, key);
        if (!resolved.startsWith(path.resolve(this.localUploadRoot))) {
          return;
        }
        await unlink(resolved);
        return;
      }

      await this.getClient().send(
        new DeleteObjectCommand({
          Bucket: this.bucket,
          Key: key,
        }),
      );
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      // Missing objects are fine (idempotent purge).
      if (/enoent|not\s*found|nosuchkey|404/i.test(detail)) {
        return;
      }
      this.logger.warn('R2StorageService', `Failed to delete object ${key}: ${detail}`);
    }
  }
}
