'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { navItems } from './sidebar';
import { UserMenu } from './user-menu';
import { Logo } from '@/components/ui/logo';
import { cn } from '@/lib/utils/cn';

export interface HeaderProps {
  user: {
    email?: string | null;
    fullName?: string | null;
    avatarUrl?: string | null;
  };
}

export const Header: React.FC<HeaderProps> = ({ user }) => {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const activeNavItem = navItems.find(
    (item) => pathname === item.href || pathname?.startsWith(`${item.href}/`)
  );

  return (
    <header className="sticky top-0 z-20 w-full bg-surface/80 border-b border-surface-border backdrop-blur-xl px-4 sm:px-6 py-3 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <button
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          className="md:hidden p-2 rounded-xl text-gray-400 hover:text-white hover:bg-surface-hover"
          aria-label="Toggle navigation menu"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>

        <div className="hidden md:block">
          <h2 className="text-base font-semibold text-foreground tracking-tight">
            {activeNavItem ? activeNavItem.name : 'Dashboard'}
          </h2>
        </div>

        <div className="md:hidden">
          <Logo size="sm" />
        </div>
      </div>

      <div className="flex items-center gap-4">
        <UserMenu user={user} />
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden absolute top-full left-0 w-full bg-surface border-b border-surface-border p-4 space-y-2 shadow-2xl backdrop-blur-xl">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  'flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-colors',
                  isActive
                    ? 'bg-brand-600/20 text-brand-300 border border-brand-500/30'
                    : 'text-gray-400 hover:text-white hover:bg-surface-hover'
                )}
              >
                <Icon className="w-5 h-5 text-brand-400" />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
};
