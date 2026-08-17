"use client";

import { useEffect, useState } from "react";
import type { Dispatch, SetStateAction } from "react";

import type { Application } from "../domain/application";
import { createSampleApplications } from "../domain/application";
import { loadApplications, saveApplications } from "../lib/application-storage";

type ApplicationStorage = {
  applications: Application[];
  setApplications: Dispatch<SetStateAction<Application[]>>;
};

export function useApplicationStorage(): ApplicationStorage {
  const [applications, setApplications] = useState<Application[]>(createSampleApplications);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const loadTimer = window.setTimeout(() => {
      try {
        const saved = loadApplications();
        if (saved) setApplications(saved);
      } catch {
        // Corrupt local data falls back to the safe sample set.
      }
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(loadTimer);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveApplications(applications);
  }, [applications, hydrated]);

  return { applications, setApplications };
}
