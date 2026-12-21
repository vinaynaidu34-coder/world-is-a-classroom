import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";

import { STORAGE_KEY, appDataSchema, createEmptyData, type AppData } from "@/lib/expedition-schema";

type DataUpdater = (current: AppData) => AppData;

type ExpeditionStore = {
  data: AppData;
  hydrated: boolean;
  storageError: string | null;
  updateData: (updater: DataUpdater) => void;
  replaceData: (data: AppData) => void;
  resetData: () => void;
};

const StoreContext = createContext<ExpeditionStore | null>(null);

export function ExpeditionProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(createEmptyData);
  const [hydrated, setHydrated] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = appDataSchema.safeParse(JSON.parse(stored));
        if (parsed.success) {
          setData(parsed.data);
        } else {
          setStorageError(
            "Your saved notebook could not be read. It has not been overwritten. Import a valid backup or make an edit to start fresh.",
          );
        }
      }
    } catch {
      setStorageError(
        "Browser storage is unavailable or unreadable. Changes may last only for this tab; export a backup before closing it.",
      );
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated || storageError) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      setStorageError(
        "This browser could not save your latest change. Free storage space or export a backup before closing this tab.",
      );
    }
  }, [data, hydrated, storageError]);

  const updateData = useCallback((updater: DataUpdater) => {
    setStorageError(null);
    setData((current) => updater(current));
  }, []);

  const replaceData = useCallback((nextData: AppData) => {
    setStorageError(null);
    setData(nextData);
  }, []);

  const resetData = useCallback(() => {
    setStorageError(null);
    setData(createEmptyData());
    toast.success("Local notebook reset", {
      description: "All locally stored records were removed.",
    });
  }, []);

  const value = useMemo(
    () => ({ data, hydrated, storageError, updateData, replaceData, resetData }),
    [data, hydrated, storageError, updateData, replaceData, resetData],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useExpeditionStore() {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useExpeditionStore must be used inside ExpeditionProvider");
  return store;
}