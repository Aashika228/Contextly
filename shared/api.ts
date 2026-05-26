/**
 * Shared code between client and server
 * Useful to share types between client and server
 * and/or small pure JS functions that can be used on both client and server
 */

/**
 * Example response type for /api/demo
 */
export interface DemoResponse {
  message: string;
}

export interface Place {
  id: string;
  name: string;
  category: "restaurant" | "cafe" | "park" | "bar" | "mall" | "event" | "gigs" | "nature";
  rating: number;
  reviewsCount: number;
  safetyScore: number; // 1-10
  costLevel: 1 | 2 | 3 | 4; // $ to $$$$
  distance: string; // "0.5km"
  distanceKm?: number;
  lat?: number;
  lng?: number;
  tags: string[];
  cuisines?: string[];
  imageUrl: string;
  explanation: string; // ML generated explanation
  isSafeForWomen: boolean;
  safetyFactors?: string[];
  isPinned?: boolean;
  events?: Event[];
  source?: "osm" | "google" | "hybrid";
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
    source?: "gps" | "ip" | "default";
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
  mood?: "chill" | "social" | "romantic" | "adventurous" | "work" | "family" | "party";
  history: string[]; // place IDs
}

export interface RecommendationResponse {
  places: Place[];
  context: UserContext;
}

export interface RecommendationQuery {
  lat: number;
  lng: number;
  categories: string[];
  costMax: number;
  womenMode: boolean;
  cuisines?: string[];
  mood?: UserPreferences["mood"];
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ChatRequest {
  messages: ChatMessage[];
  context?: UserContext;
}

export interface ChatAction {
  type: "search" | "filter";
  categories?: string[];
  mood?: UserPreferences["mood"];
  query?: string;
}

export interface ChatResponse {
  reply: string;
  action?: ChatAction;
}

export interface LiveEvent {
  id: string;
  title: string;
  category: "concert" | "sports" | "festival" | "theatre" | "arts" | "community" | "food" | "other";
  date: string; // YYYY-MM-DD
  time: string; // HH:MM or "TBD"
  venueName: string;
  venueAddress: string;
  description: string;
  imageUrl: string;
  price: string; // "Free" | "₹200 – ₹500" | "Check website"
  ticketUrl?: string;
  source: "rapidapi" | "ticketmaster" | "generated";
}
