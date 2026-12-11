import type { PoolClient } from "pg";
import { query, withTransaction } from "@/lib/db/pool";

export const MAX_IMAGE_BYTES = 5_000_000;

export type StoredImageType = "image/jpeg" | "image/png" | "image/webp";

export function detectImageType(bytes: Uint8Array): StoredImageType | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

export function mediaUrl(id: string): string {
  return `/api/media/${id}`;
}

interface MediaRow {
  id: string;
  content_type: StoredImageType;
  byte_size: number;
  data: Buffer;
}

export async function getMediaAsset(id: string): Promise<MediaRow | null> {
  const res = await query<MediaRow>(
    `SELECT id, content_type, byte_size, data FROM media_assets WHERE id = $1::uuid`,
    [id]
  );
  return res.rows[0] ?? null;
}

async function insertMedia(
  client: PoolClient,
  bytes: Buffer,
  contentType: StoredImageType
): Promise<string> {
  const res = await query<{ id: string }>(
    `
    INSERT INTO media_assets (content_type, byte_size, data)
    VALUES ($1, $2, $3)
    RETURNING id
    `,
    [contentType, bytes.length, bytes],
    client
  );
  return res.rows[0].id;
}

/** Sets the product photo and every variant photo so the shop card updates. */
export async function assignProductImage(
  productId: string,
  bytes: Buffer,
  contentType: StoredImageType
): Promise<{ url: string } | null> {
  return withTransaction(async (client) => {
    const existing = await query(
      `SELECT id FROM products WHERE id = $1::uuid`,
      [productId],
      client
    );
    if (existing.rows.length === 0) return null;

    const id = await insertMedia(client, bytes, contentType);
    const url = mediaUrl(id);
    await query(
      `UPDATE products SET room_image_url = $2, updated_at = NOW() WHERE id = $1::uuid`,
      [productId, url],
      client
    );
    await query(
      `UPDATE product_variants SET image_url = $2, updated_at = NOW() WHERE product_id = $1::uuid`,
      [productId, url],
      client
    );
    return { url };
  });
}

/** Replaces one variant's shop photo. */
export async function assignVariantImage(
  variantId: string,
  bytes: Buffer,
  contentType: StoredImageType
): Promise<{ url: string } | null> {
  return withTransaction(async (client) => {
    const existing = await query(
      `SELECT id FROM product_variants WHERE id = $1::uuid`,
      [variantId],
      client
    );
    if (existing.rows.length === 0) return null;

    const id = await insertMedia(client, bytes, contentType);
    const url = mediaUrl(id);
    await query(
      `UPDATE product_variants SET image_url = $2, updated_at = NOW() WHERE id = $1::uuid`,
      [variantId, url],
      client
    );
    return { url };
  });
}
