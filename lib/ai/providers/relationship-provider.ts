import { AIResponsePayload } from '@/lib/ai/types/ai-response';

export interface IRelationshipProvider {
  name: string;
  defaultModel: string;

  inferRelationships(prompt: string): Promise<AIResponsePayload>;
}
