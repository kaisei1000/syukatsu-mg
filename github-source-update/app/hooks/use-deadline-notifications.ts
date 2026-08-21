"use client";

import type { User } from "firebase/auth";
import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { useCallback, useEffect, useMemo, useState } from "react";

import type { Application } from "../domain/application";
import { daysUntil, isTerminalStage } from "../domain/application";
import { firestore } from "../lib/firebase";

export type DeadlineNotificationSettings = {
  browserEnabled: boolean;
  leadDays: number[];
};

const DEFAULT_SETTINGS: DeadlineNotificationSettings = {
  browserEnabled: false,
  leadDays: [7, 3, 1, 0],
};

function settingsRef(userId: string) {
  return doc(firestore, "users", userId, "settings", "deadlineNotifications");
}

function notificationPermission() {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  return Notification.permission;
}

export function useDeadlineNotifications(user: User | null, applications: Application[]) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [permission, setPermission] = useState<string>(() => notificationPermission());

  useEffect(() => {
    if (!user) return;
    return onSnapshot(
      settingsRef(user.uid),
      (snapshot) => {
        if (!snapshot.exists()) return;
        const value = snapshot.data();
        setSettings({
          browserEnabled: value.browserEnabled === true,
          leadDays: Array.isArray(value.leadDays)
            ? value.leadDays.filter((day): day is number => typeof day === "number")
            : DEFAULT_SETTINGS.leadDays,
        });
      },
      () => undefined,
    );
  }, [user]);

  const dueSoon = useMemo(() => applications
    .filter((application) => application.nextDate && !isTerminalStage(application.stage))
    .map((application) => ({ application, days: daysUntil(application.nextDate) }))
    .filter(({ days }) => days >= 0 && days <= 7)
    .sort((a, b) => a.days - b.days), [applications]);

  const saveSettings = useCallback(async (next: DeadlineNotificationSettings) => {
    if (!user) return;
    await setDoc(settingsRef(user.uid), {
      ...next,
      updatedAt: serverTimestamp(),
    }, { merge: true });
    setSettings(next);
  }, [user]);

  const enableBrowserNotifications = useCallback(async () => {
    if (!("Notification" in window)) {
      setPermission("unsupported");
      return false;
    }
    const nextPermission = await Notification.requestPermission();
    setPermission(nextPermission);
    if (nextPermission !== "granted") return false;
    await saveSettings({ ...settings, browserEnabled: true });
    return true;
  }, [saveSettings, settings]);

  const disableBrowserNotifications = useCallback(async () => {
    await saveSettings({ ...settings, browserEnabled: false });
  }, [saveSettings, settings]);

  useEffect(() => {
    if (!user || !settings.browserEnabled || permission !== "granted") return;
    const userId = user.uid;

    function notifyDeadlines() {
      dueSoon
        .filter(({ days }) => settings.leadDays.includes(days))
        .forEach(({ application, days }) => {
          const today = new Date().toISOString().slice(0, 10);
          const sentKey = `deadline-notified:${userId}:${today}:${application.id}:${days}`;
          if (window.localStorage.getItem(sentKey)) return;

          const title = days === 0
            ? `${application.name}の締切は今日です`
            : `${application.name}の締切まであと${days}日`;
          const notification = new Notification(title, {
            body: application.nextAction || `${application.applicationType}・${application.stage}`,
            tag: sentKey,
          });
          notification.onclick = () => window.focus();
          window.localStorage.setItem(sentKey, "1");
        });
    }

    notifyDeadlines();
    const timer = window.setInterval(notifyDeadlines, 60_000);
    return () => window.clearInterval(timer);
  }, [dueSoon, permission, settings, user]);

  return {
    settings,
    permission,
    dueSoon,
    enableBrowserNotifications,
    disableBrowserNotifications,
  };
}
