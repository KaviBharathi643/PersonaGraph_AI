'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { FileText, Cpu, Network, Calendar, Search, Sparkles, Upload, ArrowRight, ShieldCheck, Activity, CheckCircle2, AlertTriangle, Zap, Server, Database, HardDrive, Lock } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyDashboard } from '@/components/ui/empty-state';
import { StatusBadge } from '@/components/documents/status-badge';
import { FileIcon } from '@/components/documents/file-icon';
import { getDashboardDataAction } from '@/actions/dashboard.actions';
import { DashboardPayload } from '@/services/dashboard.service';
import { ROUTES } from '@/lib/constants/routes';
import { useToast } from '@/components/ui/toast';
import { cn } from '@/lib/utils/cn';

export default function DashboardPage() {
  const [data, setData] = React.useState<DashboardPayload | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const { toast } = useToast();

  const loadData = React.useCallback(async () => {
    setIsLoading(true);
    const res = await getDashboardDataAction();
    setIsLoading(false);

    if (res.success && res.data) {
      setData(res.data);
    } else {
      toast({
        type: 'error',
        title: 'Dashboard Error',
        message: res.error || 'Failed to load executive dashboard data.',
      });
    }
  }, [toast]);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  if (isLoading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center text-brand-400 text-sm animate-pulse gap-2">
        <Sparkles className="w-6 h-6 animate-spin" /> Loading Executive PersonaGraph Dashboard...
      </div>
    );
  }

  if (!data || data.analytics.totalDocuments === 0) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Executive Dashboard"
          description="Module 10: Unified Platform Orchestration & Health Monitoring"
        />
        <EmptyDashboard onUploadClick={() => window.location.href = ROUTES.APP.DOCUMENTS} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Executive Dashboard"
        description="Module 10: Production Platform Integration & Live Health Orchestration"
      />

      {/* Top Metric Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 flex items-center gap-3.5 border-brand-500/30 bg-brand-500/5">
          <div className="p-3 rounded-2xl bg-brand-500/20 text-brand-400 border border-brand-500/30">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] text-gray-400 font-medium block">Total Documents</span>
            <span className="text-xl font-extrabold text-foreground">{data.analytics.totalDocuments}</span>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3.5 border-cyan-500/30 bg-cyan-500/5">
          <div className="p-3 rounded-2xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] text-gray-400 font-medium block">Vectors Embedded (768d)</span>
            <span className="text-xl font-extrabold text-foreground">{data.analytics.totalEmbeddings}</span>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3.5 border-purple-500/30 bg-purple-500/5">
          <div className="p-3 rounded-2xl bg-purple-500/20 text-purple-400 border border-purple-500/30">
            <Network className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] text-gray-400 font-medium block">Graph Relationships</span>
            <span className="text-xl font-extrabold text-foreground">{data.analytics.totalRelationships}</span>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3.5 border-green-500/30 bg-green-500/5">
          <div className="p-3 rounded-2xl bg-green-500/20 text-green-400 border border-green-500/30">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] text-gray-400 font-medium block">Timeline Events</span>
            <span className="text-xl font-extrabold text-foreground">{data.analytics.totalTimelineEvents}</span>
          </div>
        </Card>
      </div>

      {/* Quick Action Hub */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
        <Link href={ROUTES.APP.DOCUMENTS}>
          <Card className="p-3.5 flex items-center justify-between hover:border-brand-500/50 transition-colors group cursor-pointer">
            <div className="flex items-center gap-2.5">
              <Upload className="w-4 h-4 text-brand-400" />
              <span className="text-xs font-bold text-foreground">Upload Vault</span>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-brand-300 transition-colors" />
          </Card>
        </Link>

        <Link href={ROUTES.APP.GRAPH}>
          <Card className="p-3.5 flex items-center justify-between hover:border-purple-500/50 transition-colors group cursor-pointer">
            <div className="flex items-center gap-2.5">
              <Network className="w-4 h-4 text-purple-400" />
              <span className="text-xs font-bold text-foreground">Explore Graph</span>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-purple-300 transition-colors" />
          </Card>
        </Link>

        <Link href={ROUTES.APP.TIMELINE}>
          <Card className="p-3.5 flex items-center justify-between hover:border-green-500/50 transition-colors group cursor-pointer">
            <div className="flex items-center gap-2.5">
              <Calendar className="w-4 h-4 text-green-400" />
              <span className="text-xs font-bold text-foreground">View Timeline</span>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-green-300 transition-colors" />
          </Card>
        </Link>

        <Link href={ROUTES.APP.SEARCH}>
          <Card className="p-3.5 flex items-center justify-between hover:border-cyan-500/50 transition-colors group cursor-pointer">
            <div className="flex items-center gap-2.5">
              <Search className="w-4 h-4 text-cyan-400" />
              <span className="text-xs font-bold text-foreground">Smart RAG Search</span>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-cyan-300 transition-colors" />
          </Card>
        </Link>
      </div>

      {/* Main Grid: Platform Health & Career Highlights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Platform Health Monitor Card */}
        <Card className="p-5 space-y-4 lg:col-span-1 border-surface-border">
          <div className="flex items-center justify-between border-b border-surface-border pb-3">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-400" />
              <h3 className="text-xs font-bold text-foreground">Platform Subsystem Health</h3>
            </div>
            <span
              className={cn(
                'text-[10px] font-mono px-2 py-0.5 rounded-full border',
                data.health.overallStatus === 'HEALTHY'
                  ? 'bg-green-500/10 text-green-400 border-green-500/30'
                  : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30'
              )}
            >
              {data.health.overallStatus}
            </span>
          </div>

          <div className="space-y-2 text-xs">
            {data.health.components.map((comp) => (
              <div
                key={comp.name}
                className="p-2.5 rounded-xl bg-surface-hover/60 border border-surface-border flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <span className="font-semibold text-foreground block truncate">{comp.name}</span>
                  <span className="text-[10px] text-gray-400">{comp.message}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 font-mono text-[10px]">
                  <span className="text-gray-500">{comp.latencyMs}ms</span>
                  {comp.status === 'HEALTHY' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-green-400" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 text-yellow-400" />
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Performance Summary Metrics */}
          <div className="pt-2 border-t border-surface-border text-[11px] grid grid-cols-2 gap-2 font-mono text-gray-400">
            <div className="p-2 rounded-lg bg-black/40 border border-surface-border">
              <span className="block text-[9px] text-gray-500">Retrieval Latency</span>
              <span className="text-cyan-300 font-bold">{data.performance.retrievalLatencyMs}ms</span>
            </div>
            <div className="p-2 rounded-lg bg-black/40 border border-surface-border">
              <span className="block text-[9px] text-gray-500">Cache Hit Ratio</span>
              <span className="text-green-400 font-bold">{data.performance.cacheHitRatioPercent}%</span>
            </div>
          </div>
        </Card>

        {/* Recent Ingestion Activity & Highlights */}
        <Card className="p-5 space-y-4 lg:col-span-2 border-surface-border">
          <div className="flex items-center justify-between border-b border-surface-border pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-brand-400" />
              <h3 className="text-xs font-bold text-foreground">Recent Knowledge Graph Ingestion</h3>
            </div>
            <Link href={ROUTES.APP.DOCUMENTS} className="text-xs text-brand-400 hover:text-brand-300 font-medium">
              View All ({data.analytics.totalDocuments})
            </Link>
          </div>

          <div className="space-y-3">
            {data.recentDocuments.map((doc) => (
              <div
                key={doc.id}
                className="p-3 rounded-2xl bg-surface-hover/60 border border-surface-border flex items-center justify-between gap-3 hover:border-brand-500/30 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2 rounded-xl bg-surface border border-surface-border shrink-0">
                    <FileIcon type={doc.file_type} />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-foreground truncate">{doc.original_filename}</h4>
                    <div className="flex items-center gap-2 text-[10px] text-gray-400">
                      <span>Category: {doc.category || 'Uncategorized'}</span>
                      {doc.category_confidence && (
                        <span className="text-green-400 font-mono">
                          ({Math.round(doc.category_confidence * 100)}%)
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <StatusBadge status={doc.status} />
              </div>
            ))}
          </div>

          {/* Production Validation Status Banner */}
          <div className="p-3.5 rounded-2xl bg-brand-500/10 border border-brand-500/30 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-green-400" />
              <div>
                <span className="font-bold text-foreground block">Production Deployment Readiness</span>
                <span className="text-[10px] text-gray-400">
                  RLS Enforced • Zero Secret Exposure • Gemini Rest Connectivity Verified
                </span>
              </div>
            </div>
            <span className="font-mono text-xs font-bold text-green-400 bg-green-500/20 border border-green-500/30 px-2.5 py-1 rounded-xl">
              Score: {data.validation.score}/100
            </span>
          </div>
        </Card>
      </div>
    </div>
  );
}
