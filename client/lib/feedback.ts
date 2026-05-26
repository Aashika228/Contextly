const GENERAL_KEY = "place_general_votes_v1";
const SAFETY_KEY = "place_safety_my_votes_v1";

type VoteType = "like" | "dislike";

function readStore(key: string): Record<string, VoteType> {
  if (typeof window === "undefined") return {};
  const raw = window.localStorage.getItem(key);
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Record<string, VoteType>;
  } catch {
    return {};
  }
}

function writeStore(key: string, store: Record<string, VoteType>) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(store));
}

export function saveGeneralVote(placeId: string, type: VoteType) {
  const store = readStore(GENERAL_KEY);
  store[placeId] = type;
  writeStore(GENERAL_KEY, store);
}

export function getGeneralVote(placeId: string): VoteType | null {
  return readStore(GENERAL_KEY)[placeId] ?? null;
}

export function saveSafetyVote(placeId: string, type: VoteType) {
  const store = readStore(SAFETY_KEY);
  store[placeId] = type;
  writeStore(SAFETY_KEY, store);
}

export function getSafetyVote(placeId: string): VoteType | null {
  return readStore(SAFETY_KEY)[placeId] ?? null;
}
