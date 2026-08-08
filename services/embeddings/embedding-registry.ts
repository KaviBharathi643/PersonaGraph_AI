import { IEmbeddingProvider } from '@/lib/ai/providers/embedding-provider';
import { GeminiEmbeddingProvider } from '@/lib/ai/providers/gemini-embedding-provider';

export class EmbeddingRegistry {
  private readonly providers = new Map<string, IEmbeddingProvider>();
  private readonly defaultProvider: IEmbeddingProvider;

  constructor() {
    this.defaultProvider = new GeminiEmbeddingProvider();
    this.register(this.defaultProvider);
  }

  public register(provider: IEmbeddingProvider): void {
    this.providers.set(provider.defaultModel, provider);
  }

  public resolve(modelName?: string): IEmbeddingProvider {
    if (!modelName) return this.defaultProvider;
    return this.providers.get(modelName) || this.defaultProvider;
  }
}
