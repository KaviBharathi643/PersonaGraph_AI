'use client';

import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, Search, Filter, Download, Sparkles, Layers, Cpu, CheckCircle2, AlertCircle, ArrowUpRight, FileText, Check, ShieldCheck, Flame, Compass, ChevronRight } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { getTimelineDataAction, exportTimelineAction } from '@/actions/timeline.actions';
import { TimelinePayload, TimelineEvent, GroupedTimelineYear } from '@/lib/ai/types/timeline';
import { ExportFormat } from '@/services/export.service';
import { useToast } from '@/components/ui/toast';
import { cn } from '@/lib/utils/cn';

const CATEGORIES = ['All', 'Projects', 'Skills', 'Certifications', 'Internships', 'Achievements', 'Academics'];

export default function TimelinePage() {
  const [timelineData, setTimelineData] = React.useState<TimelinePayload | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [selectedCategory, setSelectedCategory] = React.useState('All');
  const [searchQuery, setSearchQuery] = React.useState('');
  const [careerPathMode, setCareerPathMode] = React.useState(false);
  const [isExporting, setIsExporting] = React.useState(false);
  const { toast } = useToast();

  const fetchTimeline = React.useCallback(async () => {
    setIsLoading(true);
    const res = await getTimelineDataAction({
      category: selectedCategory,
      searchQuery,
      careerPathMode,
    });

    if (res.success && res.data) {
      setTimelineData(res.data);
    } else if (res.error) {
      toast({
        type: 'error',
        title: 'Failed to fetch timeline',
        message: res.error,
      });
    }
    setIsLoading(false);
  }, [selectedCategory, searchQuery, careerPathMode, toast]);

  React.useEffect(() => {
    fetchTimeline();
  }, [fetchTimeline]);

  const handleExport = async (format: ExportFormat) => {
    setIsExporting(true);
    const res = await exportTimelineAction(format, {
      category: selectedCategory,
      searchQuery,
      careerPathMode,
    });
    setIsExporting(false);

    if (res.success && res.data) {
      // Trigger client-side file download
      const blob = new Blob([res.data.content], { type: res.data.mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = res.data.filename;
      a.click();
      URL.revokeObjectURL(url);

      toast({
        type: 'success',
        title: 'Timeline Exported',
        message: res.message || `Saved as ${res.data.filename}.`,
      });
    } else {
      toast({
        type: 'error',
        title: 'Export Failed',
        message: res.error || 'Failed to export timeline.',
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Digital Journey Timeline"
        description="Module 7: Deterministic Chronological Career Progression & Career Trajectory Visualization"
        action={
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              isLoading={isExporting}
              onClick={() => handleExport('json')}
              leftIcon={<Download className="w-4 h-4 text-cyan-400" />}
            >
              Export JSON
            </Button>

            <Button
              type="button"
              variant="primary"
              size="sm"
              isLoading={isExporting}
              onClick={() => handleExport('pdf')}
              leftIcon={<FileText className="w-4 h-4 text-white" />}
            >
              Export Report
            </Button>
          </div>
        }
      />

      {/* Toolbar & Filters */}
      <Card className="p-4 space-y-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Category Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={cn(
                  'px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-200',
                  selectedCategory === cat
                    ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/20'
                    : 'bg-surface-hover/80 text-gray-400 hover:text-white border border-surface-border'
                )}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Search & Career Path Toggle */}
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-48">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search events..."
                className="w-full bg-surface-hover text-foreground text-xs rounded-xl pl-8 pr-3 py-1.5 border border-surface-border focus:outline-none focus:ring-2 focus:ring-brand-500/50"
              />
            </div>

            <button
              onClick={() => setCareerPathMode(!careerPathMode)}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all duration-200 shrink-0',
                careerPathMode
                  ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                  : 'bg-surface-hover text-gray-400 border-surface-border hover:text-white'
              )}
            >
              <Compass className="w-3.5 h-3.5 text-amber-400" />
              <span>Career Trajectory Chain</span>
            </button>
          </div>
        </div>

        {/* Timeline Metrics Bar */}
        {timelineData?.metrics && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-surface-border/60 text-xs">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-brand-500/10 text-brand-400">
                <Calendar className="w-3.5 h-3.5" />
              </div>
              <div>
                <span className="text-[10px] text-gray-400 block">Total Events</span>
                <span className="font-semibold text-foreground font-mono">{timelineData.metrics.eventCount} Events</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-400">
                <Layers className="w-3.5 h-3.5" />
              </div>
              <div>
                <span className="text-[10px] text-gray-400 block">Years Covered</span>
                <span className="font-semibold text-foreground font-mono">{timelineData.metrics.yearCount} Years</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-cyan-500/10 text-cyan-400">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <div>
                <span className="text-[10px] text-gray-400 block">Graph Connected</span>
                <span className="font-semibold text-foreground font-mono">{timelineData.metrics.connectedEvents} Events</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400">
                <Flame className="w-3.5 h-3.5" />
              </div>
              <div>
                <span className="text-[10px] text-gray-400 block">Trajectory Chain</span>
                <span className="font-semibold text-foreground font-mono">{timelineData.metrics.careerPathLength} Core Nodes</span>
              </div>
            </div>
          </div>
        )}
      </Card>

      {/* Main Timeline Events Container */}
      {isLoading ? (
        <div className="py-20 flex items-center justify-center text-brand-400 text-sm animate-pulse gap-2">
          <Calendar className="w-5 h-5 animate-spin" /> Building Digital Journey Timeline...
        </div>
      ) : !timelineData?.years || timelineData.years.length === 0 ? (
        <Card className="p-12 text-center flex flex-col items-center justify-center">
          <Calendar className="w-12 h-12 text-brand-400 opacity-60 mb-3" />
          <h3 className="text-sm font-semibold text-foreground">No Timeline Events Match Filters</h3>
          <p className="text-xs text-gray-400 mt-1 max-w-sm">
            Try adjusting your search criteria or category filter to view your career events.
          </p>
        </Card>
      ) : (
        <div className="relative space-y-8 pl-4 sm:pl-8 before:absolute before:left-3 sm:before:left-7 before:top-2 before:bottom-2 before:w-0.5 before:bg-gradient-to-b before:from-brand-500 before:via-cyan-500 before:to-purple-500">
          {timelineData.years.map((yearGroup) => (
            <div key={yearGroup.year} className="space-y-4 relative">
              {/* Sticky Year Marker */}
              <div className="sticky top-20 z-10 flex items-center gap-3">
                <div className="w-7 h-7 rounded-full bg-brand-500 text-white font-bold text-xs flex items-center justify-center shadow-lg shadow-brand-500/30 ring-4 ring-background">
                  {yearGroup.year.toString().slice(-2)}
                </div>
                <h3 className="text-sm font-bold text-foreground font-mono bg-background/90 backdrop-blur-md px-3 py-1 rounded-xl border border-surface-border">
                  Year {yearGroup.year}
                </h3>
              </div>

              {/* Timeline Cards in Year Group */}
              <div className="space-y-4 pl-4 sm:pl-6">
                {yearGroup.events.map((evt) => (
                  <motion.div
                    key={evt.eventId}
                    initial={{ opacity: 0, x: -10 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    className={cn(
                      'transition-all duration-200',
                      careerPathMode && !evt.isCareerPath && 'opacity-40 grayscale'
                    )}
                  >
                    <Card className="p-4 hover:border-brand-500/40 transition-colors space-y-3 relative group">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-surface-border/60 pb-2.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="px-2.5 py-0.5 rounded-lg bg-surface-hover border border-surface-border text-brand-300 text-[11px] font-semibold">
                            {evt.category}
                          </span>
                          <h4 className="text-xs font-bold text-foreground truncate group-hover:text-brand-300 transition-colors">
                            {evt.title}
                          </h4>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {/* Date Confidence Badge */}
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full border',
                              evt.dateSource === 'EXACT'
                                ? 'bg-green-500/10 text-green-400 border-green-500/30'
                                : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30'
                            )}
                          >
                            <Calendar className="w-3 h-3" />
                            {evt.eventDate.slice(0, 10)} ({evt.dateSource})
                          </span>

                          {/* Composite Importance Score Indicator */}
                          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-300 text-[10px] font-mono font-semibold">
                            <span>Score: {evt.importanceScore}/100</span>
                          </div>
                        </div>
                      </div>

                      <p className="text-xs text-gray-300 leading-relaxed">{evt.summary}</p>

                      {/* Connected Relationship Badges */}
                      {(evt.incomingRelationships.length > 0 || evt.outgoingRelationships.length > 0) && (
                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-surface-border/60 text-[11px]">
                          <span className="text-gray-500 text-[10px] uppercase font-semibold">Connected Graph Edges:</span>

                          {evt.outgoingRelationships.map((out) => (
                            <span
                              key={out.relationshipId}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-[10px]"
                              title={out.explanation}
                            >
                              <ChevronRight className="w-3 h-3 text-cyan-400" />
                              <span className="capitalize">{out.type.replace(/_/g, ' ')}</span> → {out.connectedTitle}
                            </span>
                          ))}

                          {evt.incomingRelationships.map((inc) => (
                            <span
                              key={inc.relationshipId}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-500/10 border border-purple-500/30 text-purple-300 text-[10px]"
                              title={inc.explanation}
                            >
                              ← {inc.connectedTitle} <span className="capitalize">({inc.type.replace(/_/g, ' ')})</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </Card>
                  </motion.div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
