import { Place, UserContext, UserPreferences } from "@shared/api";
import { getAdjustedSafety } from "@/lib/womenSafety";
const FALLBACK_LAT = 19.076;
const FALLBACK_LNG = 72.8777;
let placeCache = new Map<string, Place>();

async function detectIpLocation(): Promise<{ lat: number; lng: number; name?: string } | null> {
  try {
    const response = await fetch("https://ipapi.co/json/");
    if (!response.ok) throw new Error();
    const payload = await response.json();
    return {
      lat: payload.latitude,
      lng: payload.longitude,
      name: [payload.city, payload.region].filter(Boolean).join(", "),
    };
  } catch {
    try {
      const response = await fetch("https://ip-api.com/json/");
      if (!response.ok) return null;
      const payload = await response.json();
      return {
        lat: payload.lat,
        lng: payload.lon,
        name: [payload.city, payload.regionName].filter(Boolean).join(", "),
      };
    } catch {
      return null;
    }
  }
}

export const getRecommendations = async (
  _context: UserContext,
  preferences: UserPreferences
): Promise<Place[]> => {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 30000);
  let response: Response;
  try {
    response = await fetch("/api/recommendations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        lat: _context.location.lat,
        lng: _context.location.lng,
        categories: preferences.categories,
        cuisines: preferences.cuisines,
        costMax: preferences.costMax,
        womenMode: preferences.womenMode,
        mood: preferences.mood,
      }),
    });
  } catch {
    throw new Error("Timed out while fetching nearby places.");
  } finally {
    window.clearTimeout(timer);
  }
  if (!response.ok) {
    throw new Error("Unable to fetch live recommendations");
  }
  const payload = (await response.json()) as { places: Place[] };
  const adjusted = payload.places.map((place) => ({ ...place, ...getAdjustedSafety(place) }));
  placeCache = new Map(adjusted.map((place) => [place.id, place]));
  return adjusted;
};

export const detectContext = async (query?: string): Promise<UserContext> => {
  let lat = FALLBACK_LAT;
  let lng = FALLBACK_LNG;
  let source: UserContext["location"]["source"] = "default";
  let nameHint: string | undefined;

  // If there's a search query that looks like a location (e.g. "London")
  if (query && query.length > 2 && !['cafe', 'restaurant', 'bar', 'park', 'mall', 'event', 'gigs', 'nature'].includes(query.toLowerCase())) {
    try {
      const geoRes = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`);
      if (geoRes.ok) {
        const geoData = await geoRes.json();
        lat = Number(geoData.lat);
        lng = Number(geoData.lon);
        nameHint = geoData.display_name;
        source = "gps"; // Treat search as primary
      }
    } catch (e) {
      console.warn("Geocoding failed:", e);
    }
  }

  // Only use GPS/IP if no valid search query was found
  if (source === "default") {
    const geo = await new Promise<GeolocationPosition | null>((resolve) => {
      if (!navigator.geolocation) {
        resolve(null);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (position) => resolve(position),
        () => resolve(null),
        { enableHighAccuracy: true, timeout: 5000 },
      );
    });

    const ipLocation = geo ? null : await detectIpLocation();
    lat = geo?.coords.latitude ?? ipLocation?.lat ?? FALLBACK_LAT;
    lng = geo?.coords.longitude ?? ipLocation?.lng ?? FALLBACK_LNG;
    source = geo ? "gps" : ipLocation ? "ip" : "default";
    nameHint = ipLocation?.name;
  }

  const response = await fetch(`/api/context?lat=${encodeURIComponent(String(lat))}&lng=${encodeURIComponent(String(lng))}`);
  if (!response.ok) {
    return {
      location: { lat, lng, name: nameHint ?? "Current location", source },
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      weather: "Live weather unavailable",
      intent: "Discovering nearby places in real-time",
    };
  }
  const context = (await response.json()) as UserContext;
  return {
    ...context,
    location: {
      ...context.location,
      name: nameHint ?? context.location.name,
      source,
    },
  };
};

export const getPlaceById = async (placeId: string): Promise<Place | undefined> => {
  const cached = placeCache.get(placeId);
  if (cached) return cached;
  return undefined;
};
