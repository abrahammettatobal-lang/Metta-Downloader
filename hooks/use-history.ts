"use client";

import { useState, useEffect } from "react";
import type { HistoryItem } from "@/lib/types";

const STORAGE_KEY = "metta_download_history";
const MAX_ITEMS = 50;

export function useHistory() {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Cargar historial al montar el componente
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        setHistory(JSON.parse(stored));
      } catch (e) {
        console.error("Error loading history", e);
      }
    }
    setIsLoaded(true);
  }, []);

  // Guardar historial cuando cambie
  const saveHistory = (newHistory: HistoryItem[]) => {
    setHistory(newHistory);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newHistory));
  };

  const addToHistory = (item: Omit<HistoryItem, "timestamp" | "id">) => {
    const timestamp = Date.now();
    const id = crypto.randomUUID();
    const newItem: HistoryItem = { ...item, id, timestamp };

    // Eliminar duplicados previos del mismo video y formato para que el nuevo aparezca arriba
    const filtered = history.filter(
      (h) => !(h.videoId === item.videoId && h.format === item.format)
    );

    const updated = [newItem, ...filtered].slice(0, MAX_ITEMS);
    saveHistory(updated);
  };

  const removeFromHistory = (id: string) => {
    saveHistory(history.filter((item) => item.id !== id));
  };

  const clearHistory = () => {
    saveHistory([]);
  };

  return {
    history,
    isLoaded,
    addToHistory,
    removeFromHistory,
    clearHistory,
  };
}
