/**
 * Shared code between client and server
 * Useful to share types between client and server
 * and/or small pure JS functions that can be used on both client and server
 */

/**
 * Example response type for /api/demo
 */
export interface Place {
  id: string;
  name: string;
  category: "restaurant" | "cafe" | "park" | "bar" | "mall" | "event";
  rating: number;
  reviewsCount: number;
  safetyScore: number; // 1-10
  costLevel: 1 | 2 | 3 | 4; // $ to $$$$
  distance: string; // "0.5km"
  tags: string[];
  cuisines?: string[];
  imageUrl: string;
  explanation: string; // ML generated explanation
  isSafeForWomen: boolean;
  isPinned?: boolean;
  events?: Event[];
}

export interface Event {
  id: string;
  title: string;
  type: "marathon" | "pottery" | "concert" | "workshop";
  date: string;
  location: string;
}

export interface UserContext {
  location: {
    lat: number;
    lng: number;
    name: string;
  };
  time: string;
  weather: string;
  intent: string; // Predicted intent: "Looking for a quiet place to work", "Wants to party", etc.
}

export interface UserPreferences {
  categories: string[];
  cuisines: string[];
  costMax: number;
  womenMode: boolean;
  history: string[]; // place IDs
}

export interface RecommendationResponse {
  places: Place[];
  context: UserContext;
}
