import type { PlatformUsageSnapshot } from '@community-marketplace/types';

export function emptyPlatformUsageSnapshot(): PlatformUsageSnapshot {
  return {
    emailNotifications7d: 0,
    emailNotifications30d: 0,
    outreachSent7d: 0,
    outreachSent30d: 0,
    storageConfigured: false,
    storageTotalBytes: 0,
    storageTotalObjects: 0,
    storageByPrefix: [],
  };
}
