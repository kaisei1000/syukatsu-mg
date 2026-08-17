"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { ApplicationBoard } from "../components/application-board";
import { useDeadlineNotifications } from "../hooks/use-deadline-notifications";
import { useFirestoreApplications } from "../hooks/use-firestore-applications";
import { useUserMetrics } from "../hooks/use-user-metrics";
import { isAdminEmail } from "../lib/admin";
import { useAuth } from "../providers/auth-provider";

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading, signOutUser } = useAuth();
  const storage = useFirestoreApplications(user);
  const notifications = useDeadlineNotifications(user, storage.applications);
  useUserMetrics(user, storage.applications, notifications.settings);

  useEffect(() => {
    if (!authLoading && !user) router.replace("/login?next=/dashboard");
  }, [authLoading, router, user]);

  if (authLoading || !user) {
    return (
      <main className="auth-loading" aria-live="polite">
        <span className="spinner" />
        ログイン状態を確認しています
      </main>
    );
  }

  return (
    <ApplicationBoard
      applications={storage.applications}
      loading={storage.loading}
      error={storage.error}
      migrationCount={storage.migrationCount}
      userLabel={user.displayName || user.email || "ログイン中"}
      onSignOut={async () => {
        await signOutUser();
        router.replace("/");
      }}
      onAdd={storage.addApplication}
      onUpdate={storage.updateApplication}
      onDelete={storage.removeApplication}
      onStageChange={storage.updateApplicationStage}
      notificationSettings={notifications.settings}
      notificationPermission={notifications.permission}
      dueSoon={notifications.dueSoon}
      onEnableNotifications={notifications.enableBrowserNotifications}
      onDisableNotifications={notifications.disableBrowserNotifications}
      isAdmin={isAdminEmail(user.email)}
    />
  );
}
