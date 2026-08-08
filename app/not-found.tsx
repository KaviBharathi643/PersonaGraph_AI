import * as React from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FileQuestion, ArrowLeft } from 'lucide-react';
import { ROUTES } from '@/lib/constants/routes';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="max-w-md w-full text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-brand-600/10 border border-brand-500/30 flex items-center justify-center mx-auto text-brand-400">
          <FileQuestion className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-foreground">404 - Page Not Found</h2>
        <p className="text-xs text-gray-400 leading-relaxed">
          The node or page you are searching for does not exist in the PersonaGraph matrix.
        </p>
        <Link href={ROUTES.APP.DASHBOARD}>
          <Button
            variant="primary"
            size="md"
            className="w-full mt-2"
            leftIcon={<ArrowLeft className="w-4 h-4" />}
          >
            Back to Dashboard
          </Button>
        </Link>
      </Card>
    </div>
  );
}
