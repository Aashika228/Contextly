import { RequestHandler } from "express";
import { LiveEvent } from "@shared/api";

const RAPIDAPI_EVENTS_URL = "https://real-time-events-search.p.rapidapi.com/search-events";
const TICKETMASTER_URL = "https://app.ticketmaster.com/discovery/v2/events.json";

const EVENT_TEMPLATES: Array<{
  title: string;
  category: LiveEvent["category"];
  price: string;
  time: string;
  venueName: string;
  venueAddress: string;
  description: string;
}> = [
  {
    title: "Bollywood Unplugged Night",
    category: "concert",
    price: "₹499 – ₹1,499",
    time: "20:00",
    venueName: "NSCI Dome, Worli",
    venueAddress: "Dr. Annie Besant Rd, Worli, Mumbai",
    description: "An acoustic evening celebrating Bollywood classics and new-age Hindi music with top playback singers live on stage.",
  },
  {
    title: "Sunburn Arena – Mumbai Edition",
    category: "concert",
    price: "₹999 – ₹3,999",
    time: "17:00",
    venueName: "MMRDA Grounds, BKC",
    venueAddress: "Bandra Kurla Complex, Mumbai",
    description: "India's biggest electronic music festival hits Mumbai with internationally renowned DJs across three stages.",
  },
  {
    title: "IPL Match: Mumbai Indians vs Chennai Super Kings",
    category: "sports",
    price: "₹800 – ₹5,000",
    time: "19:30",
    venueName: "Wankhede Stadium",
    venueAddress: "D Rd, Churchgate, Mumbai",
    description: "The electrifying Mumbai Derby — catch the defending champions face off in front of a roaring 33,000-strong crowd.",
  },
  {
    title: "Kala Ghoda Arts Festival",
    category: "arts",
    price: "Free",
    time: "10:00",
    venueName: "Kala Ghoda, Fort",
    venueAddress: "Rampart Row, Kala Ghoda, Mumbai",
    description: "Mumbai's iconic nine-day multidisciplinary arts festival with installations, performances, and heritage walks across the Fort precinct.",
  },
  {
    title: "Mumbai Street Food Festival",
    category: "food",
    price: "Free entry",
    time: "12:00",
    venueName: "Juhu Beach Promenade",
    venueAddress: "JVPD Scheme, Juhu, Mumbai",
    description: "100+ stalls serving the best of Mumbai street food — vada pav, pav bhaji, misal, chaat, and much more on the seafront.",
  },
  {
    title: "Canvas Laugh Club: Stand-Up Night",
    category: "theatre",
    price: "₹400 – ₹800",
    time: "21:00",
    venueName: "Canvas Laugh Club, Andheri",
    venueAddress: "Infiniti Mall, Andheri West, Mumbai",
    description: "Mumbai's premier comedy club hosts a curated line-up of India's best stand-up comedians for a night of laughs.",
  },
  {
    title: "Standard Chartered Mumbai Marathon",
    category: "sports",
    price: "₹1,200 – ₹2,500 registration",
    time: "05:30",
    venueName: "Chhatrapati Shivaji Maharaj Terminus",
    venueAddress: "CSMT Area, Fort, Mumbai",
    description: "Asia's largest running event — choose from the 42km full marathon, half marathon, or 6km Dream Run through Mumbai's iconic roads.",
  },
  {
    title: "Jazz & Blues at NCPA",
    category: "concert",
    price: "₹600 – ₹1,800",
    time: "19:30",
    venueName: "Tata Theatre, NCPA",
    venueAddress: "Marine Drive, Nariman Point, Mumbai",
    description: "World-class jazz ensembles perform at one of Asia's finest performing arts venues overlooking the Arabian Sea.",
  },
  {
    title: "Navratri Garba Utsav",
    category: "festival",
    price: "₹300 – ₹700",
    time: "20:00",
    venueName: "Andheri Sports Complex",
    venueAddress: "Lallubhai Compound, Andheri East, Mumbai",
    description: "Dance through nine electrifying nights of traditional Gujarati garba and dandiya at one of Mumbai's largest Navratri celebrations.",
  },
  {
    title: "Prithvi Theatre: Hindustani Natak",
    category: "theatre",
    price: "₹200 – ₹500",
    time: "19:00",
    venueName: "Prithvi Theatre",
    venueAddress: "Juhu Church Rd, Juhu, Mumbai",
    description: "A critically acclaimed Hindi play at Mumbai's beloved independent theatre, showcasing emerging and veteran talent from the Hindi film and stage world.",
  },
  {
    title: "Futurism Tech & Startup Summit",
    category: "community",
    price: "₹999 – ₹4,999",
    time: "09:00",
    venueName: "Jio World Convention Centre, BKC",
    venueAddress: "G Block, Bandra Kurla Complex, Mumbai",
    description: "Mumbai's flagship tech conference with keynotes from founders, investors, and global innovators shaping the Indian startup ecosystem.",
  },
  {
    title: "Elephanta Island Cultural Festival",
    category: "arts",
    price: "₹250 – ₹900",
    time: "17:30",
    venueName: "Elephanta Island",
    venueAddress: "Gharapuri Island, Mumbai Harbour",
    description: "Classical dance and music performances set against the 6th-century UNESCO-listed cave temples on Elephanta Island.",
  },
  {
    title: "Bandra Farmers & Artisan Market",
    category: "community",
    price: "Free",
    time: "09:00",
    venueName: "Bandra Reclamation",
    venueAddress: "Bandra West Waterfront, Mumbai",
    description: "Organic produce, handloom fabrics, cold-press oils, and artisan crafts from local makers — every Sunday morning by the sea.",
  },
  {
    title: "Electronic Music Night at Blue Frog",
    category: "concert",
    price: "₹600 – ₹1,200",
    time: "22:00",
    venueName: "Blue Frog, Lower Parel",
    venueAddress: "Mathuradas Mills, Senapati Bapat Marg, Lower Parel",
    description: "Mumbai's iconic underground venue brings you cutting-edge house and techno from local and international selectors.",
  },
  {
    title: "NGMA Contemporary Art Exhibition",
    category: "arts",
    price: "₹20 – ₹150",
    time: "11:00",
    venueName: "National Gallery of Modern Art",
    venueAddress: "Sir Cowasji Jehangir Marg, Fort, Mumbai",
    description: "A new show featuring provocative works by contemporary Indian artists exploring identity, urbanisation, and the digital age.",
  },
  {
    title: "Juhu Beach Sunrise Yoga Camp",
    category: "community",
    price: "₹200",
    time: "06:00",
    venueName: "Juhu Beach",
    venueAddress: "Juhu Tara Rd, Juhu, Mumbai",
    description: "Start your day with a guided hatha and pranayama session on the sand as the sun rises over the Arabian Sea.",
  },
  {
    title: "Mumbai Seafood & Coastal Food Fest",
    category: "food",
    price: "₹350 – ₹900",
    time: "13:00",
    venueName: "Carter Road Promenade",
    venueAddress: "Carter Rd, Bandra West, Mumbai",
    description: "Celebrate Mumbai's Konkani and Malvani coastal food heritage with live seafood cooking demos, local wines, and sunset views.",
  },
  {
    title: "Open Mic Night at The Comedy Factory",
    category: "theatre",
    price: "₹150 – ₹300",
    time: "20:00",
    venueName: "The Comedy Factory",
    venueAddress: "Marathon Futurex, Lower Parel, Mumbai",
    description: "A free-form open mic where Mumbai's funniest newcomers and surprise guests take the mic — anything goes.",
  },
];

const EVENT_IMAGES: Record<LiveEvent["category"], string[]> = {
  concert: [
    "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1459749411177-042180ce673c?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1540039155733-5bb30b4f8b6c?auto=format&fit=crop&q=80&w=1200",
  ],
  festival: [
    "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1504680177321-2e6a879aac86?auto=format&fit=crop&q=80&w=1200",
  ],
  food: [
    "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1565299507177-b0ac66763828?auto=format&fit=crop&q=80&w=1200",
  ],
  arts: [
    "https://images.unsplash.com/photo-1536924940846-227afb31e2a5?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1531243269054-5ebf6f34081e?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1526824050015-40f1540f6fbd?auto=format&fit=crop&q=80&w=1200",
  ],
  sports: [
    "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1547919307-1ecb10702e6f?auto=format&fit=crop&q=80&w=1200",
  ],
  theatre: [
    "https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&q=80&w=1200",
  ],
  community: [
    "https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&q=80&w=1200",
    "https://images.unsplash.com/photo-1543269865-cbf427effbad?auto=format&fit=crop&q=80&w=1200",
  ],
  other: [
    "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&q=80&w=1200",
  ],
};

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = Math.imul(1664525, s) + 1013904223;
    return (s >>> 0) / 0xffffffff;
  };
}

function generateFallbackEvents(lat: number, lng: number, locationName: string): LiveEvent[] {
  const today = new Date();
  const seed = Math.round(Math.abs(lat * 1000 + lng * 997)) + today.getDate() + today.getMonth() * 31;
  const rand = seededRand(seed);

  const shuffled = [...EVENT_TEMPLATES].sort(() => rand() - 0.5);
  const selected = shuffled.slice(0, 14);

  const cityName = locationName.split(",")[0]?.trim() || "Mumbai";

  return selected
    .map((template, i) => {
      const daysAhead = Math.floor(rand() * 29) + 1;
      const eventDate = new Date(today);
      eventDate.setDate(today.getDate() + daysAhead);
      const dateStr = eventDate.toISOString().split("T")[0];

      const images = EVENT_IMAGES[template.category] ?? EVENT_IMAGES.other;
      const image = images[Math.floor(rand() * images.length)];

      return {
        id: `gen-${seed}-${i}`,
        title: template.title.replace("{city}", cityName),
        category: template.category,
        date: dateStr,
        time: template.time,
        venueName: template.venueName,
        venueAddress: template.venueAddress,
        description: template.description,
        imageUrl: image,
        price: template.price,
        source: "generated" as const,
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

// ── RapidAPI Real-Time Events Search ─────────────────────────────────────────

type RapidApiEvent = {
  event_id?: string;
  name: string;
  link?: string;
  description?: string;
  start_time?: string; // e.g. "2024-05-10T20:00:00"
  thumbnail?: string;
  tags?: string[];
  venue?: {
    name?: string;
    full_address?: string;
    latitude?: number;
    longitude?: number;
  };
  ticket_links?: Array<{ source?: string; link?: string }>;
};

function inferCategoryFromEvent(name: string, tags: string[]): LiveEvent["category"] {
  const text = (name + " " + tags.join(" ")).toLowerCase();
  if (/concert|gig|live music|band|singer|dj set|unplugged/i.test(text)) return "concert";
  if (/festival|fest\b|mela|utsav|celebration/i.test(text)) return "festival";
  if (/food|eat|taste|cuisine|culinary|wine|beer|brewery|restaurant/i.test(text)) return "food";
  if (/art|gallery|exhibition|museum|installation|sculpture/i.test(text)) return "arts";
  if (/comedy|stand.?up|theatre|theater|play|drama|improv/i.test(text)) return "theatre";
  if (/cricket|football|marathon|run|sport|yoga|fitness|match|tournament/i.test(text)) return "sports";
  if (/community|fair|market|meetup|networking|summit|conference|workshop/i.test(text)) return "community";
  if (/dj|edm|techno|house|rave|electronic/i.test(text)) return "concert";
  return "other";
}

function mapRapidApiEvent(event: RapidApiEvent, index: number): LiveEvent {
  const category = inferCategoryFromEvent(event.name ?? "", event.tags ?? []);
  const fallbackImage = (EVENT_IMAGES[category] ?? EVENT_IMAGES.other)[0];

  // Parse start_time — may be local ISO without timezone offset
  let date = new Date().toISOString().split("T")[0];
  let time = "TBD";
  if (event.start_time) {
    // Treat as local time (no timezone conversion)
    const raw = event.start_time.replace("Z", "");
    const d = new Date(raw);
    if (!isNaN(d.getTime())) {
      date = raw.split("T")[0];
      const h = d.getHours();
      const m = d.getMinutes();
      time = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    }
  }

  const ticketUrl = event.ticket_links?.[0]?.link ?? event.link;

  return {
    id: event.event_id ?? `rapid-${index}`,
    title: event.name,
    category,
    date,
    time,
    venueName: event.venue?.name ?? "Venue TBD",
    venueAddress: event.venue?.full_address ?? "Mumbai",
    description: event.description?.slice(0, 300) || `${event.name} — happening near you soon.`,
    imageUrl: event.thumbnail ?? fallbackImage,
    price: ticketUrl ? "Check website" : "See details",
    ticketUrl,
    source: "rapidapi",
  };
}

async function fetchRapidApiEvents(city: string, apiKey: string): Promise<LiveEvent[] | null> {
  const url = new URL(RAPIDAPI_EVENTS_URL);
  url.searchParams.set("query", `events in ${city}`);
  url.searchParams.set("date", "month");
  url.searchParams.set("is_virtual", "false");
  url.searchParams.set("start", "0");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(url.toString(), {
      method: "GET",
      headers: {
        "X-RapidAPI-Key": apiKey,
        "X-RapidAPI-Host": "real-time-events-search.p.rapidapi.com",
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) {
      console.warn(`RapidAPI events returned ${res.status}`);
      return null;
    }

    const data = (await res.json()) as { data?: RapidApiEvent[] };
    const events = data.data ?? [];
    if (events.length === 0) return null;

    return events
      .map((e, i) => mapRapidApiEvent(e, i))
      .filter((e) => e.date >= new Date().toISOString().split("T")[0]) // only future events
      .sort((a, b) => a.date.localeCompare(b.date));
  } catch (err) {
    clearTimeout(timeout);
    console.warn("RapidAPI events fetch failed:", err instanceof Error ? err.message : err);
    return null;
  }
}

// ── Ticketmaster ──────────────────────────────────────────────────────────────

type TicketmasterEvent = {
  id: string;
  name: string;
  url?: string;
  images?: Array<{ url: string; width?: number }>;
  dates?: { start?: { localDate?: string; localTime?: string } };
  classifications?: Array<{ segment?: { name?: string } }>;
  priceRanges?: Array<{ min?: number; max?: number; currency?: string }>;
  _embedded?: {
    venues?: Array<{ name?: string; address?: { line1?: string }; city?: { name?: string } }>;
  };
};

function mapTicketmasterCategory(segmentName: string): LiveEvent["category"] {
  const s = segmentName.toLowerCase();
  if (s === "music") return "concert";
  if (s === "sports") return "sports";
  if (s.includes("theatre") || s.includes("theater") || s.includes("arts")) return "theatre";
  if (s.includes("food") || s.includes("drink")) return "food";
  if (s.includes("film")) return "arts";
  if (s.includes("family") || s.includes("community") || s.includes("misc")) return "community";
  return "other";
}

async function fetchTicketmasterEvents(
  lat: number,
  lng: number,
  apiKey: string,
): Promise<LiveEvent[] | null> {
  const start = new Date().toISOString().split(".")[0] + "Z";
  const end = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split(".")[0] + "Z";

  const url = new URL(TICKETMASTER_URL);
  url.searchParams.set("apikey", apiKey);
  url.searchParams.set("latlong", `${lat},${lng}`);
  url.searchParams.set("radius", "20");
  url.searchParams.set("unit", "km");
  url.searchParams.set("startDateTime", start);
  url.searchParams.set("endDateTime", end);
  url.searchParams.set("size", "20");
  url.searchParams.set("sort", "date,asc");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);

  try {
    const res = await fetch(url.toString(), { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) return null;

    const data = (await res.json()) as {
      _embedded?: { events?: TicketmasterEvent[] };
    };

    const tmEvents = data._embedded?.events ?? [];
    if (tmEvents.length === 0) return null;

    return tmEvents.map((e): LiveEvent => {
      const venue = e._embedded?.venues?.[0];
      const segment = e.classifications?.[0]?.segment?.name ?? "";
      const priceRange = e.priceRanges?.[0];
      const bigImage = e.images?.sort((a, b) => (b.width ?? 0) - (a.width ?? 0))?.[0];

      let price = "Check website";
      if (priceRange) {
        const cur = priceRange.currency ?? "₹";
        price = priceRange.max
          ? `${cur}${Math.round(priceRange.min ?? 0)} – ${cur}${Math.round(priceRange.max)}`
          : `${cur}${Math.round(priceRange.min ?? 0)}`;
      }

      const category = mapTicketmasterCategory(segment);
      const fallbackImage = (EVENT_IMAGES[category] ?? EVENT_IMAGES.other)[0];

      return {
        id: `tm-${e.id}`,
        title: e.name,
        category,
        date: e.dates?.start?.localDate ?? new Date().toISOString().split("T")[0],
        time: e.dates?.start?.localTime?.substring(0, 5) ?? "TBD",
        venueName: venue?.name ?? "Venue TBD",
        venueAddress: [venue?.address?.line1, venue?.city?.name].filter(Boolean).join(", "),
        description: `${e.name} is coming to ${venue?.name ?? "a venue near you"}. Get your tickets before they sell out!`,
        imageUrl: bigImage?.url ?? fallbackImage,
        price,
        ticketUrl: e.url,
        source: "ticketmaster",
      };
    });
  } catch {
    clearTimeout(timeout);
    return null;
  }
}

export const handleEvents: RequestHandler = async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  const locationName = (req.query.location as string | undefined) ?? "Mumbai";
  const cityName = locationName.split(",")[0]?.trim() || "Mumbai";

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    res.status(400).json({ message: "lat and lng are required query params" });
    return;
  }

  // 1. Try RapidAPI Real-Time Events Search (primary live source)
  const rapidApiKey = process.env.RAPIDAPI_KEY?.trim();
  if (rapidApiKey) {
    const rapidEvents = await fetchRapidApiEvents(cityName, rapidApiKey);
    if (rapidEvents && rapidEvents.length > 0) {
      console.log(`RapidAPI returned ${rapidEvents.length} events for "${cityName}"`);
      res.json({ events: rapidEvents, source: "rapidapi" });
      return;
    }
  }

  // 2. Try Ticketmaster (secondary live source)
  const tmKey = process.env.TICKETMASTER_API_KEY?.trim();
  if (tmKey) {
    const tmEvents = await fetchTicketmasterEvents(lat, lng, tmKey);
    if (tmEvents && tmEvents.length > 0) {
      res.json({ events: tmEvents, source: "ticketmaster" });
      return;
    }
  }

  // 3. Curated Mumbai fallback
  const events = generateFallbackEvents(lat, lng, locationName);
  res.json({ events, source: "generated" });
};
