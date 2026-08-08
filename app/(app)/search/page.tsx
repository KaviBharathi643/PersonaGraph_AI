'use client';

import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Sparkles, Cpu, Layers, ExternalLink, ShieldCheck, CheckCircle2, AlertTriangle, HelpCircle, Info, Download, ArrowRight, Zap, RefreshCw, X, FileText, Calendar } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { StatusBadge } from '@/components/documents/status-badge';
import { FileIcon } from '@/components/documents/file-icon';
import { searchAction } from '@/actions/retrieval.actions';
import { SearchResultPayload, RerankedResult, CitedDocumentSummary } from '@/lib/ai/types/retrieval';
import { RetrievalStrategyType } from '@/lib/constants/retrieval';
import { useToast } from '@/components/ui/toast';
import { cn } from '@/lib/utils/cn';

const CATEGORIES = ['All', 'Projects', 'Skills', 'Certifications', 'Internships', 'Achievements', 'Academics'];
const SAMPLE_QUERIES = [
  'Latest resume',
  'AI projects using React',
  'Capstoning machine learning experience',
  'Recent internship certificates',
];

export default function SearchPage() {
  const [query, setQuery] = React.useState('');
  const [selectedCategory, setSelectedCategory] = React.useState('All');
  const [selectedStrategy, setSelectedStrategy] = React.useState<RetrievalStrategyType | undefined>(undefined);
  const [isSearching, setIsSearching] = React.useState(false);
  const [searchResult, setSearchResult] = React.useState<SearchResultPayload | null>(null);
  const [showProvenance, setShowProvenance] = React.useState(false);
  const { toast } = useToast();

  const handleSearch = async (overrideQuery?: string) => {
    const q = (overrideQuery !== undefined ? overrideQuery : query).trim();
    if (!q) {
      toast({
        type: 'warning',
        title: 'Empty Query',
        message: 'Please enter a search query.',
      });
      return;
    }

    setIsSearching(true);
    const res = await searchAction(q, {
      strategyOverride: selectedStrategy,
      category: selectedCategory,
    });
    setIsSearching(false);

    if (res.success && res.data) {
      setSearchResult(res.data);
    } else {
      toast({
        type: 'error',
        title: 'Search Failed',
        message: res.error || 'Failed to execute smart retrieval.',
      });
    }
  };

  const handleSampleClick = (sample: string) => {
    setQuery(sample);
    handleSearch(sample);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Smart Retrieval System"
        description="Module 8: Natural Language Search, Multi-Signal Reranking & Explainable RAG Synthesis"
      />

      {/* Main Search Bar & Query Controls */}
      <Card className="p-6 space-y-4 shadow-xl">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSearch();
          }}
          className="relative flex items-center gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-brand-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask anything about your career documents (e.g. 'AI projects using React', 'latest resume')..."
              className="w-full bg-surface-hover text-foreground text-sm rounded-2xl pl-12 pr-4 py-3.5 border border-surface-border focus:outline-none focus:ring-2 focus:ring-brand-500/50 font-medium"
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={isSearching}
            className="rounded-2xl px-6"
            leftIcon={<Sparkles className="w-4 h-4 text-cyan-300" />}
          >
            Search RAG
          </Button>
        </form>

        {/* Filters & Sample Suggestions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
          {/* Category Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-gray-400 text-[11px] uppercase font-semibold mr-1">Category:</span>
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-xs font-medium transition-all duration-200',
                  selectedCategory === cat
                    ? 'bg-brand-500/20 text-brand-300 border border-brand-500/40 font-semibold'
                    : 'bg-surface-hover/60 text-gray-400 hover:text-white border border-surface-border'
                )}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Sample Query Pills */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-gray-400 text-[11px] uppercase font-semibold mr-1">Examples:</span>
            {SAMPLE_QUERIES.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => handleSampleClick(sample)}
                className="px-2.5 py-1 rounded-lg bg-surface-hover border border-surface-border text-cyan-400 hover:text-cyan-300 hover:bg-surface-hover/80 text-[11px] transition-colors"
              >
                {sample}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Main Search Results Display */}
      {isSearching ? (
        <div className="py-20 flex flex-col items-center justify-center text-brand-400 text-sm animate-pulse gap-2">
          <Sparkles className="w-6 h-6 animate-spin" /> Classifying query, reranking candidates & synthesizing RAG response...
        </div>
      ) : searchResult ? (
        <div className="space-y-6">
          {/* Strategy & Confidence Metadata Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-surface/60 border border-surface-border text-xs">
            <div className="flex items-center gap-3">
              <span className="text-gray-400">Retrieval Strategy:</span>
              <span className="font-mono font-bold text-brand-300 bg-brand-500/10 border border-brand-500/30 px-2.5 py-0.5 rounded-md">
                {searchResult.strategy}
              </span>
              {searchResult.provenance.cacheHit && (
                <span className="text-[10px] font-mono text-cyan-400 bg-cyan-500/10 border border-cyan-500/30 px-2 py-0.5 rounded-md">
                  Cache Hit ({searchResult.provenance.executionDurationMs}ms)
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              {/* Confidence Badge */}
              <div className="flex items-center gap-1.5">
                <span className="text-gray-400">Confidence:</span>
                <span
                  className={cn(
                    'font-mono font-bold px-2.5 py-0.5 rounded-full border text-[11px]',
                    searchResult.confidence.level === 'HIGH'
                      ? 'bg-green-500/10 text-green-400 border-green-500/30'
                      : searchResult.confidence.level === 'MEDIUM'
                      ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30'
                      : 'bg-gray-500/10 text-gray-400 border-gray-500/30'
                  )}
                >
                  {searchResult.confidence.level} ({Math.round(searchResult.confidence.score * 100)}%)
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowProvenance(true)}
                className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300 font-semibold underline underline-offset-4"
              >
                <Info className="w-3.5 h-3.5" /> Provenance
              </button>
            </div>
          </div>

          {/* RAG Synthesized Answer Card */}
          {searchResult.answer && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="p-6 border-brand-500/40 bg-brand-500/5 space-y-3 relative">
                <div className="flex items-center justify-between border-b border-brand-500/20 pb-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-cyan-400 animate-pulse" />
                    <h3 className="text-sm font-bold text-foreground">AI Synthesized Answer</h3>
                  </div>
                  <span className="text-[10px] font-mono text-gray-400">Model: Gemini 1.5 Pro</span>
                </div>

                <p className="text-sm text-foreground leading-relaxed font-medium">{searchResult.answer}</p>

                {/* Citations Panel */}
                {searchResult.citations.length > 0 && (
                  <div className="pt-3 border-t border-brand-500/20 space-y-2 text-xs">
                    <span className="text-gray-400 text-[11px] font-semibold uppercase block">Cited Source Documents:</span>
                    <div className="flex flex-wrap items-center gap-2">
                      {searchResult.citations.map((cite) => (
                        <div
                          key={cite.documentId}
                          className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface/80 border border-surface-border text-xs"
                        >
                          <FileIcon type={cite.fileType} />
                          <span className="font-semibold text-foreground truncate max-w-[160px]">{cite.title}</span>
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-surface-hover text-gray-400 font-mono">
                            {cite.category}
                          </span>
                          {cite.signedUrl && (
                            <a
                              href={cite.signedUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-cyan-400 hover:text-cyan-300"
                              title="Open document"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </Card>
            </motion.div>
          )}

          {/* Ranked Result Cards */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-foreground">
              Ranked Candidate Documents ({searchResult.results.length})
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {searchResult.results.map((res, i) => (
                <motion.div
                  key={res.document.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <Card className="p-4 space-y-3 hover:border-brand-500/40 transition-colors h-full flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="p-2 rounded-xl bg-surface-hover border border-surface-border shrink-0">
                            <FileIcon type={res.document.file_type} />
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-xs font-bold text-foreground truncate">{res.document.original_filename}</h4>
                            <span className="text-[10px] text-gray-500 capitalize">{res.document.file_type.replace('_', ' ')}</span>
                          </div>
                        </div>
                        <StatusBadge status={res.document.status} />
                      </div>

                      {/* Snippet Preview */}
                      {res.chunkText && (
                        <p className="text-xs text-gray-300 p-2.5 rounded-xl bg-surface-hover/50 border border-surface-border/60 line-clamp-3">
                          {res.chunkText}
                        </p>
                      )}
                    </div>

                    {/* Score Breakdown Bar */}
                    <div className="pt-2 border-t border-surface-border/60 text-[11px] space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-gray-400">Rerank Score</span>
                        <span className="font-mono text-cyan-300 font-bold">
                          {Math.round(res.scores.finalScore * 100)}%
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-1 text-[9px] font-mono text-gray-400 bg-black/40 p-1.5 rounded-lg border border-surface-border">
                        <div>Vector: {Math.round(res.scores.vectorSimilarity * 100)}%</div>
                        <div>Graph: {Math.round(res.scores.relationshipStrength * 100)}%</div>
                        <div>Time: {Math.round(res.scores.timelineImportance * 100)}%</div>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {/* Provenance Inspection Modal */}
      <AnimatePresence>
        {showProvenance && searchResult && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-xl bg-surface border border-surface-border rounded-2xl p-6 shadow-2xl space-y-4 max-h-[85vh] flex flex-col"
            >
              <div className="flex items-center justify-between border-b border-surface-border/60 pb-3">
                <div className="flex items-center gap-2">
                  <Info className="w-5 h-5 text-cyan-400" />
                  <h3 className="text-sm font-bold text-foreground">Retrieval Provenance Metadata</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowProvenance(false)}
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-surface-hover/60 border border-surface-border">
                  <div>
                    <span className="text-gray-400 block text-[10px]">Query ID</span>
                    <span className="font-mono text-cyan-300 font-semibold">{searchResult.provenance.queryId}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 block text-[10px]">Strategy Used</span>
                    <span className="font-mono text-brand-300 font-semibold">{searchResult.provenance.strategyUsed}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 block text-[10px]">Execution Time</span>
                    <span className="font-mono text-green-400 font-semibold">{searchResult.provenance.executionDurationMs}ms</span>
                  </div>
                  <div>
                    <span className="text-gray-400 block text-[10px]">Cache Hit</span>
                    <span className="font-mono text-purple-300 font-semibold">{searchResult.provenance.cacheHit ? 'Yes' : 'No'}</span>
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold text-gray-300 mb-1">Full Traceability JSON</h4>
                  <pre className="p-3.5 rounded-xl bg-black/60 border border-surface-border text-cyan-300 font-mono text-[11px] overflow-x-auto max-h-60">
                    {JSON.stringify(searchResult.provenance, null, 2)}
                  </pre>
                </div>
              </div>

              <div className="flex items-center justify-end pt-3 border-t border-surface-border/60">
                <Button type="button" variant="secondary" size="sm" onClick={() => setShowProvenance(false)}>
                  Close
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
