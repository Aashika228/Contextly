const HISTORY_KEY = "place_view_history_v1";
const HISTORY_CHANGE_EVENT = "place-history-updated";
const MAX_ITEMS = 50;

export interface PlaceViewHistoryItem {
  placeId: string;
  placeName: string;
  viewedAt: string;
  type: "Visit";
}

function readHistory(): PlaceViewHistoryItem[] {
  if (typeof window === "undefined") return [];
  const raw = window.localStorage.getItem(HISTORY_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as PlaceViewHistoryItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeHistory(nextHistory: PlaceViewHistoryItem[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(HISTORY_KEY, JSON.stringify(nextHistory));
  window.dispatchEvent(new CustomEvent(HISTORY_CHANGE_EVENT));
}

export function addPlaceToHistory(placeId: string, placeName: string) {
  const current = readHistory();
  const deduped = current.filter((item) => item.placeId !== placeId);
  const next: PlaceViewHistoryItem[] = [
    {
      placeId,
      placeName,
      viewedAt: new Date().toISOString(),
      type: "Visit" as const,
    },
    ...deduped,
  ].slice(0, MAX_ITEMS);
  writeHistory(next);
}

export function getPlaceHistory() {
  return readHistory();
}

export function onPlaceHistoryChange(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener(HISTORY_CHANGE_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(HISTORY_CHANGE_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}
