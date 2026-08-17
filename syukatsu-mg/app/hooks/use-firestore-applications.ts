"use client";

import type { User } from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  writeBatch,
} from "firebase/firestore";
import { useCallback, useEffect, useState } from "react";

import type { Application, Stage } from "../domain/application";
import { normalizeApplication } from "../domain/application";
import { firestore } from "../lib/firebase";
import { loadApplications } from "../lib/application-storage";

function applicationsPath(userId: string) {
  return collection(firestore, "users", userId, "applications");
}

function applicationRef(userId: string, applicationId: string) {
  return doc(firestore, "users", userId, "applications", applicationId);
}

async function migrateLocalApplications(userId: string) {
  const localApplications = (loadApplications() ?? [])
    .filter((application) => !application.id.startsWith("sample-"));

  for (let start = 0; start < localApplications.length; start += 400) {
    const batch = writeBatch(firestore);
    localApplications.slice(start, start + 400).forEach((application) => {
      batch.set(applicationRef(userId, application.id), {
        ...application,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  }

  return localApplications.length;
}

export function useFirestoreApplications(user: User | null) {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [migrationCount, setMigrationCount] = useState(0);

  useEffect(() => {
    if (!user) return;

    let active = true;
    let migrationAttempted = false;

    const unsubscribe = onSnapshot(
      applicationsPath(user.uid),
      async (snapshot) => {
        const rows = snapshot.docs
          .map((snapshotDoc) => normalizeApplication({
            ...snapshotDoc.data(),
            id: snapshotDoc.id,
          }))
          .filter((application): application is Application => application !== null);

        if (!snapshot.empty || migrationAttempted) {
          if (active) {
            setApplications(rows);
            setLoading(false);
          }
          return;
        }

        migrationAttempted = true;
        try {
          const imported = await migrateLocalApplications(user.uid);
          if (active) setMigrationCount(imported);
          if (!imported && active) {
            setApplications([]);
            setLoading(false);
          }
        } catch {
          if (active) {
            setError("端末内データの移行に失敗しました。Firestoreの設定を確認してください。");
            setLoading(false);
          }
        }
      },
      () => {
        if (active) {
          setError("データを読み込めませんでした。Firestoreのルールと接続設定を確認してください。");
          setLoading(false);
        }
      },
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [user]);

  const addApplication = useCallback(async (application: Application) => {
    if (!user) throw new Error("Authentication required");
    await setDoc(applicationRef(user.uid, application.id), {
      ...application,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }, [user]);

  const updateApplication = useCallback(async (application: Application) => {
    if (!user) throw new Error("Authentication required");
    await setDoc(applicationRef(user.uid, application.id), {
      ...application,
      updatedAt: serverTimestamp(),
    }, { merge: true });
  }, [user]);

  const removeApplication = useCallback(async (applicationId: string) => {
    if (!user) throw new Error("Authentication required");
    await deleteDoc(applicationRef(user.uid, applicationId));
  }, [user]);

  const updateApplicationStage = useCallback(async (applicationId: string, stage: Stage) => {
    if (!user) throw new Error("Authentication required");
    await setDoc(applicationRef(user.uid, applicationId), {
      stage,
      updatedAt: serverTimestamp(),
    }, { merge: true });
  }, [user]);

  return {
    applications,
    loading,
    error,
    migrationCount,
    addApplication,
    updateApplication,
    removeApplication,
    updateApplicationStage,
  };
}
