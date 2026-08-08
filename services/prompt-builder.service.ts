import { DocumentFileType } from '@/types/database';
import { CERTIFICATE_PROMPT_TEMPLATE } from '@/lib/ai/prompts/certificate.prompt';
import { RESUME_PROMPT_TEMPLATE } from '@/lib/ai/prompts/resume.prompt';
import { PROJECT_PROMPT_TEMPLATE } from '@/lib/ai/prompts/project.prompt';
import { INTERNSHIP_PROMPT_TEMPLATE } from '@/lib/ai/prompts/internship.prompt';
import { GENERIC_PROMPT_TEMPLATE } from '@/lib/ai/prompts/generic.prompt';

export interface PromptBuildContext {
  fileType: DocumentFileType;
  originalFilename?: string | null;
  fileExtension?: string;
  extractedContext?: string;
}

export class PromptBuilderService {
  /**
   * Assembles versioned prompt template with injected document metadata.
   */
  public buildPrompt(context: PromptBuildContext): string {
    let template = GENERIC_PROMPT_TEMPLATE;

    switch (context.fileType) {
      case 'certificate':
        template = CERTIFICATE_PROMPT_TEMPLATE;
        break;
      case 'resume':
        template = RESUME_PROMPT_TEMPLATE;
        break;
      case 'project_report':
        template = PROJECT_PROMPT_TEMPLATE;
        break;
      case 'internship_letter':
        template = INTERNSHIP_PROMPT_TEMPLATE;
        break;
      default:
        template = GENERIC_PROMPT_TEMPLATE;
        break;
    }

    const metadataHeader = `
=== DOCUMENT METADATA ===
Filename: ${context.originalFilename || 'Unknown'}
Document Type: ${context.fileType}
File Extension: ${context.fileExtension || 'Unknown'}
========================

`;

    return `${metadataHeader}${template}`;
  }
}
