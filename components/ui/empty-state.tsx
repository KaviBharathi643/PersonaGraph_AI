'use client';

import * as React from 'react';
import { Upload, FileText, Calendar, Network, Search, MessageSquare } from 'lucide-react';
import { Button } from './button';
import { Card } from './card';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionText?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionText,
  onAction,
}) => {
  return (
    <Card className="p-12 text-center flex flex-col items-center justify-center space-y-3">
      {icon && <div className="p-3 rounded-2xl bg-brand-500/10 text-brand-400 border border-brand-500/20">{icon}</div>}
      <h3 className="text-sm font-bold text-foreground">{title}</h3>
      <p className="text-xs text-gray-400 max-w-sm leading-relaxed">{description}</p>
      {actionText && onAction && (
        <div className="pt-2">
          <Button type="button" variant="primary" size="sm" onClick={onAction} leftIcon={<Upload className="w-3.5 h-3.5" />}>
            {actionText}
          </Button>
        </div>
      )}
    </Card>
  );
};

export const EmptyDashboard: React.FC<{ onUploadClick?: () => void }> = ({ onUploadClick }) => (
  <EmptyState
    icon={<FileText className="w-6 h-6" />}
    title="No PersonaGraph Knowledge Base Loaded"
    description="Upload your first career document (Resume, Project Report, Certification, or Internship Letter) to initialize your AI knowledge graph."
    actionText="Upload First Document"
    onAction={onUploadClick}
  />
);

export const EmptyDocuments: React.FC<{ onUploadClick?: () => void }> = ({ onUploadClick }) => (
  <EmptyState
    icon={<Upload className="w-6 h-6" />}
    title="No Documents Found"
    description="Your document vault is currently empty. Drop PDF, image, or text files to begin automatic AI extraction and vector embedding."
    actionText="Upload Documents"
    onAction={onUploadClick}
  />
);

export const EmptyTimeline: React.FC<{ onUploadClick?: () => void }> = ({ onUploadClick }) => (
  <EmptyState
    icon={<Calendar className="w-6 h-6" />}
    title="Digital Journey Timeline Empty"
    description="Upload your career milestones to generate a chronological career progression timeline with trajectory chain highlighting."
    actionText="Add Milestone Documents"
    onAction={onUploadClick}
  />
);

export const EmptyGraph: React.FC<{ onUploadClick?: () => void }> = ({ onUploadClick }) => (
  <EmptyState
    icon={<Network className="w-6 h-6" />}
    title="Knowledge Graph Not Initialized"
    description="Upload at least two documents to discover cross-document skill, project, and internship relationship edges using Gemini Pro."
    actionText="Upload Documents for Graph"
    onAction={onUploadClick}
  />
);

export const EmptySearch: React.FC = () => (
  <EmptyState
    icon={<Search className="w-6 h-6" />}
    title="Search Ready"
    description="Enter a natural language query above to execute 5-signal composite reranking and RAG synthesis across your career knowledge base."
  />
);

export const EmptyChat: React.FC = () => (
  <EmptyState
    icon={<MessageSquare className="w-6 h-6" />}
    title="AI Assistant Ready"
    description="Ask questions about your career profile, technical projects, or skill relationships."
  />
);
