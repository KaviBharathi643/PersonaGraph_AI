'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  FileText,
  Clock,
  Search,
  MessageSquare,
  User,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import { Logo } from '@/components/ui/logo';
import { ROUTES } from '@/lib/constants/routes';

export const navItems = [
  { name: 'Dashboard', href: ROUTES.APP.DASHBOARD, icon: LayoutDashboard },
  { name: 'Documents', href: ROUTES.APP.DOCUMENTS, icon: FileText },
  { name: 'Timeline', href: ROUTES.APP.TIMELINE, icon: Clock },
  { name: 'Smart Search', href: ROUTES.APP.SEARCH, icon: Search },
  { name: 'AI Chatbot', href: ROUTES.APP.CHAT, icon: MessageSquare },
  { name: 'Profile', href: ROUTES.APP.PROFILE, icon: User },
];

export const Sidebar: React.FC = () => {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = React.useState(false);

  return (
    <aside
      className={cn(
        'hidden md:flex flex-col bg-surface/90 border-r border-surface-border backdrop-blur-xl h-screen sticky top-0 transition-all duration-300 z-30 select-none',
        isCollapsed ? 'w-20' : 'w-64'
      )}
    >
      <div className="p-4 flex items-center justify-between border-b border-surface-border/60">
        <Logo showText={!isCollapsed} size="sm" />
        <button
          onClick={() => setIsCollapsed((prev) => !prev)}
          className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-surface-hover transition-colors"
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || pathname?.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-sm transition-all duration-200 relative group',
                isActive
                  ? 'bg-brand-600/20 text-brand-300 border border-brand-500/30'
                  : 'text-gray-400 hover:text-foreground hover:bg-surface-hover/60'
              )}
            >
              <Icon
                className={cn(
                  'w-5 h-5 shrink-0 transition-colors',
                  isActive ? 'text-brand-400' : 'text-gray-400 group-hover:text-foreground'
                )}
              />
              <AnimatePresence mode="wait">
                {!isCollapsed && (
                  <motion.span
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.15 }}
                    className="truncate"
                  >
                    {item.name}
                  </motion.span>
                )}
              </AnimatePresence>
              {isActive && (
                <motion.div
                  layoutId="sidebar-active"
                  className="absolute left-0 w-1 h-6 bg-brand-500 rounded-r-full"
                />
              )}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-surface-border/60 text-xs text-gray-500 font-mono text-center">
        {!isCollapsed ? 'PersonaGraph v1.0' : 'v1.0'}
      </div>
    </aside>
  );
};
