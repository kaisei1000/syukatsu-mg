"use client";

import type { User } from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { useEffect } from "react";

import type { Application } from "../domain/application";
import { isTerminalStage } from "../domain/application";
import type { DeadlineNotificationSettings } from "./use-deadline-notifications";
import { firestore } from "../lib/firebase";

export function useUserMetrics(
  user: User | null,
  applications: Application[],
  notificationSettings: DeadlineNotificationSettings,
) {
  useEffect(() => {
    if (!user) return;

    const industryCounts = applications.reduce<Record<string, number>>((counts, application) => {
      const industry = application.industry.trim() || "未設定";
      counts[industry] = (counts[industry] ?? 0) + 1;
      return counts;
    }, {});

    void setDoc(doc(firestore, "userMetrics", user.uid), {
      applicationCount: applications.length,
      activeApplicationCount: applications.filter((application) => !isTerminalStage(application.stage)).length,
      internshipCount: applications.filter((application) => application.applicationType !== "本選考").length,
      industryCounts,
      notificationEnabled: notificationSettings.browserEnabled,
      lastActiveAt: serverTimestamp(),
    }, { merge: true }).catch(() => undefined);
  }, [applications, notificationSettings.browserEnabled, user]);
}
