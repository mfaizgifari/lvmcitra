import { createClient } from '@/lib/supabase/server';
import { DashboardSidebar } from '@/components/dashboard/sidebar';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  // ponytail: auth guard removed — middleware already protects this route
  const { data: { user } } = await supabase.auth.getUser();

  // Get user profile
  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, role')
    .eq('id', user!.id)
    .single();

  const userName = profile?.full_name || user!.user_metadata?.full_name || 'Staff';
  const userRole = profile?.role || 'STAFF';

  return (
    <div className="min-h-screen flex bg-slate-50">
      <DashboardSidebar userName={userName} userRole={userRole} />
      <main className="flex-1 lg:ml-64">
        {/* ponytail: added pt-20 on mobile to clear the fixed top bar */}
        <div className="p-4 sm:p-6 lg:p-8 pt-20 lg:pt-8">
          {children}
        </div>
      </main>
    </div>
  );
}
