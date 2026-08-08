import { SupabaseClient } from '@supabase/supabase-js';
import { Database } from '@/types/database';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createClient as createBrowserClient } from '@/lib/supabase/client';
import { ProfileRepository } from '@/repositories/profile.repository';
import { StorageRepository } from '@/repositories/storage.repository';
import { DocumentRepository } from '@/repositories/document.repository';
import { EntityRepository } from '@/repositories/entity.repository';
import { CategoryHistoryRepository } from '@/repositories/category-history.repository';
import { EmbeddingRepository } from '@/repositories/embedding.repository';
import { RelationshipRepository } from '@/repositories/relationship.repository';
import { TimelineRepository } from '@/repositories/timeline.repository';
import { RetrievalRepository } from '@/repositories/retrieval.repository';
import { ChatRepository } from '@/repositories/chat.repository';
import { AuthService } from '@/services/auth.service';
import { CompressionService } from '@/services/compression.service';
import { DocumentService } from '@/services/document.service';
import { GeminiProvider } from '@/lib/ai/providers/gemini-provider';
import { GeminiEmbeddingProvider } from '@/lib/ai/providers/gemini-embedding-provider';
import { GeminiRelationshipProvider } from '@/lib/ai/providers/gemini-relationship-provider';
import { GeminiRAGProvider } from '@/lib/ai/providers/gemini-rag-provider';
import { GeminiConversationProvider } from '@/lib/ai/providers/gemini-conversation-provider';
import { PromptBuilderService } from '@/services/prompt-builder.service';
import { ParserRegistry } from '@/services/parsers/parser-registry';
import { ParseService } from '@/services/parse.service';
import { CategoryRegistry } from '@/services/categorization/category-registry';
import { CategorizationService } from '@/services/categorization.service';
import { ChunkingService } from '@/services/chunking/chunking.service';
import { EmbeddingRegistry } from '@/services/embeddings/embedding-registry';
import { EmbeddingService } from '@/services/embedding.service';
import { RelationshipRegistry } from '@/services/relationships/relationship-registry';
import { RelationshipService } from '@/services/relationship.service';
import { TimelineBuilder } from '@/services/timeline/timeline-builder';
import { TimelineService } from '@/services/timeline.service';
import { ExportService } from '@/services/export.service';
import { QueryClassifier } from '@/services/retrieval/query-classifier';
import { RetrievalPlanner } from '@/services/retrieval-planner';
import { ResultReranker } from '@/services/result-reranker';
import { RetrievalCache } from '@/services/retrieval-cache';
import { RetrievalService } from '@/services/retrieval.service';
import { ConversationPlanner } from '@/services/conversation-planner';
import { ContextBuilder } from '@/services/context-builder';
import { ConversationManager } from '@/services/conversation-manager';
import { ConversationService } from '@/services/conversation.service';
import { PlatformHealthService } from '@/services/platform-health.service';
import { PlatformAnalyticsService } from '@/services/platform-analytics';
import { PerformanceMonitor } from '@/services/performance-monitor';
import { ProductionValidator } from '@/services/production-validator';
import { DashboardService } from '@/services/dashboard.service';
import { PipelineOrchestrator } from '@/lib/pipeline/orchestrator';

/**
 * Lightweight Service Registry / Dependency Container.
 * Wiring repositories and services cleanly.
 */
export class ServiceContainer {
  private profileRepository?: ProfileRepository;
  private storageRepository?: StorageRepository;
  private documentRepository?: DocumentRepository;
  private entityRepository?: EntityRepository;
  private categoryHistoryRepository?: CategoryHistoryRepository;
  private embeddingRepository?: EmbeddingRepository;
  private relationshipRepository?: RelationshipRepository;
  private timelineRepository?: TimelineRepository;
  private retrievalRepository?: RetrievalRepository;
  private chatRepository?: ChatRepository;
  private authService?: AuthService;
  private compressionService?: CompressionService;
  private documentService?: DocumentService;
  private geminiProvider?: GeminiProvider;
  private geminiEmbeddingProvider?: GeminiEmbeddingProvider;
  private geminiRelationshipProvider?: GeminiRelationshipProvider;
  private geminiRAGProvider?: GeminiRAGProvider;
  private geminiConversationProvider?: GeminiConversationProvider;
  private promptBuilderService?: PromptBuilderService;
  private parserRegistry?: ParserRegistry;
  private parseService?: ParseService;
  private categoryRegistry?: CategoryRegistry;
  private categorizationService?: CategorizationService;
  private chunkingService?: ChunkingService;
  private embeddingRegistry?: EmbeddingRegistry;
  private embeddingService?: EmbeddingService;
  private relationshipRegistry?: RelationshipRegistry;
  private relationshipService?: RelationshipService;
  private timelineBuilder?: TimelineBuilder;
  private timelineService?: TimelineService;
  private exportService?: ExportService;
  private queryClassifier?: QueryClassifier;
  private retrievalPlanner?: RetrievalPlanner;
  private resultReranker?: ResultReranker;
  private retrievalCache?: RetrievalCache;
  private retrievalService?: RetrievalService;
  private conversationPlanner?: ConversationPlanner;
  private contextBuilder?: ContextBuilder;
  private conversationManager?: ConversationManager;
  private conversationService?: ConversationService;
  private platformHealthService?: PlatformHealthService;
  private platformAnalyticsService?: PlatformAnalyticsService;
  private performanceMonitor?: PerformanceMonitor;
  private productionValidator?: ProductionValidator;
  private dashboardService?: DashboardService;
  private pipelineOrchestrator?: PipelineOrchestrator;

  constructor(private readonly client: SupabaseClient<Database>) {}

  public getProfileRepository(): ProfileRepository {
    if (!this.profileRepository) {
      this.profileRepository = new ProfileRepository(this.client);
    }
    return this.profileRepository;
  }

  public getStorageRepository(): StorageRepository {
    if (!this.storageRepository) {
      this.storageRepository = new StorageRepository(this.client);
    }
    return this.storageRepository;
  }

  public getDocumentRepository(): DocumentRepository {
    if (!this.documentRepository) {
      this.documentRepository = new DocumentRepository(this.client);
    }
    return this.documentRepository;
  }

  public getEntityRepository(): EntityRepository {
    if (!this.entityRepository) {
      this.entityRepository = new EntityRepository(this.client);
    }
    return this.entityRepository;
  }

  public getCategoryHistoryRepository(): CategoryHistoryRepository {
    if (!this.categoryHistoryRepository) {
      this.categoryHistoryRepository = new CategoryHistoryRepository(this.client);
    }
    return this.categoryHistoryRepository;
  }

  public getEmbeddingRepository(): EmbeddingRepository {
    if (!this.embeddingRepository) {
      this.embeddingRepository = new EmbeddingRepository(this.client);
    }
    return this.embeddingRepository;
  }

  public getRelationshipRepository(): RelationshipRepository {
    if (!this.relationshipRepository) {
      this.relationshipRepository = new RelationshipRepository(this.client);
    }
    return this.relationshipRepository;
  }

  public getTimelineRepository(): TimelineRepository {
    if (!this.timelineRepository) {
      this.timelineRepository = new TimelineRepository(this.client);
    }
    return this.timelineRepository;
  }

  public getRetrievalRepository(): RetrievalRepository {
    if (!this.retrievalRepository) {
      this.retrievalRepository = new RetrievalRepository(this.client);
    }
    return this.retrievalRepository;
  }

  public getChatRepository(): ChatRepository {
    if (!this.chatRepository) {
      this.chatRepository = new ChatRepository(this.client);
    }
    return this.chatRepository;
  }

  public getAuthService(): AuthService {
    if (!this.authService) {
      this.authService = new AuthService(
        this.client,
        this.getProfileRepository()
      );
    }
    return this.authService;
  }

  public getCompressionService(): CompressionService {
    if (!this.compressionService) {
      this.compressionService = new CompressionService();
    }
    return this.compressionService;
  }

  public getDocumentService(): DocumentService {
    if (!this.documentService) {
      this.documentService = new DocumentService(
        this.getDocumentRepository(),
        this.getStorageRepository(),
        this.getCompressionService()
      );
    }
    return this.documentService;
  }

  public getGeminiProvider(): GeminiProvider {
    if (!this.geminiProvider) {
      this.geminiProvider = new GeminiProvider();
    }
    return this.geminiProvider;
  }

  public getGeminiEmbeddingProvider(): GeminiEmbeddingProvider {
    if (!this.geminiEmbeddingProvider) {
      this.geminiEmbeddingProvider = new GeminiEmbeddingProvider();
    }
    return this.geminiEmbeddingProvider;
  }

  public getGeminiRelationshipProvider(): GeminiRelationshipProvider {
    if (!this.geminiRelationshipProvider) {
      this.geminiRelationshipProvider = new GeminiRelationshipProvider();
    }
    return this.geminiRelationshipProvider;
  }

  public getGeminiRAGProvider(): GeminiRAGProvider {
    if (!this.geminiRAGProvider) {
      this.geminiRAGProvider = new GeminiRAGProvider();
    }
    return this.geminiRAGProvider;
  }

  public getGeminiConversationProvider(): GeminiConversationProvider {
    if (!this.geminiConversationProvider) {
      this.geminiConversationProvider = new GeminiConversationProvider();
    }
    return this.geminiConversationProvider;
  }

  public getPromptBuilderService(): PromptBuilderService {
    if (!this.promptBuilderService) {
      this.promptBuilderService = new PromptBuilderService();
    }
    return this.promptBuilderService;
  }

  public getParserRegistry(): ParserRegistry {
    if (!this.parserRegistry) {
      this.parserRegistry = new ParserRegistry();
    }
    return this.parserRegistry;
  }

  public getParseService(): ParseService {
    if (!this.parseService) {
      this.parseService = new ParseService(
        this.getDocumentRepository(),
        this.getStorageRepository(),
        this.getGeminiProvider(),
        this.getParserRegistry(),
        this.getPromptBuilderService()
      );
    }
    return this.parseService;
  }

  public getCategoryRegistry(): CategoryRegistry {
    if (!this.categoryRegistry) {
      this.categoryRegistry = new CategoryRegistry();
    }
    return this.categoryRegistry;
  }

  public getCategorizationService(): CategorizationService {
    if (!this.categorizationService) {
      this.categorizationService = new CategorizationService(
        this.getDocumentRepository(),
        this.getEntityRepository(),
        this.getCategoryHistoryRepository(),
        this.getGeminiProvider(),
        this.getCategoryRegistry(),
        this.getPromptBuilderService()
      );
    }
    return this.categorizationService;
  }

  public getChunkingService(): ChunkingService {
    if (!this.chunkingService) {
      this.chunkingService = new ChunkingService();
    }
    return this.chunkingService;
  }

  public getEmbeddingRegistry(): EmbeddingRegistry {
    if (!this.embeddingRegistry) {
      this.embeddingRegistry = new EmbeddingRegistry();
    }
    return this.embeddingRegistry;
  }

  public getEmbeddingService(): EmbeddingService {
    if (!this.embeddingService) {
      this.embeddingService = new EmbeddingService(
        this.getDocumentRepository(),
        this.getEntityRepository(),
        this.getEmbeddingRepository(),
        this.getChunkingService(),
        this.getEmbeddingRegistry()
      );
    }
    return this.embeddingService;
  }

  public getRelationshipRegistry(): RelationshipRegistry {
    if (!this.relationshipRegistry) {
      this.relationshipRegistry = new RelationshipRegistry();
    }
    return this.relationshipRegistry;
  }

  public getRelationshipService(): RelationshipService {
    if (!this.relationshipService) {
      this.relationshipService = new RelationshipService(
        this.getDocumentRepository(),
        this.getEntityRepository(),
        this.getRelationshipRepository(),
        this.getGeminiRelationshipProvider(),
        this.getRelationshipRegistry(),
        this.getPromptBuilderService()
      );
    }
    return this.relationshipService;
  }

  public getTimelineBuilder(): TimelineBuilder {
    if (!this.timelineBuilder) {
      this.timelineBuilder = new TimelineBuilder();
    }
    return this.timelineBuilder;
  }

  public getTimelineService(): TimelineService {
    if (!this.timelineService) {
      this.timelineService = new TimelineService(
        this.getTimelineRepository(),
        this.getTimelineBuilder()
      );
    }
    return this.timelineService;
  }

  public getExportService(): ExportService {
    if (!this.exportService) {
      this.exportService = new ExportService();
    }
    return this.exportService;
  }

  public getQueryClassifier(): QueryClassifier {
    if (!this.queryClassifier) {
      this.queryClassifier = new QueryClassifier();
    }
    return this.queryClassifier;
  }

  public getRetrievalPlanner(): RetrievalPlanner {
    if (!this.retrievalPlanner) {
      this.retrievalPlanner = new RetrievalPlanner(this.getQueryClassifier());
    }
    return this.retrievalPlanner;
  }

  public getResultReranker(): ResultReranker {
    if (!this.resultReranker) {
      this.resultReranker = new ResultReranker();
    }
    return this.resultReranker;
  }

  public getRetrievalCache(): RetrievalCache {
    if (!this.retrievalCache) {
      this.retrievalCache = new RetrievalCache();
    }
    return this.retrievalCache;
  }

  public getRetrievalService(): RetrievalService {
    if (!this.retrievalService) {
      this.retrievalService = new RetrievalService(
        this.getRetrievalRepository(),
        this.getStorageRepository(),
        this.getQueryClassifier(),
        this.getRetrievalPlanner(),
        this.getResultReranker(),
        this.getRetrievalCache(),
        this.getGeminiEmbeddingProvider(),
        this.getGeminiRAGProvider(),
        this.getTimelineBuilder()
      );
    }
    return this.retrievalService;
  }

  public getConversationPlanner(): ConversationPlanner {
    if (!this.conversationPlanner) {
      this.conversationPlanner = new ConversationPlanner();
    }
    return this.conversationPlanner;
  }

  public getContextBuilder(): ContextBuilder {
    if (!this.contextBuilder) {
      this.contextBuilder = new ContextBuilder(this.getProfileRepository());
    }
    return this.contextBuilder;
  }

  public getConversationManager(): ConversationManager {
    if (!this.conversationManager) {
      this.conversationManager = new ConversationManager(this.getChatRepository());
    }
    return this.conversationManager;
  }

  public getConversationService(): ConversationService {
    if (!this.conversationService) {
      this.conversationService = new ConversationService(
        this.getConversationManager(),
        this.getConversationPlanner(),
        this.getContextBuilder(),
        this.getRetrievalService(),
        this.getGeminiConversationProvider()
      );
    }
    return this.conversationService;
  }

  public getPlatformHealthService(): PlatformHealthService {
    if (!this.platformHealthService) {
      this.platformHealthService = new PlatformHealthService(this.client);
    }
    return this.platformHealthService;
  }

  public getPlatformAnalyticsService(): PlatformAnalyticsService {
    if (!this.platformAnalyticsService) {
      this.platformAnalyticsService = new PlatformAnalyticsService(this.client);
    }
    return this.platformAnalyticsService;
  }

  public getPerformanceMonitor(): PerformanceMonitor {
    if (!this.performanceMonitor) {
      this.performanceMonitor = new PerformanceMonitor();
    }
    return this.performanceMonitor;
  }

  public getProductionValidator(): ProductionValidator {
    if (!this.productionValidator) {
      this.productionValidator = new ProductionValidator(this.client);
    }
    return this.productionValidator;
  }

  public getDashboardService(): DashboardService {
    if (!this.dashboardService) {
      this.dashboardService = new DashboardService(
        this.getDocumentRepository(),
        this.getEntityRepository(),
        this.getPlatformHealthService(),
        this.getPlatformAnalyticsService(),
        this.getPerformanceMonitor(),
        this.getProductionValidator()
      );
    }
    return this.dashboardService;
  }

  public getPipelineOrchestrator(): PipelineOrchestrator {
    if (!this.pipelineOrchestrator) {
      this.pipelineOrchestrator = new PipelineOrchestrator(this.getParseService());
    }
    return this.pipelineOrchestrator;
  }
}

/**
 * Helper to obtain a server-side service container bound to current Next.js request context.
 */
export function getServerContainer(): ServiceContainer {
  const supabase = createServerSupabaseClient();
  return new ServiceContainer(supabase as unknown as SupabaseClient<Database>);
}

/**
 * Helper to obtain a browser-side service container.
 */
export function getBrowserContainer(): ServiceContainer {
  const supabase = createBrowserClient();
  return new ServiceContainer(supabase as unknown as SupabaseClient<Database>);
}
