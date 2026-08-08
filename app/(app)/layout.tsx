import * as React from 'react';
import { redirect } from 'next/navigation';
import { getServerContainer } from '@/services/container';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';
import { ChatWidget } from '@/components/chat/chat-widget';
import { ROUTES } from '@/lib/constants/routes';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const container = getServerContainer();
  const authService = container.getAuthService();
  const profileRepo = container.getProfileRepository();

  const { user } = await authService.getSession();

  if (!user) {
    redirect(ROUTES.AUTH.LOGIN);
  }

  let profile = null;
  try {
    profile = await profileRepo.getById(user.id);
  } catch (e) {
    // Graceful fallback for layout rendering
  }

  const userData = {
    email: user.email || '',
    fullName: profile?.full_name || (user.user_metadata?.full_name as string) || null,
    avatarUrl: profile?.avatar_url || (user.user_metadata?.avatar_url as string) || null,
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Header user={userData} />
        <main className="flex-1 p-4 sm:p-6 md:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
      <ChatWidget />
    </div>
  );
}
