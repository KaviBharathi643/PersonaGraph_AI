'use client';

import * as React from 'react';
import Link from 'next/link';
import { User, LogOut, Settings } from 'lucide-react';
import { Dropdown } from '@/components/ui/dropdown';
import { Avatar } from '@/components/ui/avatar';
import { logoutAction } from '@/actions/auth.actions';
import { ROUTES } from '@/lib/constants/routes';

export interface UserMenuProps {
  user: {
    email?: string | null;
    fullName?: string | null;
    avatarUrl?: string | null;
  };
}

export const UserMenu: React.FC<UserMenuProps> = ({ user }) => {
  const [isSigningOut, setIsSigningOut] = React.useState(false);

  const handleSignOut = async () => {
    setIsSigningOut(true);
    await logoutAction();
  };

  return (
    <Dropdown
      trigger={
        <div className="flex items-center gap-3 cursor-pointer group p-1 rounded-xl hover:bg-surface-hover/50 transition-colors">
          <Avatar src={user.avatarUrl} name={user.fullName || user.email} size="sm" />
          <div className="hidden sm:flex flex-col text-left">
            <span className="text-xs font-semibold text-foreground leading-tight group-hover:text-brand-300 transition-colors">
              {user.fullName || 'User'}
            </span>
            <span className="text-[11px] text-gray-400 truncate max-w-[140px]">
              {user.email}
            </span>
          </div>
        </div>
      }
    >
      <div className="px-3 py-2 border-b border-surface-border/60">
        <p className="text-xs font-semibold text-foreground truncate">
          {user.fullName || 'Account'}
        </p>
        <p className="text-[11px] text-gray-400 truncate">{user.email}</p>
      </div>

      <div className="py-1">
        <Link
          href={ROUTES.APP.PROFILE}
          className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-gray-300 hover:text-white hover:bg-surface-hover/80 rounded-lg transition-colors"
        >
          <User className="w-4 h-4 text-brand-400" />
          <span>Your Profile</span>
        </Link>
      </div>

      <div className="pt-1 border-t border-surface-border/60">
        <button
          onClick={handleSignOut}
          disabled={isSigningOut}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>{isSigningOut ? 'Signing Out...' : 'Sign Out'}</span>
        </button>
      </div>
    </Dropdown>
  );
};
