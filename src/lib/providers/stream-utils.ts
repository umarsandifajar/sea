export const DEFAULT_CHUNK_SIZE = 8 * 1024 * 1024; // 8 MB chunks (safe for GDrive, OneDrive, Dropbox)

/**
 * Reads a Web ReadableStream in fixed-size chunks (with smaller final chunk)
 * so multi-GB cross-cloud transfers never buffer entire files in memory.
 */
export async function consumeStreamInChunks(
  stream: ReadableStream<Uint8Array>,
  chunkSize: number,
  onChunk: (chunk: Uint8Array, offset: number, isFinal: boolean) => Promise<void>
): Promise<number> {
  const reader = stream.getReader();
  let buffer = new Uint8Array(0);
  let totalOffset = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (value && value.byteLength > 0) {
      const merged = new Uint8Array(buffer.byteLength + value.byteLength);
      merged.set(buffer, 0);
      merged.set(value, buffer.byteLength);
      buffer = merged;

      while (buffer.byteLength >= chunkSize) {
        const slice = buffer.subarray(0, chunkSize);
        buffer = buffer.subarray(chunkSize);
        await onChunk(slice, totalOffset, false);
        totalOffset += slice.byteLength;
      }
    }

    if (done) {
      if (buffer.byteLength > 0 || totalOffset === 0) {
        await onChunk(buffer, totalOffset, true);
        totalOffset += buffer.byteLength;
      }
      break;
    }
  }

  return totalOffset;
}
