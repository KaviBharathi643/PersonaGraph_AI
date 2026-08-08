'use client';

import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Network, RefreshCw, Layers, Cpu, Info, CheckCircle2, ShieldAlert, Sparkles, ZoomIn, ZoomOut, Maximize2, X, Calendar, Tag, ArrowRight } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { StatusBadge } from '@/components/documents/status-badge';
import { FileIcon } from '@/components/documents/file-icon';
import { getGraphDataAction, inferRelationshipsAction } from '@/actions/relationship.actions';
import { GraphData, GraphNode, GraphEdge, GraphMetrics } from '@/lib/ai/types/relationship';
import { useToast } from '@/components/ui/toast';
import { cn } from '@/lib/utils/cn';

const CATEGORY_COLORS: Record<string, { bg: string; text: string; border: string; nodeColor: string }> = {
  Projects: { bg: 'bg-purple-500/10', text: 'text-purple-400', border: 'border-purple-500/30', nodeColor: '#a855f7' },
  Skills: { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/30', nodeColor: '#3b82f6' },
  Certifications: { bg: 'bg-yellow-500/10', text: 'text-yellow-400', border: 'border-yellow-500/30', nodeColor: '#eab308' },
  Internships: { bg: 'bg-green-500/10', text: 'text-green-400', border: 'border-green-500/30', nodeColor: '#22c55e' },
  Achievements: { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/30', nodeColor: '#f59e0b' },
  Academics: { bg: 'bg-cyan-500/10', text: 'text-cyan-400', border: 'border-cyan-500/30', nodeColor: '#06b6d4' },
  Uncategorized: { bg: 'bg-gray-500/10', text: 'text-gray-400', border: 'border-gray-500/30', nodeColor: '#9ca3af' },
};

export default function GraphPage() {
  const [graphData, setGraphData] = React.useState<GraphData | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isInferring, setIsInferring] = React.useState(false);
  const [selectedNode, setSelectedNode] = React.useState<GraphNode | null>(null);
  const [hoveredEdge, setHoveredEdge] = React.useState<GraphEdge | null>(null);
  const [zoomLevel, setZoomLevel] = React.useState(1);
  const { toast } = useToast();

  const fetchGraph = React.useCallback(async () => {
    setIsLoading(true);
    const res = await getGraphDataAction();

    if (res.success && res.data) {
      setGraphData(res.data);
    } else if (res.error) {
      toast({
        type: 'error',
        title: 'Failed to fetch graph data',
        message: res.error,
      });
    }
    setIsLoading(false);
  }, [toast]);

  React.useEffect(() => {
    fetchGraph();
  }, [fetchGraph]);

  const handleRefreshGraph = async () => {
    setIsInferring(true);
    const res = await inferRelationshipsAction(true);
    setIsInferring(false);

    if (res.success) {
      toast({
        type: 'success',
        title: 'Knowledge Graph Updated',
        message: res.message || 'Relationships inferred.',
      });
      fetchGraph();
    } else {
      toast({
        type: 'error',
        title: 'Inference Error',
        message: res.error || 'Failed to infer relationships.',
      });
    }
  };

  // Node position calculation in circular/radial force layout for visual presentation
  const getNodePosition = (index: number, total: number) => {
    if (total === 1) return { x: 400, y: 250 };
    const radius = Math.min(220, 100 + total * 15);
    const angle = (index / total) * 2 * Math.PI - Math.PI / 2;
    return {
      x: 400 + radius * Math.cos(angle),
      y: 250 + radius * Math.sin(angle),
    };
  };

  const nodePositions = React.useMemo(() => {
    if (!graphData?.nodes) return new Map<string, { x: number; y: number }>();
    const map = new Map<string, { x: number; y: number }>();
    graphData.nodes.forEach((node, i) => {
      map.set(node.id, getNodePosition(i, graphData.nodes.length));
    });
    return map;
  }, [graphData?.nodes]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="PersonaGraph Knowledge Graph"
        description="Module 6: Cross-Document AI Relationship Engine & Knowledge Graph Explorer"
        action={
          <Button
            type="button"
            variant="primary"
            size="sm"
            isLoading={isInferring}
            onClick={handleRefreshGraph}
            leftIcon={<Sparkles className="w-4 h-4 text-cyan-300" />}
          >
            Refresh Knowledge Graph
          </Button>
        }
      />

      {/* Graph Metrics & Category Legend Bar */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <Card className="p-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-brand-500/10 text-brand-400 border border-brand-500/30">
              <Network className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] text-gray-400 block font-medium uppercase tracking-wider">Nodes</span>
              <strong className="text-base text-foreground font-mono">{graphData?.metrics.nodeCount || 0} Documents</strong>
            </div>
          </div>
        </Card>

        <Card className="p-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] text-gray-400 block font-medium uppercase tracking-wider">Connections</span>
              <strong className="text-base text-foreground font-mono">{graphData?.metrics.edgeCount || 0} Relationships</strong>
            </div>
          </div>
        </Card>

        <Card className="p-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/30">
              <Cpu className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] text-gray-400 block font-medium uppercase tracking-wider">Avg Connectivity</span>
              <strong className="text-base text-foreground font-mono">{graphData?.metrics.averageDegree || 0} Edges / Node</strong>
            </div>
          </div>
        </Card>

        <Card className="p-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-green-500/10 text-green-400 border border-green-500/30">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] text-gray-400 block font-medium uppercase tracking-wider">AI Model</span>
              <strong className="text-xs text-foreground font-mono">Gemini 1.5 Pro</strong>
            </div>
          </div>
        </Card>
      </div>

      {/* Main Interactive Graph View Canvas */}
      <div className="relative w-full h-[540px] rounded-2xl bg-surface/60 border border-surface-border overflow-hidden shadow-2xl flex flex-col justify-between p-4">
        {/* Controls Overlay */}
        <div className="absolute top-4 left-4 z-10 flex items-center gap-2 bg-surface/90 backdrop-blur-md p-1.5 rounded-xl border border-surface-border">
          <button
            onClick={() => setZoomLevel((z) => Math.min(z + 0.2, 1.8))}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-surface-hover transition-colors"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono text-gray-400 px-1">{Math.round(zoomLevel * 100)}%</span>
          <button
            onClick={() => setZoomLevel((z) => Math.max(z - 0.2, 0.6))}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-surface-hover transition-colors"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={() => setZoomLevel(1)}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-surface-hover transition-colors"
            title="Reset Zoom"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>

        {/* Category Legend */}
        <div className="absolute top-4 right-4 z-10 flex flex-wrap items-center gap-2 bg-surface/90 backdrop-blur-md px-3 py-2 rounded-xl border border-surface-border text-xs">
          {Object.entries(CATEGORY_COLORS).map(([cat, colors]) => (
            <div key={cat} className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: colors.nodeColor }} />
              <span className="text-gray-300 font-medium text-[11px]">{cat}</span>
            </div>
          ))}
        </div>

        {/* SVG Interactive Canvas */}
        {isLoading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="flex items-center gap-2 text-brand-400 text-sm animate-pulse">
              <RefreshCw className="w-5 h-5 animate-spin" /> Rendering Knowledge Graph...
            </div>
          </div>
        ) : !graphData?.nodes || graphData.nodes.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6">
            <Network className="w-12 h-12 text-brand-400 opacity-60 mb-3" />
            <h3 className="text-sm font-semibold text-foreground">No Knowledge Graph Nodes Yet</h3>
            <p className="text-xs text-gray-400 mt-1 max-w-sm">
              Upload career documents in the Documents Hub to build your PersonaGraph Knowledge Graph.
            </p>
          </div>
        ) : (
          <div className="w-full h-full flex items-center justify-center overflow-hidden">
            <svg
              className="w-full h-full cursor-grab active:cursor-grabbing"
              viewBox="0 0 800 500"
              style={{ transform: `scale(${zoomLevel})`, transition: 'transform 0.2s ease-out' }}
            >
              <defs>
                <marker
                  id="arrow"
                  viewBox="0 0 10 10"
                  refX="22"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#38bdf8" />
                </marker>
              </defs>

              {/* Relationship Directed Edges */}
              {graphData.edges.map((edge) => {
                const sourcePos = nodePositions.get(edge.source);
                const targetPos = nodePositions.get(edge.target);
                if (!sourcePos || !targetPos) return null;

                const isHovered = hoveredEdge?.id === edge.id;

                return (
                  <g key={edge.id} className="transition-all duration-200">
                    <line
                      x1={sourcePos.x}
                      y1={sourcePos.y}
                      x2={targetPos.x}
                      y2={targetPos.y}
                      stroke={isHovered ? '#38bdf8' : '#334155'}
                      strokeWidth={isHovered ? 3 : 1.5}
                      strokeDasharray={isHovered ? '4,4' : undefined}
                      markerEnd="url(#arrow)"
                      className="transition-all duration-200"
                    />
                    {/* Invisible hover trigger line */}
                    <line
                      x1={sourcePos.x}
                      y1={sourcePos.y}
                      x2={targetPos.x}
                      y2={targetPos.y}
                      stroke="transparent"
                      strokeWidth={15}
                      onMouseEnter={() => setHoveredEdge(edge)}
                      onMouseLeave={() => setHoveredEdge(null)}
                      className="cursor-pointer"
                    />
                  </g>
                );
              })}

              {/* Document Graph Nodes */}
              {graphData.nodes.map((node) => {
                const pos = nodePositions.get(node.id);
                if (!pos) return null;

                const colorInfo = CATEGORY_COLORS[node.category] || CATEGORY_COLORS.Uncategorized;
                const isSelected = selectedNode?.id === node.id;

                return (
                  <g
                    key={node.id}
                    transform={`translate(${pos.x}, ${pos.y})`}
                    onClick={() => setSelectedNode(node)}
                    className="cursor-pointer group"
                  >
                    <circle
                      r={isSelected ? 18 : 14}
                      fill={colorInfo.nodeColor}
                      stroke="#0f172a"
                      strokeWidth={3}
                      className="transition-all duration-200 group-hover:scale-110"
                    />
                    <text
                      y={26}
                      textAnchor="middle"
                      fill="#e2e8f0"
                      fontSize="10 font-semibold"
                      className="pointer-events-none drop-shadow-md truncate max-w-[80px]"
                    >
                      {node.title.length > 14 ? node.title.slice(0, 12) + '...' : node.title}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}

        {/* Edge Hover Tooltip */}
        <AnimatePresence>
          {hoveredEdge && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="absolute bottom-4 left-4 z-20 max-w-sm bg-surface/95 border border-brand-500/40 rounded-xl p-3 shadow-2xl backdrop-blur-md space-y-1 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-brand-300 capitalize">
                  {hoveredEdge.type.replace(/_/g, ' ')}
                </span>
                <span className="text-[10px] font-mono text-green-400 font-semibold">
                  {Math.round(hoveredEdge.confidence * 100)}% Confidence
                </span>
              </div>
              <p className="text-gray-300 text-[11px]">{hoveredEdge.explanation}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Selected Node Inspector Drawer */}
      <AnimatePresence>
        {selectedNode && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="p-5 rounded-2xl bg-surface border border-surface-border shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-surface-border/60 pb-3">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-surface-hover border border-surface-border">
                  <FileIcon type={selectedNode.fileType} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-foreground">{selectedNode.title}</h3>
                  <span className="text-xs text-gray-400 capitalize">{selectedNode.fileType.replace('_', ' ')}</span>
                </div>
              </div>
              <button
                onClick={() => setSelectedNode(null)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-surface-hover/60 border border-surface-border">
                <span className="text-gray-400 block text-[10px]">Category</span>
                <span className="font-semibold text-foreground">{selectedNode.category}</span>
              </div>
              <div className="p-3 rounded-xl bg-surface-hover/60 border border-surface-border">
                <span className="text-gray-400 block text-[10px]">Event Date</span>
                <span className="font-semibold text-foreground">{selectedNode.eventDate || 'None'}</span>
              </div>
              <div className="p-3 rounded-xl bg-surface-hover/60 border border-surface-border">
                <span className="text-gray-400 block text-[10px]">Status</span>
                <StatusBadge status={selectedNode.status} />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
