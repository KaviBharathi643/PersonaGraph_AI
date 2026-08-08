import { DocumentCategory } from '@/types/database';
import { DateConfidenceType } from '@/lib/constants/timeline';

export interface TimelineSnapshotMetadata {
  timelineSnapshotId: string;
  timelineVersion: string;
  timelineSchemaVersion: string;
  generatedAt: string;
}

export interface ConnectedRelationshipSummary {
  relationshipId: string;
  connectedDocumentId: string;
  connectedTitle: string;
  type: string;
  direction: 'incoming' | 'outgoing';
  explanation: string;
}

export interface TimelineEvent {
  eventId: string;
  documentId: string;
  title: string;
  summary: string;
  category: DocumentCategory | 'Uncategorized';
  eventDate: string;
  dateSource: DateConfidenceType;
  estimatedDate: boolean;
  importanceScore: number;
  incomingRelationships: ConnectedRelationshipSummary[];
  outgoingRelationships: ConnectedRelationshipSummary[];
  displayOrder: number;
  isCareerPath: boolean;

  // Enhancement 2: Event Provenance
  generatedFromDocuments: string[];
  generatedFromRelationships: string[];
}

export interface GroupedTimelineYear {
  year: number;
  events: TimelineEvent[];
}

export interface TimelineMetrics {
  eventCount: number;
  yearCount: number;
  connectedEvents: number;
  estimatedDates: number;
  careerPathLength: number;
}

export interface TimelinePayload {
  snapshot: TimelineSnapshotMetadata;
  years: GroupedTimelineYear[];
  metrics: TimelineMetrics;
}

export interface TimelineFilterOptions {
  category?: string;
  searchQuery?: string;
  careerPathMode?: boolean;
}
