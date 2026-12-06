'use client';

import { useRef, useState } from 'react';

import {
  MAX_UPLOAD_FILE_BYTES,
  MAX_UPLOAD_FILE_LABEL,
} from '@community-marketplace/config/constants';
import { Button, BrandMediaImage } from '@community-marketplace/ui';
import { normalizeUploadContentType } from '@community-marketplace/validation';

import { sellerService } from '@/services/marketplace.service';
import { userService } from '@/services/user.service';

interface StoreLogoUploadProps {
  logoUrl?: string | null;
  storeName?: string | null;
  storeId?: string;
  onUpdated: (logoUrl: string) => void;
}

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function StoreLogoUpload({ logoUrl, storeName, storeId, onUpdated }: StoreLogoUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const contentType = normalizeUploadContentType(file.type, file.name);
    if (!ACCEPTED_TYPES.includes(contentType)) {
      setError('Use a JPEG, PNG, or WebP image.');
      return;
    }

    if (file.size > MAX_UPLOAD_FILE_BYTES) {
      setError(`Logo must be ${MAX_UPLOAD_FILE_LABEL} or smaller.`);
      return;
    }

    if (!storeId) {
      setError('Create your storefront before uploading a logo.');
      return;
    }

    setUploading(true);
    setError(null);
    try {
      const uploadedUrl = await userService.uploadStoreLogo(file);
      const updated = await sellerService.updateStore(storeId, { logoUrl: uploadedUrl });
      const savedUrl = updated.logoUrl?.trim();
      if (!savedUrl) {
        throw new Error('Logo uploaded but was not saved on the storefront. Please try again.');
      }
      onUpdated(savedUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload logo');
    } finally {
      setUploading(false);
    }
  }

  const storeLabel = storeName?.trim() || 'Store logo';

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-[hsl(var(--dashboard-main-fg))]">Store logo</p>
      <div className="flex items-center gap-4">
        <div className="h-16 w-16 overflow-hidden rounded-lg border border-[hsl(var(--dashboard-sidebar-border))]">
          <BrandMediaImage src={logoUrl} alt={storeLabel} rounded="lg" className="h-16 w-16" />
        </div>
        <div className="space-y-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
            className="hidden"
            onChange={(e) => void handleFileChange(e)}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
          >
            {uploading ? 'Uploading…' : logoUrl ? 'Change logo' : 'Upload logo'}
          </Button>
          <p className="text-xs text-[hsl(var(--dashboard-sidebar-muted))]">
            Saves as soon as you upload — no need to hit Save below. Shop mark only; does not change
            your personal profile photo. Square image recommended. JPEG, PNG, or WebP up to{' '}
            {MAX_UPLOAD_FILE_LABEL}.
          </p>
        </div>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
