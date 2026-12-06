import { APP_NAME } from '@community-marketplace/config';
import sharp from 'sharp';

import { fetchStoreBySlug } from '@/lib/server-storefront';

export const runtime = 'nodejs';

const OG_WIDTH = 1200;
const OG_HEIGHT = 630;
const MAX_BYTES = 300 * 1024;
const BAR_HEIGHT = 120;
const LOGO_SIZE = 88;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function compressJpeg(input: Buffer): Promise<Buffer> {
  let quality = 85;
  let buffer = await sharp(input).jpeg({ quality, mozjpeg: true }).toBuffer();

  while (buffer.length > MAX_BYTES && quality > 45) {
    quality -= 10;
    buffer = await sharp(input).jpeg({ quality, mozjpeg: true }).toBuffer();
  }

  return buffer;
}

async function fetchImageBuffer(url: string): Promise<Buffer | null> {
  try {
    const response = await fetch(url, {
      cache: 'no-store',
      signal: AbortSignal.timeout(12_000),
    });
    if (!response.ok) return null;
    return Buffer.from(await response.arrayBuffer());
  } catch {
    return null;
  }
}

async function buildPlaceholder(storeName: string): Promise<Buffer> {
  const name = escapeXml(storeName.slice(0, 48));
  const brand = escapeXml(APP_NAME);
  const svg = `
    <svg width="${OG_WIDTH}" height="${OG_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#0f766e"/>
          <stop offset="100%" style="stop-color:#0d9488"/>
        </linearGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#bg)"/>
      <text x="60" y="120" fill="#ccfbf1" font-family="Arial, sans-serif" font-size="28" font-weight="600">${brand}</text>
      <text x="60" y="320" fill="#ffffff" font-family="Arial, sans-serif" font-size="52" font-weight="700">${name}</text>
      <text x="60" y="390" fill="#99f6e4" font-family="Arial, sans-serif" font-size="28" font-weight="600">Shop on ${brand}</text>
    </svg>`;

  return compressJpeg(await sharp(Buffer.from(svg)).png().toBuffer());
}

function nameBarSvg(storeName: string, withLogoSlot: boolean): Buffer {
  const name = escapeXml(storeName.slice(0, 48));
  const brand = escapeXml(APP_NAME);
  const textX = withLogoSlot ? 32 + LOGO_SIZE + 28 : 40;
  const svg = `
    <svg width="${OG_WIDTH}" height="${BAR_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="${BAR_HEIGHT}" fill="rgba(15,23,42,0.78)"/>
      <text x="${textX}" y="52" fill="#ffffff" font-family="Arial, sans-serif" font-size="36" font-weight="700">${name}</text>
      <text x="${textX}" y="92" fill="#99f6e4" font-family="Arial, sans-serif" font-size="24" font-weight="600">${brand}</text>
    </svg>`;
  return Buffer.from(svg);
}

async function prepareLogo(logoBuffer: Buffer): Promise<Buffer> {
  const resized = await sharp(logoBuffer)
    .resize(LOGO_SIZE, LOGO_SIZE, { fit: 'cover', position: 'centre' })
    .png()
    .toBuffer();

  const roundedMask = Buffer.from(
    `<svg width="${LOGO_SIZE}" height="${LOGO_SIZE}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${LOGO_SIZE}" height="${LOGO_SIZE}" rx="16" ry="16" fill="#fff"/>
    </svg>`,
  );

  return sharp(resized)
    .composite([{ input: roundedMask, blend: 'dest-in' }])
    .png()
    .toBuffer();
}

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const { slug } = await context.params;
  const store = await fetchStoreBySlug(slug);

  if (!store || store.available === false) {
    return new Response('Not found', { status: 404 });
  }

  const bannerBuffer = store.bannerUrl ? await fetchImageBuffer(store.bannerUrl) : null;
  const logoBuffer = store.logoUrl ? await fetchImageBuffer(store.logoUrl) : null;

  let output: Buffer;

  if (bannerBuffer) {
    const background = await sharp(bannerBuffer)
      .resize(OG_WIDTH, OG_HEIGHT, { fit: 'cover', position: 'centre' })
      .jpeg({ quality: 90, mozjpeg: true })
      .toBuffer();

    const composites: sharp.OverlayOptions[] = [
      {
        input: nameBarSvg(store.name, Boolean(logoBuffer)),
        top: OG_HEIGHT - BAR_HEIGHT,
        left: 0,
      },
    ];

    if (logoBuffer) {
      const logo = await prepareLogo(logoBuffer);
      composites.push({
        input: logo,
        top: OG_HEIGHT - BAR_HEIGHT + Math.round((BAR_HEIGHT - LOGO_SIZE) / 2),
        left: 24,
      });
    }

    output = await compressJpeg(await sharp(background).composite(composites).toBuffer());
  } else if (logoBuffer) {
    const background = await sharp({
      create: {
        width: OG_WIDTH,
        height: OG_HEIGHT,
        channels: 3,
        background: { r: 15, g: 118, b: 110 },
      },
    })
      .jpeg()
      .toBuffer();

    const largeLogo = await sharp(logoBuffer)
      .resize(220, 220, { fit: 'cover', position: 'centre' })
      .png()
      .toBuffer();

    const rounded = await sharp(largeLogo)
      .composite([
        {
          input: Buffer.from(
            `<svg width="220" height="220" xmlns="http://www.w3.org/2000/svg">
              <rect width="220" height="220" rx="28" ry="28" fill="#fff"/>
            </svg>`,
          ),
          blend: 'dest-in',
        },
      ])
      .png()
      .toBuffer();

    output = await compressJpeg(
      await sharp(background)
        .composite([
          { input: rounded, top: 140, left: Math.round((OG_WIDTH - 220) / 2) },
          {
            input: nameBarSvg(store.name, false),
            top: OG_HEIGHT - BAR_HEIGHT,
            left: 0,
          },
        ])
        .toBuffer(),
    );
  } else {
    output = await buildPlaceholder(store.name);
  }

  return new Response(new Uint8Array(output), {
    headers: {
      'Content-Type': 'image/jpeg',
      'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=600',
      'X-Store-Slug': store.slug,
    },
  });
}
