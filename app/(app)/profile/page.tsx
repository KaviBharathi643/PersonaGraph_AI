import * as React from 'react';
import { getServerContainer } from '@/services/container';
import { PageHeader } from '@/components/layout/page-header';
import { Card } from '@/components/ui/card';
import { Avatar } from '@/components/ui/avatar';
import { User, Mail, Calendar } from 'lucide-react';
import { formatDate } from '@/lib/utils/format';

export const metadata = {
  title: 'Profile | PersonaGraph AI',
};

export default async function ProfilePage() {
  const container = getServerContainer();
  const authService = container.getAuthService();
  const profileRepo = container.getProfileRepository();

  const { user } = await authService.getSession();
  const profile = user ? await profileRepo.getById(user.id) : null;

  const fullName = profile?.full_name || (user?.user_metadata?.full_name as string) || 'User';
  const headline = profile?.headline || 'Digital Identity System Participant';
  const email = user?.email || 'N/A';
  const avatarUrl = profile?.avatar_url || (user?.user_metadata?.avatar_url as string) || null;
  const createdAt = profile?.created_at || user?.created_at || new Date().toISOString();

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="User Profile"
        description="View and verify your digital identity account metadata"
      />

      <Card>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 pb-6 border-b border-surface-border">
          <Avatar src={avatarUrl} name={fullName} size="xl" />
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-foreground">{fullName}</h2>
            <p className="text-sm text-brand-300 font-medium">{headline}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-6 text-xs">
          <div className="p-4 rounded-xl bg-surface/50 border border-surface-border flex items-center gap-3">
            <Mail className="w-5 h-5 text-gray-400 shrink-0" />
            <div>
              <span className="text-gray-400 block font-semibold">Email Address</span>
              <span className="text-foreground font-mono text-xs">{email}</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-surface/50 border border-surface-border flex items-center gap-3">
            <Calendar className="w-5 h-5 text-gray-400 shrink-0" />
            <div>
              <span className="text-gray-400 block font-semibold">Member Since</span>
              <span className="text-foreground">{formatDate(createdAt)}</span>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
