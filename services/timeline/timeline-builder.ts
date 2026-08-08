import { DocumentRow, RelationshipRow } from '@/types/database';
import { TimelineEvent, ConnectedRelationshipSummary } from '@/lib/ai/types/timeline';
import { CATEGORY_IMPORTANCE_WEIGHTS, COMPOSITE_SCORE_CONFIG, DATE_CONFIDENCE } from '@/lib/constants/timeline';

export class TimelineBuilder {
  /**
   * Transforms raw DocumentRow and RelationshipRow models into structured TimelineEvents.
   */
  public buildEvents(documents: DocumentRow[], relationships: RelationshipRow[]): TimelineEvent[] {
    const docMap = new Map<string, DocumentRow>();
    documents.forEach((d) => docMap.set(d.id, d));

    // Build degree mapping & connected edges per document
    const incomingMap = new Map<string, ConnectedRelationshipSummary[]>();
    const outgoingMap = new Map<string, ConnectedRelationshipSummary[]>();
    const relIdMap = new Map<string, string[]>();

    relationships.forEach((rel) => {
      const sourceDoc = docMap.get(rel.source_document_id);
      const targetDoc = docMap.get(rel.target_document_id);

      if (sourceDoc && targetDoc) {
        // Track relationship IDs for event provenance
        if (!relIdMap.has(rel.source_document_id)) relIdMap.set(rel.source_document_id, []);
        if (!relIdMap.has(rel.target_document_id)) relIdMap.set(rel.target_document_id, []);
        relIdMap.get(rel.source_document_id)!.push(rel.id);
        relIdMap.get(rel.target_document_id)!.push(rel.id);

        // Outgoing summary for source document
        const outSummary: ConnectedRelationshipSummary = {
          relationshipId: rel.id,
          connectedDocumentId: rel.target_document_id,
          connectedTitle: targetDoc.original_filename || 'Untitled Document',
          type: rel.relationship_type,
          direction: 'outgoing',
          explanation: rel.explanation || '',
        };
        if (!outgoingMap.has(rel.source_document_id)) outgoingMap.set(rel.source_document_id, []);
        outgoingMap.get(rel.source_document_id)!.push(outSummary);

        // Incoming summary for target document
        const inSummary: ConnectedRelationshipSummary = {
          relationshipId: rel.id,
          connectedDocumentId: rel.source_document_id,
          connectedTitle: sourceDoc.original_filename || 'Untitled Document',
          type: rel.relationship_type,
          direction: 'incoming',
          explanation: rel.explanation || '',
        };
        if (!incomingMap.has(rel.target_document_id)) incomingMap.set(rel.target_document_id, []);
        incomingMap.get(rel.target_document_id)!.push(inSummary);
      }
    });

    // Determine career path node set (nodes involved in internship or project trajectory)
    const careerPathDocSet = new Set<string>();
    relationships.forEach((rel) => {
      if (
        rel.relationship_type === 'project_led_to_internship' ||
        rel.relationship_type === 'internship_suggests_career_path'
      ) {
        careerPathDocSet.add(rel.source_document_id);
        careerPathDocSet.add(rel.target_document_id);
      }
    });

    // Build TimelineEvent per document
    const rawEvents: TimelineEvent[] = documents.map((doc) => {
      const inc = incomingMap.get(doc.id) || [];
      const out = outgoingMap.get(doc.id) || [];
      const totalEdges = inc.length + out.length;
      const isCareerPath = careerPathDocSet.has(doc.id);

      // Enhancement 4: Composite Importance Score Strategy
      const categoryWeight = CATEGORY_IMPORTANCE_WEIGHTS[doc.category || 'Uncategorized'] || 10;
      const connectivityScore = totalEdges * COMPOSITE_SCORE_CONFIG.CONNECTIVITY_MULTIPLIER;
      const relCountScore = totalEdges * COMPOSITE_SCORE_CONFIG.RELATIONSHIP_MULTIPLIER;
      const careerBonus = isCareerPath ? COMPOSITE_SCORE_CONFIG.CAREER_PATH_BONUS : 0;

      const rawScore = categoryWeight + connectivityScore + relCountScore + careerBonus;
      const importanceScore = Math.min(COMPOSITE_SCORE_CONFIG.MAX_SCORE, Math.round(rawScore));

      // Enhancement 2: Event Provenance Metadata
      const contributingRelIds = Array.from(new Set(relIdMap.get(doc.id) || []));
      const connectedDocIds = Array.from(
        new Set([
          ...inc.map((i) => i.connectedDocumentId),
          ...out.map((o) => o.connectedDocumentId),
        ])
      );

      const hasExactDate = Boolean(doc.event_date);
      const eventDate = doc.event_date || doc.created_at;
      const dateSource = hasExactDate ? DATE_CONFIDENCE.EXACT : DATE_CONFIDENCE.ESTIMATED;

      const textSnippet = doc.extracted_text || '';
      const summary = textSnippet.slice(0, 160).replace(/\s+/g, ' ') + (textSnippet.length > 160 ? '...' : '');

      return {
        eventId: `evt_${doc.id}`,
        documentId: doc.id,
        title: doc.original_filename || 'Untitled Event',
        summary,
        category: doc.category || 'Uncategorized',
        eventDate,
        dateSource,
        estimatedDate: !hasExactDate,
        importanceScore,
        incomingRelationships: inc,
        outgoingRelationships: out,
        displayOrder: 0,
        isCareerPath,

        // Provenance metadata
        generatedFromDocuments: [doc.id, ...connectedDocIds],
        generatedFromRelationships: contributingRelIds,
      };
    });

    // Enhancement 3: Stable Deterministic Timeline Ordering
    // Sorting order: event_date (desc) -> importance_score (desc) -> created_at (desc) -> document_id (lexicographical)
    rawEvents.sort((a, b) => {
      const timeA = new Date(a.eventDate).getTime();
      const timeB = new Date(b.eventDate).getTime();
      if (timeA !== timeB) return timeB - timeA;

      if (a.importanceScore !== b.importanceScore) return b.importanceScore - a.importanceScore;

      const docA = docMap.get(a.documentId);
      const docB = docMap.get(b.documentId);
      const createdA = docA ? new Date(docA.created_at).getTime() : 0;
      const createdB = docB ? new Date(docB.created_at).getTime() : 0;
      if (createdA !== createdB) return createdB - createdA;

      return a.documentId.localeCompare(b.documentId);
    });

    // Assign display order after deterministic sort
    rawEvents.forEach((evt, idx) => {
      evt.displayOrder = idx + 1;
    });

    return rawEvents;
  }
}
