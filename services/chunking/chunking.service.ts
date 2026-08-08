import { DocumentRow, DocumentEntityRow } from '@/types/database';
import { DocumentChunk } from '@/lib/ai/types/embedding';
import { CHUNKING_LIMITS } from '@/lib/constants/embeddings';
import { hashStringSHA256 } from '@/lib/utils/hash';
import { ChunkingError } from '@/lib/errors/errors';

export interface ChunkingOptions {
  targetTokens?: number;
  overlapTokens?: number;
}

export class ChunkingService {
  /**
   * Generates 300-500 token contextual semantic chunks with SHA-256 hashes and section tags.
   */
  public generateChunks(
    document: DocumentRow,
    entities: DocumentEntityRow[] = [],
    options: ChunkingOptions = {}
  ): DocumentChunk[] {
    const rawText = document.extracted_text || '';
    if (!rawText || rawText.trim().length === 0) {
      throw new ChunkingError(`Cannot chunk document "${document.id}": Extracted text is empty.`);
    }

    const title = document.original_filename || 'Untitled Document';
    const category = document.category || 'Uncategorized';
    const entityNames = entities.map((e) => e.normalized_name).join(', ');

    // Context Header Prefix for rich semantic vector space capture
    const contextHeader = `[CONTEXT: Title="${title}" | Category="${category}" | Entities="${entityNames || 'None'}"]\n\n`;

    const targetChars = (options.targetTokens || CHUNKING_LIMITS.TARGET_CHUNK_TOKENS) * 4; // ~4 chars/token
    const overlapChars = (options.overlapTokens || CHUNKING_LIMITS.CHUNK_OVERLAP_TOKENS) * 4;

    const chunks: DocumentChunk[] = [];
    let startOffset = 0;
    let chunkIndex = 0;

    const cleanContent = rawText.trim();

    while (startOffset < cleanContent.length) {
      let endOffset = Math.min(startOffset + targetChars, cleanContent.length);

      // Avoid splitting sentences in the middle
      if (endOffset < cleanContent.length) {
        const lastPeriod = cleanContent.lastIndexOf('.', endOffset);
        const lastNewline = cleanContent.lastIndexOf('\n', endOffset);
        const bestBreak = Math.max(lastPeriod, lastNewline);

        if (bestBreak > startOffset + targetChars * 0.6) {
          endOffset = bestBreak + 1;
        }
      }

      const bodyText = cleanContent.slice(startOffset, endOffset).trim();
      const fullChunkText = `${contextHeader}${bodyText}`;

      // Inferred section tag
      const sourceSection = this.inferSectionTag(bodyText, document.file_type);

      // Generate SHA-256 chunk hash for duplicate detection & incremental re-embedding
      const chunkHash = hashStringSHA256(fullChunkText);

      // Short chunk summary
      const chunkSummary = bodyText.slice(0, 120).replace(/\s+/g, ' ') + '...';

      chunks.push({
        chunkIndex,
        chunkHash,
        chunkText: fullChunkText,
        chunkSummary,
        sourceSection,
        startOffset,
        endOffset,
        tokenCount: Math.ceil(fullChunkText.length / 4),
      });

      chunkIndex++;
      if (endOffset >= cleanContent.length) break;
      startOffset = Math.max(endOffset - overlapChars, startOffset + 1);
    }

    return chunks;
  }

  private inferSectionTag(text: string, fileType: string): string {
    const lower = text.toLowerCase();
    if (lower.includes('education') || lower.includes('degree') || lower.includes('university')) return 'Education';
    if (lower.includes('experience') || lower.includes('company') || lower.includes('role')) return 'Experience';
    if (lower.includes('project') || lower.includes('repository') || lower.includes('architecture')) return 'Projects';
    if (lower.includes('skill') || lower.includes('technology') || lower.includes('framework')) return 'Skills';
    if (lower.includes('certificate') || lower.includes('credential') || lower.includes('issuer')) return 'Certifications';
    return fileType.charAt(0).toUpperCase() + fileType.slice(1);
  }
}
