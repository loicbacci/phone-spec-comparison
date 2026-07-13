import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const IMAGES_DIR = path.join(process.cwd(), "data", "images");

export function ensureImagesDir() {
  if (!fs.existsSync(IMAGES_DIR)) fs.mkdirSync(IMAGES_DIR, { recursive: true });
}

export async function saveImageFromBuffer(phoneId: string, buffer: Buffer): Promise<string> {
  ensureImagesDir();
  const filename = `${phoneId}.webp`;
  const outPath = path.join(IMAGES_DIR, filename);
  await sharp(buffer).webp({ quality: 80 }).toFile(outPath);
  return `images/${filename}`;
}

export async function saveImageFromUrl(phoneId: string, url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch image: ${res.status}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  return saveImageFromBuffer(phoneId, buffer);
}

export function getImageAbsolutePath(relativePath: string): string {
  return path.join(process.cwd(), "data", relativePath);
}
