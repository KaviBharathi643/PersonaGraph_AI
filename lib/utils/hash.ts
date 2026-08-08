import { createHash } from 'crypto';

/**
 * Reusable SHA-256 Hashing Utilities.
 * Used for file deduplication and verification.
 */
export function hashStringSHA256(data: string): string {
  return createHash('sha256').update(data, 'utf8').digest('hex');
}

export function hashBufferSHA256(buffer: Buffer | Uint8Array | ArrayBuffer): string {
  const inputBuffer = buffer instanceof Buffer
    ? buffer
    : buffer instanceof Uint8Array
    ? Buffer.from(buffer.buffer, buffer.byteOffset, buffer.byteLength)
    : Buffer.from(buffer);
  return createHash('sha256').update(inputBuffer).digest('hex');
}
