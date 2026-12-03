/**
 * Windows .ico container (uncompressed 32-bit frames).
 * Frames are square, top-down RGBA.
 * @param {{ size: number, rgba: Buffer }[]} frames
 */
export function encodeIco(frames) {
  if (!frames.length) {
    throw new Error('encodeIco requires at least one frame');
  }

  const ordered = [...frames].sort((a, b) => a.size - b.size);
  const dibs = ordered.map((frame) => {
    const expected = frame.size * frame.size * 4;
    if (frame.rgba.length !== expected) {
      throw new Error(`Frame ${frame.size} has ${frame.rgba.length} bytes, expected ${expected}`);
    }
    return rgbaToDib(frame.size, frame.rgba);
  });

  const count = ordered.length;
  const headerSize = 6 + count * 16;
  let offset = headerSize;
  const offsets = dibs.map((dib) => {
    const current = offset;
    offset += dib.length;
    return current;
  });

  const out = Buffer.alloc(offset);
  out.writeUInt16LE(0, 0);
  out.writeUInt16LE(1, 2);
  out.writeUInt16LE(count, 4);

  ordered.forEach((frame, i) => {
    const base = 6 + i * 16;
    const dim = frame.size >= 256 ? 0 : frame.size;
    out.writeUInt8(dim, base);
    out.writeUInt8(dim, base + 1);
    out.writeUInt8(0, base + 2);
    out.writeUInt8(0, base + 3);
    out.writeUInt16LE(1, base + 4);
    out.writeUInt16LE(32, base + 6);
    out.writeUInt32LE(dibs[i].length, base + 8);
    out.writeUInt32LE(offsets[i], base + 12);
  });

  dibs.forEach((dib, i) => dib.copy(out, offsets[i]));
  return out;
}

function rgbaToDib(size, rgba) {
  const xorSize = size * size * 4;
  const maskRowBytes = Math.ceil(size / 32) * 4;
  const maskSize = maskRowBytes * size;
  const header = Buffer.alloc(40);
  header.writeUInt32LE(40, 0);
  header.writeInt32LE(size, 4);
  header.writeInt32LE(size * 2, 8);
  header.writeUInt16LE(1, 12);
  header.writeUInt16LE(32, 14);
  header.writeUInt32LE(0, 16);
  header.writeUInt32LE(xorSize + maskSize, 20);

  const pixels = Buffer.alloc(xorSize);
  const mask = Buffer.alloc(maskSize);

  for (let y = 0; y < size; y++) {
    const srcY = size - 1 - y;
    for (let x = 0; x < size; x++) {
      const si = (srcY * size + x) * 4;
      const di = (y * size + x) * 4;
      pixels[di] = rgba[si + 2];
      pixels[di + 1] = rgba[si + 1];
      pixels[di + 2] = rgba[si];
      pixels[di + 3] = rgba[si + 3];
      if (rgba[si + 3] < 128) {
        mask[y * maskRowBytes + (x >> 3)] |= 1 << (7 - (x & 7));
      }
    }
  }

  return Buffer.concat([header, pixels, mask]);
}
