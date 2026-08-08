import { DocumentCategory, DocumentRow, RelationshipRow } from '@/types/database';

export interface InferredRelationship {
  sourceDocumentId: string;
  targetDocumentId: string;
  relationshipType: string;
  confidence: number;
  explanation: string;
  supportingEntities?: string[];
  supportingChunks?: string[];
}

export interface GraphNode {
  id: string;
  title: string;
  fileType: string;
  category: DocumentCategory | 'Uncategorized';
  eventDate: string | null;
  status: string;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  type: string;
  confidence: number;
  explanation: string;
  supportingEntities: string[];
}

export interface GraphMetrics {
  nodeCount: number;
  edgeCount: number;
  averageDegree: number;
  relationshipDistribution: Record<string, number>;
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
  metrics: GraphMetrics;
}
