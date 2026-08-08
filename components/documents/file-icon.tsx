'use client';

import * as React from 'react';
import { FileText, Image as ImageIcon, Link as LinkIcon, Award, Briefcase, File } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

export interface FileIconProps {
  type: string;
  className?: string;
}

export const FileIcon: React.FC<FileIconProps> = ({ type, className }) => {
  const baseStyles = 'w-5 h-5 shrink-0';

  switch (type) {
    case 'certificate':
      return <Award className={cn(baseStyles, 'text-yellow-400', className)} />;
    case 'resume':
      return <FileText className={cn(baseStyles, 'text-brand-400', className)} />;
    case 'project_report':
      return <Briefcase className={cn(baseStyles, 'text-purple-400', className)} />;
    case 'internship_letter':
      return <FileText className={cn(baseStyles, 'text-cyan-400', className)} />;
    case 'portfolio_link':
      return <LinkIcon className={cn(baseStyles, 'text-green-400', className)} />;
    case 'image':
      return <ImageIcon className={cn(baseStyles, 'text-blue-400', className)} />;
    default:
      return <File className={cn(baseStyles, 'text-gray-400', className)} />;
  }
};
