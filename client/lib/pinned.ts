import { Place } from "@shared/api";

const PINNED_KEY = "pinned_places_v1";
const PINNED_CHANGE_EVENT = "pinned-places-updated";
const MAX_PINNED = 50;

function readPinned(): Place[] {
  if (typeof window === "undefined") return [];
  const raw = window.localStorage.getItem(PINNED_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writePinned(places: Place[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PINNED_KEY, JSON.stringify(places));
  window.dispatchEvent(new CustomEvent(PINNED_CHANGE_EVENT));
}

export function getPinnedPlaces(): Place[] {
  return readPinned();
}

export function isPlacePinned(placeId: string): boolean {
  return readPinned().some((p) => p.id === placeId);
}

export function pinPlace(place: Place) {
  const current = readPinned();
  if (current.some((p) => p.id === place.id)) return;
  const next = [{ ...place, isPinned: true }, ...current].slice(0, MAX_PINNED);
  writePinned(next);
}

export function unpinPlace(placeId: string) {
  const current = readPinned();
  writePinned(current.filter((p) => p.id !== placeId));
}

export function togglePin(place: Place): boolean {
  if (isPlacePinned(place.id)) {
    unpinPlace(place.id);
    return false;
  }
  pinPlace(place);
  return true;
}

export function onPinnedPlacesChange(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener(PINNED_CHANGE_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(PINNED_CHANGE_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}
