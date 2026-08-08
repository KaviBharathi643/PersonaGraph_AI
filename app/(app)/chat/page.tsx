import * as React from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Card } from '@/components/ui/card';
import { MessageSquare } from 'lucide-react';

export const metadata = {
  title: 'AI Chatbot | PersonaGraph AI',
};

export default function ChatPage() {
  return (
    <div>
      <PageHeader
        title="AI Assistant"
        description="Module 9 AI Chatbot Placeholder"
      />
      <Card className="text-center py-12 text-gray-400">
        <MessageSquare className="w-10 h-10 mx-auto mb-3 text-brand-400 opacity-60" />
        <h3 className="text-sm font-semibold text-foreground">AI Chatbot Module</h3>
        <p className="text-xs mt-1">This workspace is reserved for Module 9 conversational assistant.</p>
      </Card>
    </div>
  );
}
