import { Place } from "@shared/api";

const STORAGE_KEY = "women_safety_feedback_v1";
const CHANGE_EVENT = "women-safety-feedback-updated";

type FeedbackType = "like" | "dislike";

interface PlaceSafetyFeedback {
  positive: number;
  negative: number;
}

type SafetyFeedbackStore = Record<string, PlaceSafetyFeedback>;

function readStore(): SafetyFeedbackStore {
  if (typeof window === "undefined") return {};
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return {};
  try {
    return JSON.parse(raw) as SafetyFeedbackStore;
  } catch {
    return {};
  }
}

function writeStore(store: SafetyFeedbackStore) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
}

export function submitSafetyFeedback(placeId: string, type: FeedbackType) {
  const store = readStore();
  const current = store[placeId] ?? { positive: 0, negative: 0 };

  if (type === "like") current.positive += 1;
  else current.negative += 1;

  store[placeId] = current;
  writeStore(store);
}

export function getAdjustedSafety(place: Place): {
  safetyScore: number;
  isSafeForWomen: boolean;
  positiveFeedbackCount: number;
  negativeFeedbackCount: number;
} {
  const store = readStore();
  const feedback = store[place.id] ?? { positive: 0, negative: 0 };
  const delta = (feedback.positive - feedback.negative) * 0.35;
  const adjusted = Math.max(1, Math.min(10, Number((place.safetyScore + delta).toFixed(1))));

  return {
    safetyScore: adjusted,
    isSafeForWomen: adjusted >= 7,
    positiveFeedbackCount: feedback.positive,
    negativeFeedbackCount: feedback.negative,
  };
}

export function getWomenSafetyDashboard(places: Place[]) {
  const adjustedPlaces = places.map((place) => {
    const adjusted = getAdjustedSafety(place);
    return {
      ...place,
      ...adjusted,
    };
  });

  const safeCount = adjustedPlaces.filter((place) => place.isSafeForWomen).length;
  const avgSafetyScore =
    adjustedPlaces.length > 0
      ? Number(
          (
            adjustedPlaces.reduce((sum, place) => sum + place.safetyScore, 0) /
            adjustedPlaces.length
          ).toFixed(1),
        )
      : 0;

  const totalSafetyFeedback = adjustedPlaces.reduce(
    (sum, place) => sum + place.positiveFeedbackCount + place.negativeFeedbackCount,
    0,
  );

  return {
    safeCount,
    totalCount: adjustedPlaces.length,
    avgSafetyScore,
    totalSafetyFeedback,
  };
}

export function onWomenSafetyFeedbackChange(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener(CHANGE_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(CHANGE_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}
