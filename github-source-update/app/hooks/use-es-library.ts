"use client";

import type { User } from "firebase/auth";
import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { useCallback, useEffect, useRef, useState } from "react";

import { firestore } from "../lib/firebase";

export type EsEntry = {
  id: string;
  title: string;
  content: string;
};

type SaveState = "idle" | "saving" | "saved" | "error";

const DEFAULT_ENTRIES: EsEntry[] = [
  { id: "gakuchika-1", title: "ガクチカ1", content: "" },
  { id: "gakuchika-2", title: "ガクチカ2", content: "" },
  { id: "motivation", title: "志望動機", content: "" },
  { id: "other", title: "その他", content: "" },
];

function normalizeEntries(value: unknown): EsEntry[] {
  if (!Array.isArray(value)) return DEFAULT_ENTRIES;
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const candidate = item as Partial<EsEntry>;
    if (typeof candidate.id !== "string") return [];
    return [{
      id: candidate.id,
      title: typeof candidate.title === "string" ? candidate.title : "無題のES",
      content: typeof candidate.content === "string" ? candidate.content : "",
    }];
  });
}

export function useEsLibrary(user: User | null) {
  const [entries, setEntries] = useState<EsEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [error, setError] = useState("");
  const entriesRef = useRef<EsEntry[]>([]);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSaveRef = useRef(false);

  const updateLocalEntries = useCallback((next: EsEntry[]) => {
    entriesRef.current = next;
    setEntries(next);
  }, []);

  useEffect(() => {
    if (!user) return;

    const libraryRef = doc(firestore, "users", user.uid, "settings", "esLibrary");

    return onSnapshot(libraryRef, async (snapshot) => {
      if (!snapshot.exists()) {
        updateLocalEntries(DEFAULT_ENTRIES);
        try {
          await setDoc(libraryRef, { entries: DEFAULT_ENTRIES, updatedAt: serverTimestamp() });
          setSaveState("saved");
        } catch {
          setError("ES保管庫を作成できませんでした。時間を置いて再度お試しください。");
          setSaveState("error");
        }
      } else if (!pendingSaveRef.current) {
        updateLocalEntries(normalizeEntries(snapshot.data().entries));
      }
      setLoading(false);
    }, () => {
      setError("ESを読み込めませんでした。通信状態を確認してください。");
      setLoading(false);
    });
  }, [updateLocalEntries, user]);

  useEffect(() => () => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
  }, []);

  const persist = useCallback((next: EsEntry[]) => {
    if (!user) return;
    updateLocalEntries(next);
    setSaveState("saving");
    setError("");
    pendingSaveRef.current = true;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      try {
        await setDoc(
          doc(firestore, "users", user.uid, "settings", "esLibrary"),
          { entries: entriesRef.current, updatedAt: serverTimestamp() },
          { merge: true },
        );
        setSaveState("saved");
      } catch {
        setSaveState("error");
        setError("変更を保存できませんでした。通信状態を確認してください。");
      } finally {
        pendingSaveRef.current = false;
      }
    }, 650);
  }, [updateLocalEntries, user]);

  const addEntry = useCallback(() => {
    const nextNumber = entriesRef.current.filter((entry) => entry.title.startsWith("その他")).length + 1;
    persist([
      ...entriesRef.current,
      { id: crypto.randomUUID(), title: `その他${nextNumber}`, content: "" },
    ]);
  }, [persist]);

  const updateEntry = useCallback((id: string, changes: Partial<Pick<EsEntry, "title" | "content">>) => {
    persist(entriesRef.current.map((entry) => entry.id === id ? { ...entry, ...changes } : entry));
  }, [persist]);

  const removeEntry = useCallback((id: string) => {
    persist(entriesRef.current.filter((entry) => entry.id !== id));
  }, [persist]);

  return { entries, loading, saveState, error, addEntry, updateEntry, removeEntry };
}
