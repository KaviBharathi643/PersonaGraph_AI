import * as React from 'react';
import { Logo } from '@/components/ui/logo';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-center items-center p-4 sm:p-6 relative overflow-hidden">
      {/* Ambient background glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-brand-glow/20 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-[400px] h-[400px] bg-cyan-glow/15 rounded-full blur-[120px] pointer-events-none" />

      <div className="w-full max-w-md z-10 space-y-6">
        <div className="flex justify-center mb-2">
          <Logo size="lg" />
        </div>
        {children}
      </div>

      <footer className="mt-8 text-center text-xs text-gray-500 z-10">
        &copy; {new Date().getFullYear()} PersonaGraph AI. Enterprise Digital Identity System.
      </footer>
    </div>
  );
}
