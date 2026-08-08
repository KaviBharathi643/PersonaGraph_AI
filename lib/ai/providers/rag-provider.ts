export interface RAGSynthesisInput {
  query: string;
  contextChunks: { documentId: string; title: string; text: string }[];
}

export interface RAGSynthesisOutput {
  answer: string;
  citedDocumentIds: string[];
  durationMs: number;
}

export interface IRAGProvider {
  name: string;
  defaultModel: string;

  synthesizeAnswer(input: RAGSynthesisInput): Promise<RAGSynthesisOutput>;
}
