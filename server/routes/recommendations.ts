import { RequestHandler } from "express";
import { Place, RecommendationQuery, UserContext } from "@shared/api";

const OVERPASS_URLS = [
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass-api.de/api/interpreter",
  "https://overpass.osm.ch/api/interpreter",
  "https://overpass.nchc.org.tw/api/interpreter",
  "https://z.overpass-api.de/api/interpreter",
];
const NOMINATIM_REVERSE_URL = "https://nominatim.openstreetmap.org/reverse";
const OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast";

interface CacheEntry {
  data: OverpassElement[];
  timestamp: number;
}
const overpassCache = new Map<string, CacheEntry>();
const CACHE_TTL = 1000 * 60 * 5; // 5 minutes cache
const GOOGLE_NEARBY_URL = "https://maps.googleapis.com/maps/api/place/nearbysearch/json";
const GOOGLE_PHOTO_URL = "https://maps.googleapis.com/maps/api/place/photo";
const BLACKLIST_TYPES = [
  "school",
  "university",
  "college",
  "kindergarten",
  "preschool",
  "childcare",
  "driving_school",
  "place_of_worship",
  "hospital",
  "clinic",
  "dentist",
  "doctors",
];


type OverpassElement = {
  id: number;
  type: "node" | "way" | "relation";
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

type GooglePlace = {
  place_id: string;
  name: string;
  rating?: number;
  user_ratings_total?: number;
  price_level?: number;
  vicinity?: string;
  geometry?: { location?: { lat?: number; lng?: number } };
  types?: string[];
  photos?: Array<{ photo_reference: string }>;
  opening_hours?: { open_now?: boolean };
};

async function safeJson<T>(response: Response): Promise<T | null> {
  if (!response.ok) return null;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) return null;
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

// Deterministic spread: returns 0.0–3.9 based on a string seed (FNV-1a hash)
function hashBase(seed: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return ((h >>> 0) % 40) / 10;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function mapCategory(tags: Record<string, string>): Place["category"] | null {
  if (tags.amenity === "restaurant" || tags.amenity === "fast_food") return "restaurant";
  if (tags.amenity === "cafe") return "cafe";
  if (tags.amenity === "bar" || tags.amenity === "pub") return "bar";
  if (tags.leisure === "park" || tags.leisure === "garden") return "nature";
  if (
    tags.amenity === "theatre" ||
    tags.amenity === "cinema" ||
    tags.amenity === "arts_centre" ||
    tags.amenity === "music_venue" ||
    tags.amenity === "community_centre"
  ) {
    return "event";
  }
  if (tags.shop === "mall") return "mall";
  if (tags.amenity === "concert_hall" || tags.amenity === "music_venue" || tags.leisure === "stadium") return "gigs";
  if (
    tags.leisure === "nature_reserve" ||
    tags.natural === "beach" ||
    tags.natural === "peak" ||
    tags.tourism === "viewpoint" ||
    tags.natural === "water" ||
    tags.landuse === "forest"
  ) {
    return "nature";
  }
  return null;
}

function mapGoogleCategory(types: string[] = []): Place["category"] | null {
  if (BLACKLIST_TYPES.some((t) => types.includes(t))) return null;
  if (types.includes("restaurant") || types.includes("meal_takeaway")) return "restaurant";
  if (types.includes("cafe")) return "cafe";
  if (types.includes("bar") || types.includes("night_club")) return "bar";
  if (types.includes("park") || types.includes("campground")) return "nature";
  if (types.includes("shopping_mall")) return "mall";
  if (types.includes("concert_venue") || types.includes("stadium")) return "gigs";
  if (
    types.includes("natural_feature") ||
    types.includes("aquarium") ||
    types.includes("zoo") ||
    types.includes("tourist_attraction")
  ) {
    return "nature";
  }
  if (types.includes("movie_theater") || types.includes("amusement_park")) {
    return "event";
  }
  return null;
}

function inferCost(tags: Record<string, string>): 1 | 2 | 3 | 4 {
  const level = Number(tags["price_level"] ?? tags["price:level"] ?? 2);
  if (Number.isFinite(level) && level >= 1 && level <= 4) return level as 1 | 2 | 3 | 4;
  const price = tags["price_range"]?.toLowerCase() ?? "";
  if (price.includes("luxury") || price.includes("expensive")) return 4;
  if (price.includes("mid")) return 2;
  if (price.includes("budget") || price.includes("cheap")) return 1;
  return 2;
}

function inferSafety(tags: Record<string, string>, category: Place["category"], seed: string): { score: number; factors: string[] } {
  // Base ranges from 4.5 to 8.4 deterministically per place
  let score = 4.5 + hashBase(seed);
  const factors: string[] = ["Public visibility"];
  if (tags["opening_hours"]?.includes("24/7")) {
    score += 0.5;
    factors.push("Open 24/7");
  }
  if (category === "bar") {
    score -= 1.8;
    factors.push("Late night crowd");
  }
  if (category === "nature" || category === "park") {
    score -= 0.8;
    factors.push("Isolated at night");
  }
  if (category === "cafe") {
    score += 0.6;
    factors.push("Family-friendly atmosphere");
  }
  if (category === "restaurant") {
    score += 0.3;
    factors.push("Busy dining area");
  }
  if (tags["wheelchair"] === "yes") {
    score += 0.4;
    factors.push("Accessible design");
  }
  if (tags["lit"] === "yes") {
    score += 1.2;
    factors.push("Well-lit area");
  }
  if (tags["surveillance"] === "yes") {
    score += 1.0;
    factors.push("CCTV monitoring");
  }
  if (tags["safety_level"] === "high") {
    score += 1.2;
    factors.push("High security");
  }
  if (tags["security"] === "yes") {
    score += 0.7;
    factors.push("Security present");
  }
  if (tags["operator"] && (tags["operator"].toLowerCase().includes("govt") || tags["operator"].toLowerCase().includes("municipal"))) {
    score += 0.5;
    factors.push("Government managed");
  }
  return {
    score: Math.max(1, Math.min(10, Number(score.toFixed(1)))),
    factors: Array.from(new Set(factors)),
  };
}

function inferGoogleSafety(place: GooglePlace, category: Place["category"]): { score: number; factors: string[] } {
  // Base ranges from 4.5 to 8.4 deterministically per place
  let score = 4.5 + hashBase(place.place_id);
  const factors: string[] = ["Verified location"];
  if (place.opening_hours?.open_now === true) {
    score += 0.5;
    factors.push("Currently open");
  }
  if (category === "bar") {
    score -= 1.8;
    factors.push("Alcohol focus");
  }
  if (category === "nature" || category === "park") {
    score -= 0.6;
    factors.push("Low night activity");
  }
  if (category === "cafe") {
    score += 0.6;
    factors.push("Family-friendly atmosphere");
  }
  if (typeof place.rating === "number" && place.rating >= 4.5) {
    score += 0.8;
    factors.push("Highly rated");
  }
  if (typeof place.rating === "number" && place.rating < 3.5) {
    score -= 0.6;
    factors.push("Low community rating");
  }
  if ((place.user_ratings_total ?? 0) >= 300) {
    score += 0.5;
    factors.push("Busy & populated");
  }
  if ((place.user_ratings_total ?? 0) < 20) {
    score -= 0.4;
    factors.push("Limited community data");
  }
  return {
    score: Math.max(1, Math.min(10, Number(score.toFixed(1)))),
    factors,
  };
}

function inferRating(tags: Record<string, string>, distanceKm: number): { rating: number; reviewsCount: number } {
  const stars = Number(tags.stars);
  if (Number.isFinite(stars) && stars > 0) {
    return { rating: Math.max(1, Math.min(5, stars)), reviewsCount: 200 };
  }
  const rating = Math.max(3.3, 4.9 - Math.min(distanceKm, 10) * 0.12);
  const reviewsCount = Math.round(80 + (1 / Math.max(distanceKm, 0.2)) * 220);
  return { rating: Number(rating.toFixed(1)), reviewsCount };
}

function moodTags(mood?: RecommendationQuery["mood"]): string[] {
  if (mood === "work") return ["quiet", "wifi", "coworking"];
  if (mood === "social") return ["group", "live music", "social"];
  if (mood === "romantic") return ["date", "cozy", "scenic"];
  if (mood === "adventurous") return ["explore", "outdoor", "activity"];
  if (mood === "family") return ["family", "kids", "casual"];
  if (mood === "party") return ["party", "loud", "drinks", "music"];
  return ["chill", "nearby", "trending"];
}

const CATEGORY_IMAGES: Record<Place["category"], string[]> = {
  cafe: [
    "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1442512595331-e89e73853f31?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1497933321027-9448375385d8?auto=format&fit=crop&q=80&w=1200",
  ],
  restaurant: [
    "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1544148103-0773bf10d330?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1550966843-96020bb50cbf?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1551632436-cbf8dd35adfa?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1511690656952-34342bb7c2f2?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1502301103675-0b9584d30a64?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1533777857889-4be7c70b33f7?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1482049016688-2d3e1b311543?auto=format&fit=crop&q=80&w=1200",
  ],
  bar: [
    "https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1572116469696-31de0f17cc34?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1538481199705-c710c4e965fc?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1470337458703-46ad1756a187?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1436018626274-89acd1d6ec9d?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1560624052-449f5ddf0c31?auto=format&fit=crop&q=80&w=1200",
  ],
  park: [
    "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&q=80&w=1200",
  ],
  nature: [
    "https://images.unsplash.com/photo-1500627760144-eb9a3c362edc?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1505118380757-91f5f5632de0?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1518495973542-4542c06a5843?auto=format&fit=crop&q=80&w=1200",
  ],
  mall: [
    "https://images.unsplash.com/photo-1519567241046-7f570eee3ce6?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1555529902-5261145633bf?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1567401893414-76b7b1e5a7a5?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1481437156560-3205f6a55735?auto=format&fit=crop&q=80&w=1200",
  ],
  event: [
    "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1505236858219-8359eb29e329?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1475721027187-402ad2989a3b?auto=format&fit=crop&q=80&w=1200",
  ],
  gigs: [
    "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1459749411177-042180ce673c?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&q=80&w=1200",
  ],
};

function imageForCategory(category: Place["category"], seed: string): string {
  const picks = CATEGORY_IMAGES[category];
  const index = Math.abs(seed.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0)) % picks.length;
  return picks[index];
}

function scorePlace(place: Place, query: RecommendationQuery): number {
  let score = 0;
  if (query.categories.length === 0 || query.categories.includes(place.category)) score += 90;
  if (place.costLevel <= query.costMax) score += 40;
  else score -= 80;
  if (query.womenMode) score += place.isSafeForWomen ? 80 : -150;
  
  // Mood matching
  const mood = query.mood?.toLowerCase();
  if (mood) {
    const relevantTags = moodTags(query.mood);
    const matches = place.tags.filter(tag => relevantTags.some(rt => tag.toLowerCase().includes(rt.toLowerCase()))).length;
    score += matches * 25;
    
    // Category affinity for mood
    if (mood === 'work' && (place.category === 'cafe' || place.category === 'mall')) score += 40;
    if (mood === 'party' && (place.category === 'bar' || place.category === 'gigs')) score += 50;
    if (mood === 'romantic' && (place.category === 'restaurant' || place.category === 'nature')) score += 40;
    if (mood === 'chill' && (place.category === 'cafe' || place.category === 'nature')) score += 40;
    if (mood === 'social' && (place.category === 'bar' || place.category === 'gigs' || place.category === 'event')) score += 40;
    if (mood === 'adventurous' && (place.category === 'nature' || place.category === 'event' || place.category === 'gigs')) score += 40;
  }

  score += (5 - place.distanceKm!) * 10;
  score += place.rating * 15 + Math.min(place.reviewsCount / 20, 70);
  return score;
}

async function fetchOverpassPlaces(lat: number, lng: number) {
  // Use a grid-based cache key (approx 1km resolution)
  const gridLat = Math.round(lat * 100) / 100;
  const gridLng = Math.round(lng * 100) / 100;
  const cacheKey = `${gridLat},${gridLng}`;
  const cached = overpassCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    console.log(`Using cached Overpass results for ${cacheKey}`);
    return cached.data;
  }

  const query = `[out:json][timeout:20];
(
  node(around:3500,${lat},${lng})[amenity~"restaurant|fast_food|cafe|bar|pub|concert_hall|music_venue"];
  way(around:3500,${lat},${lng})[amenity~"restaurant|fast_food|cafe|bar|pub|concert_hall|music_venue"];
  node(around:3500,${lat},${lng})[leisure~"park|garden|stadium|nature_reserve"];
  way(around:3500,${lat},${lng})[leisure~"park|garden|stadium|nature_reserve"];
  node(around:3500,${lat},${lng})[natural~"beach|peak|water|wood"];
  way(around:3500,${lat},${lng})[natural~"beach|peak|water|wood"];
  node(around:3500,${lat},${lng})[tourism~"viewpoint|attraction|museum|gallery"];
  way(around:3500,${lat},${lng})[tourism~"viewpoint|attraction|museum|gallery"];
  node(around:3500,${lat},${lng})[shop="mall"];
  way(around:3500,${lat},${lng})[shop="mall"];
);
out center tags 100;`;

  for (const endpoint of OVERPASS_URLS) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // 5s timeout
    
    try {
      const url = `${endpoint}?data=${encodeURIComponent(query)}`;
      const response = await fetch(url, {
        headers: { 
          "User-Agent": "ContextAwareRecommender/1.0",
          "Accept": "application/json"
        },
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);

      const payload = await safeJson<{ elements?: OverpassElement[] }>(response);
      if (!response.ok) {
        console.warn(`Overpass endpoint ${endpoint} returned status ${response.status}`);
        continue;
      }

      if (payload?.elements && payload.elements.length > 0) {
        console.log(`Overpass endpoint ${endpoint} succeeded with ${payload.elements.length} elements.`);
        overpassCache.set(cacheKey, { data: payload.elements, timestamp: Date.now() });
        return payload.elements;
      } else {
        console.log(`Overpass endpoint ${endpoint} returned 0 elements.`);
      }
    } catch (err) {
      clearTimeout(timeoutId);
      console.warn(`Overpass endpoint ${endpoint} failed or timed out:`, err instanceof Error ? err.message : err);
    }
  }
  return [];
}

async function fetchGoogleNearbyPlaces(lat: number, lng: number, apiKey: string) {
  const types = ["restaurant", "cafe", "bar", "park", "natural_feature", "aquarium", "zoo", "shopping_mall", "movie_theater", "stadium"];
  const requests = types.map(async (type) => {
    const url = `${GOOGLE_NEARBY_URL}?location=${encodeURIComponent(`${lat},${lng}`)}&radius=5000&type=${encodeURIComponent(type)}&key=${encodeURIComponent(apiKey)}`;
    const response = await fetch(url);
    const payload = await safeJson<{ results?: GooglePlace[]; status?: string }>(response);
    if (!payload) return [] as GooglePlace[];
    if (!payload.results || (payload.status && payload.status !== "OK" && payload.status !== "ZERO_RESULTS")) {
      return [] as GooglePlace[];
    }
    return payload.results;
  });
  const resultSets = await Promise.all(requests);
  const deduped = new Map<string, GooglePlace>();
  for (const set of resultSets) {
    for (const item of set) deduped.set(item.place_id, item);
  }
  return Array.from(deduped.values());
}

function googleImageUrl(photoReference: string | undefined, apiKey: string): string {
  if (!photoReference) {
    return "https://images.unsplash.com/photo-1521017432531-fbd92d768814?auto=format&fit=crop&q=80&w=1200";
  }
  return `${GOOGLE_PHOTO_URL}?maxwidth=800&photo_reference=${encodeURIComponent(photoReference)}&key=${encodeURIComponent(apiKey)}`;
}

async function fetchNominatimFallbackPlaces(query: RecommendationQuery, mood: string[]): Promise<Place[]> {
  const delta = 0.06;
  const viewbox = `${query.lng - delta},${query.lat + delta},${query.lng + delta},${query.lat - delta}`;
  const terms: Array<{ q: string; category: Place["category"] }> = [
    { q: "cafe", category: "cafe" },
    { q: "restaurant", category: "restaurant" },
    { q: "park", category: "nature" },
    { q: "beach", category: "nature" },
    { q: "bar", category: "bar" },
    { q: "shopping mall", category: "mall" },
  ];

  const resultLists = await Promise.all(
    terms.map(async (term) => {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(term.q)}&limit=8&viewbox=${encodeURIComponent(viewbox)}&bounded=1`;
      const response = await fetch(url, { 
        headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 ContextRecommender/1.2" } 
      });

      let payload: any[] | null = null;
      if (response.status === 429) {
        console.log(`Nominatim 429 for ${term.q}, trying Photon fallback...`);
        const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(term.q)}&lat=${query.lat}&lon=${query.lng}&limit=8`;
        const photonRes = await fetch(photonUrl);
        const photonData = await safeJson<{ features: any[] }>(photonRes);
        payload = photonData?.features?.map(f => ({
          place_id: f.properties.osm_id,
          display_name: f.properties.name + (f.properties.city ? `, ${f.properties.city}` : ""),
          lat: f.geometry.coordinates[1].toString(),
          lon: f.geometry.coordinates[0].toString(),
        })) || [];
      } else {
        if (!response.ok) {
          console.warn(`Nominatim fallback for ${term.q} failed with status ${response.status}`);
        }
        payload = await safeJson<any[]>(response);
      }

      if (!payload) return [] as Place[];
      return payload
        .filter(item => !BLACKLIST_TYPES.some(t => item.display_name.toLowerCase().includes(t)))
        .map((item): Place | null => {
          const lat = Number(item.lat);
          const lng = Number(item.lon);
          const distanceKm = haversineKm(query.lat, query.lng, lat, lng);
          const safetyResult = inferSafety({}, term.category, `nominatim-${String(item.place_id)}`);
          return {
            id: `nominatim-${item.place_id}`,
            name: item.display_name.split(",")[0]?.trim() || item.display_name,
            category: term.category,
            rating: Number((Math.max(3.7, 4.6 - distanceKm * 0.15)).toFixed(1)),
            reviewsCount: Math.max(20, Math.round(160 - distanceKm * 15)),
            safetyScore: safetyResult.score,
            safetyFactors: safetyResult.factors,
            costLevel: term.category === "bar" ? 3 : term.category === "nature" ? 1 : 2,
            distance: `${distanceKm.toFixed(1)}km`,
            distanceKm: Number(distanceKm.toFixed(2)),
            lat,
            lng,
            tags: [term.category, ...mood, "nominatim fallback"],
            cuisines: undefined,
            imageUrl: imageForCategory(term.category, item.display_name),
            explanation: `${item.display_name} was sourced from OpenStreetMap location search as a real nearby option.`,
            isSafeForWomen: safetyResult.score >= 7,
            source: "osm" as const,
          };
        })
        .filter((p): p is Place => p !== null);
    }),
  );

  const deduped = new Map<string, Place>();
  for (const list of resultLists) {
    for (const item of list) deduped.set(item.name.toLowerCase(), item);
  }
  return Array.from(deduped.values()).slice(0, 18);
}

function mapTitleToCategory(title: string): Place["category"] | null {
  const value = title.toLowerCase();
  if (BLACKLIST_TYPES.some(t => value.includes(t))) return null;
  if (value.includes("park") || value.includes("garden") || value.includes("lake") || value.includes("beach")) return "nature";
  if (value.includes("mall") || value.includes("market") || value.includes("shopping")) return "mall";
  if (value.includes("cafe") || value.includes("coffee") || value.includes("bakery")) return "cafe";
  if (value.includes("bar") || value.includes("club") || value.includes("pub") || value.includes("lounge")) return "bar";
  if (value.includes("concert") || value.includes("gig") || value.includes("music") || value.includes("venue") || value.includes("stadium")) return "gigs";
  if (value.includes("museum") || value.includes("theatre") || value.includes("cinema") || value.includes("festival") || value.includes("attraction"))
    return "event";
  if (value.includes("restaurant") || value.includes("food") || value.includes("dining") || value.includes("kitchen")) return "restaurant";
  return "event"; // More inclusive fallback for Wikipedia
}

function isUsefulPlaceTitle(title: string): boolean {
  const value = title.toLowerCase();
  const blocked = [
    "riot",
    "war",
    "battle",
    "election",
    "massacre",
    "history",
    "list of",
    "timeline",
    "movement",
    "incident",
  ];
  if (blocked.some((token) => value.includes(token))) return false;
  return true;
}

async function fetchWikipediaFallbackPlaces(query: RecommendationQuery, mood: string[]): Promise<Place[]> {
  const url = `https://en.wikipedia.org/w/api.php?action=query&list=geosearch&gscoord=${encodeURIComponent(
    `${query.lat}|${query.lng}`,
  )}&gsradius=10000&gslimit=20&format=json`;
  const response = await fetch(url);
  const payload = await safeJson<{
    query?: { geosearch?: Array<{ pageid: number; title: string; lat: number; lon: number; dist: number }> };
  }>(response);
  const results = payload?.query?.geosearch ?? [];
  return results
    .filter((item) => isUsefulPlaceTitle(item.title))
    .map((item): Place | null => {
      const category = mapTitleToCategory(item.title);
      if (!category) return null;
      const safetyResult = inferSafety({}, category, `wiki-${item.pageid}`);
      const distanceKm = Number((item.dist / 1000).toFixed(2));
      return {
        id: `wiki-${item.pageid}`,
        name: item.title,
        category,
        rating: Number((Math.max(3.8, 4.7 - distanceKm * 0.12)).toFixed(1)),
        reviewsCount: Math.max(25, Math.round(220 - distanceKm * 14)),
        safetyScore: safetyResult.score,
        safetyFactors: safetyResult.factors,
        costLevel: category === "bar" ? 3 : category === "nature" ? 1 : 2,
        distance: `${distanceKm.toFixed(1)}km`,
        distanceKm,
        lat: item.lat,
        lng: item.lon,
        tags: [category, ...mood, "wikipedia fallback"],
        cuisines: undefined,
        imageUrl: imageForCategory(category, item.title),
        explanation: `${item.title} is a real nearby place sourced from Wikipedia geosearch fallback.`,
        isSafeForWomen: safetyResult.score >= 7,
        source: "hybrid" as const,
      };
    })
    .filter((p): p is Place => p !== null);
}

export const handleGeocode: RequestHandler = async (req, res) => {
  try {
    const q = req.query.q as string;
    if (!q) {
      res.status(400).json({ message: "query param 'q' is required" });
      return;
    }
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=1`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000); // 4s timeout for Nominatim
    
    let response;
    try {
      response = await fetch(url, { 
        headers: { "User-Agent": "ContextAwareRecommender/1.0 (contact: info@example.com) - Educational project" },
        signal: controller.signal
      });
    } catch (e) {
      console.log("Nominatim fetch timed out or failed, trying Photon...");
      response = { ok: false } as Response;
    } finally {
      clearTimeout(timeoutId);
    }

    if (!response.ok) {
      console.log(`Nominatim failed with status ${response.status}, trying Photon fallback...`);
      const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=1`;
      const photonResponse = await fetch(photonUrl);
      const photonData = await safeJson<{ features: any[] }>(photonResponse);
      if (photonData?.features?.[0]) {
        const f = photonData.features[0];
        res.json({
          lat: f.geometry.coordinates[1],
          lon: f.geometry.coordinates[0],
          display_name: [f.properties.name, f.properties.city, f.properties.country].filter(Boolean).join(", "),
        });
        return;
      }
    }

    const data = await safeJson<any[]>(response);
    if (!data || !data[0]) {
      // One last try with Photon if data is empty even if response was OK
      const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=1`;
      const photonResponse = await fetch(photonUrl);
      const photonData = await safeJson<{ features: any[] }>(photonResponse);
      if (photonData?.features?.[0]) {
        const f = photonData.features[0];
        res.json({
          lat: f.geometry.coordinates[1],
          lon: f.geometry.coordinates[0],
          display_name: [f.properties.name, f.properties.city, f.properties.country].filter(Boolean).join(", "),
        });
        return;
      }
      res.status(404).json({ message: "Location not found" });
      return;
    }
    res.json(data[0]);
  } catch (error) {
    console.error("Geocoding error:", error);
    res.status(500).json({ message: "Geocoding failed" });
  }
};

export const handleContext: RequestHandler = async (req, res) => {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      res.status(400).json({ message: "lat and lng are required query params" });
      return;
    }

    let geo: { display_name?: string } | null = null;
    let weather: { current?: { temperature_2m?: number } } | null = null;

    const geoController = new AbortController();
    const geoTimeout = setTimeout(() => geoController.abort(), 3500);
    try {
      const geoRes = await fetch(
        `${NOMINATIM_REVERSE_URL}?format=jsonv2&lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lng))}`,
        { 
          headers: { "User-Agent": "ContextAwareRecommender/1.0 (Educational project; contact: info@example.com)" },
          signal: geoController.signal
        },
      );
      if (!geoRes.ok) {
        console.log("Nominatim reverse failed, trying Photon reverse...");
        const photonRes = await fetch(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}`);
        const photonData = await safeJson<{ features: any[] }>(photonRes);
        if (photonData?.features?.[0]) {
          const f = photonData.features[0];
          geo = { display_name: [f.properties.name, f.properties.city].filter(Boolean).join(", ") };
        }
      } else {
        geo = await safeJson<{ display_name?: string }>(geoRes);
      }
    } catch (e) {
      console.warn("Nominatim reverse geocode failed:", e);
    } finally {
      clearTimeout(geoTimeout);
    }

    try {
      const weatherRes = await fetch(
        `${OPEN_METEO_URL}?latitude=${encodeURIComponent(String(lat))}&longitude=${encodeURIComponent(String(lng))}&current=temperature_2m,weather_code`,
      );
      weather = await safeJson<{ current?: { temperature_2m?: number } }>(weatherRes);
    } catch (e) {
      console.warn("Weather fetch failed:", e);
    }

    const temp = weather?.current?.temperature_2m;

    const context: UserContext = {
      location: {
        lat,
        lng,
        name: geo?.display_name ?? `Coordinates: ${lat.toFixed(4)}, ${lng.toFixed(4)}`,
      },
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      weather: typeof temp === "number" ? `${temp}°C` : "Live weather unavailable",
      intent: "Finding nearby places based on your mood, budget, and safety preference",
    };

    res.json(context);
  } catch (error) {
    res.status(500).json({
      message: error instanceof Error ? error.message : "Unable to build context",
    });
  }
};

export const handleRecommendations: RequestHandler = async (req, res) => {
  try {
    const query = req.body as RecommendationQuery;
    if (!query || !Number.isFinite(query.lat) || !Number.isFinite(query.lng)) {
      res.status(400).json({ message: "lat and lng are required in body" });
      return;
    }

    const tagsForMood = moodTags(query.mood);

    const googleApiKey = process.env.GOOGLE_MAPS_API_KEY?.trim();
    const placeRows: Array<{ place: Place; score: number }> = [];

    if (googleApiKey) {
      const googlePlaces = await fetchGoogleNearbyPlaces(query.lat, query.lng, googleApiKey);
      for (const item of googlePlaces) {
        const lat = item.geometry?.location?.lat;
        const lng = item.geometry?.location?.lng;
        if (!lat || !lng) continue;
        const category = mapGoogleCategory(item.types);
        if (!category) continue;
        const distanceKm = haversineKm(query.lat, query.lng, lat, lng);
        const safetyResult = inferGoogleSafety(item, category);
        const costLevel = Math.max(1, Math.min(4, item.price_level ?? 2)) as 1 | 2 | 3 | 4;
        const place: Place = {
          id: `google-${item.place_id}`,
          name: item.name,
          category,
          rating: Number((item.rating ?? 4.1).toFixed(1)),
          reviewsCount: item.user_ratings_total ?? 0,
          safetyScore: safetyResult.score,
          safetyFactors: safetyResult.factors,
          costLevel,
          distance: `${distanceKm.toFixed(1)}km`,
          distanceKm: Number(distanceKm.toFixed(2)),
          lat,
          lng,
          tags: [category, ...tagsForMood, "google places"],
          cuisines: undefined,
          imageUrl: item.photos?.[0]?.photo_reference
            ? googleImageUrl(item.photos?.[0]?.photo_reference, googleApiKey)
            : imageForCategory(category, item.place_id),
          explanation: `${item.name} is ranked with live Google ratings, review volume, proximity, and safety weighting.`,
          isSafeForWomen: safetyResult.score >= 7,
          source: "google",
        };
        placeRows.push({ place, score: scorePlace(place, query) });
      }
    }

    // Fallback or enrichment source
    try {
      const elements = await fetchOverpassPlaces(query.lat, query.lng);
      for (const item of elements) {
        const tags = item.tags ?? {};
        if (BLACKLIST_TYPES.some((t) => tags.amenity === t || tags.leisure === t || tags.building === t || (tags.name && tags.name.toLowerCase().includes(t)))) continue;
        const category = mapCategory(tags);
        if (!category) continue;
        const lat = item.lat ?? item.center?.lat;
        const lng = item.lon ?? item.center?.lon;
        if (!lat || !lng) continue;
        const name = tags.name?.trim();
        if (!name) continue;
        const duplicateGoogle = placeRows.some(
          (row) =>
            row.place.name.toLowerCase() === name.toLowerCase() &&
            haversineKm(row.place.lat ?? 0, row.place.lng ?? 0, lat, lng) < 0.15,
        );
        if (duplicateGoogle) continue;
        const distanceKm = haversineKm(query.lat, query.lng, lat, lng);
        const safetyResult = inferSafety(tags, category, `osm-${item.type}-${item.id}`);
        const ratingAndReviews = inferRating(tags, distanceKm);
        const place: Place = {
          id: `osm-${item.type}-${item.id}`,
          name,
          category,
          rating: ratingAndReviews.rating,
          reviewsCount: ratingAndReviews.reviewsCount,
          safetyScore: safetyResult.score,
          safetyFactors: safetyResult.factors,
          costLevel: inferCost(tags),
          distance: `${distanceKm.toFixed(1)}km`,
          distanceKm: Number(distanceKm.toFixed(2)),
          lat,
          lng,
          tags: [category, ...tagsForMood, "osm live"],
          cuisines: tags.cuisine ? tags.cuisine.split(";").slice(0, 4) : undefined,
          imageUrl: imageForCategory(category, `${item.type}-${item.id}`),
          explanation: `${name} is nearby and ranked by live location proximity, budget fit, and safety weighting.`,
          isSafeForWomen: safetyResult.score >= 7,
          source: googleApiKey ? "hybrid" : "osm",
        };
        placeRows.push({ place, score: scorePlace(place, query) });
      }
    } catch (e) {
      console.error("Overpass fetch failed entirely:", e);
    }

    console.log(`Recommendations request for: ${query.lat}, ${query.lng}, mood: ${query.mood}, categories: ${query.categories}`);
    console.log(`Found ${placeRows.length} potential places before filtering.`);

    let mapped = placeRows
      .filter(row => !BLACKLIST_TYPES.some(t => row.place.name.toLowerCase().includes(t)))
      .sort((a, b) => b.score - a.score)
      .slice(0, 24)
      .map((item) => item.place);

    console.log(`Returning ${mapped.length} places after filtering and sorting.`);

    if (mapped.length === 0) {
      console.log("No places found, trying Nominatim fallback...");
      try {
        const fallback = await fetchNominatimFallbackPlaces(query, tagsForMood);
        mapped = fallback.filter(p => !BLACKLIST_TYPES.some(t => p.name.toLowerCase().includes(t)));
        console.log(`Nominatim found ${mapped.length} places.`);
      } catch (e) {
        console.error("Nominatim fallback failed:", e);
      }
    }

    if (mapped.length === 0) {
      console.log("Still no places, trying Wikipedia fallback...");
      try {
        const fallback = await fetchWikipediaFallbackPlaces(query, tagsForMood);
        mapped = fallback.filter(p => !BLACKLIST_TYPES.some(t => p.name.toLowerCase().includes(t)));
        console.log(`Wikipedia found ${mapped.length} places.`);
      } catch (e) {
        console.error("Wikipedia fallback failed:", e);
      }
    }

    console.log(`Final response: returning ${mapped.length} places.`);
    res.json({ places: mapped });
  } catch (error) {
    console.error("Recommendations error:", error);
    res.status(500).json({
      message: error instanceof Error ? error.message : "Unable to fetch recommendations",
    });
  }
};
