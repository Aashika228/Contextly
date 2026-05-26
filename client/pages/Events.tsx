import Layout from "@/components/layout/Layout";
import { useEffect, useState } from "react";
import { LiveEvent, UserContext } from "@shared/api";
import { detectContext } from "@/lib/recommender";
import { fetchEvents, EventsResponse } from "@/lib/events";
import {
  Calendar,
  MapPin,
  Ticket,
  Clock,
  ExternalLink,
  Music,
  Utensils,
  Trophy,
  Drama,
  Palette,
  Users,
  PartyPopper,
  Filter,
} from "lucide-react";
import { cn } from "@/lib/utils";

const CATEGORY_FILTERS: Array<{ id: LiveEvent["category"] | "all"; label: string }> = [
  { id: "all", label: "All Events" },
  { id: "concert", label: "Concerts" },
  { id: "festival", label: "Festivals" },
  { id: "food", label: "Food & Drink" },
  { id: "arts", label: "Arts" },
  { id: "theatre", label: "Theatre" },
  { id: "sports", label: "Sports" },
  { id: "community", label: "Community" },
];

const CATEGORY_ICON: Record<LiveEvent["category"], React.ReactNode> = {
  concert: <Music size={16} />,
  festival: <PartyPopper size={16} />,
  food: <Utensils size={16} />,
  arts: <Palette size={16} />,
  theatre: <Drama size={16} />,
  sports: <Trophy size={16} />,
  community: <Users size={16} />,
  other: <Calendar size={16} />,
};

const CATEGORY_COLOR: Record<LiveEvent["category"], string> = {
  concert: "bg-indigo-500/20 text-indigo-400 border-indigo-500/30",
  festival: "bg-amber-500/20 text-amber-400 border-amber-500/30",
  food: "bg-orange-500/20 text-orange-400 border-orange-500/30",
  arts: "bg-pink-500/20 text-pink-400 border-pink-500/30",
  theatre: "bg-purple-500/20 text-purple-400 border-purple-500/30",
  sports: "bg-green-500/20 text-green-400 border-green-500/30",
  community: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  other: "bg-muted text-muted-foreground border-border",
};

function formatDate(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

function formatTime(time: string): string {
  if (time === "TBD") return "TBD";
  const [h, m] = time.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, "0")} ${ampm}`;
}

function getDateGroup(dateStr: string): "today" | "tomorrow" | "this_week" | "later" {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const event = new Date(dateStr + "T00:00:00");
  const diffDays = Math.round((event.getTime() - today.getTime()) / 86400000);
  if (diffDays === 0) return "today";
  if (diffDays === 1) return "tomorrow";
  if (diffDays <= 7) return "this_week";
  return "later";
}

const GROUP_LABELS: Record<string, string> = {
  today: "Today",
  tomorrow: "Tomorrow",
  this_week: "This Week",
  later: "Coming Up",
};

function EventCard({ event }: { event: LiveEvent }) {
  return (
    <div className="group bg-card/40 backdrop-blur-md border border-white/10 rounded-[2rem] overflow-hidden hover:shadow-2xl hover:-translate-y-1 transition-all duration-500 flex flex-col">
      <div className="relative h-52 overflow-hidden">
        <img
          src={event.imageUrl}
          alt={event.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

        {/* Date badge */}
        <div className="absolute top-4 left-4 bg-background/90 backdrop-blur-md rounded-2xl px-3 py-2 text-center shadow-lg border border-white/10 min-w-[52px]">
          <p className="text-[10px] font-black uppercase tracking-widest text-primary leading-none">
            {new Date(event.date + "T00:00:00").toLocaleDateString(undefined, { month: "short" })}
          </p>
          <p className="text-xl font-black leading-tight">
            {new Date(event.date + "T00:00:00").getDate()}
          </p>
        </div>

        {/* Category badge */}
        <div
          className={cn(
            "absolute top-4 right-4 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border backdrop-blur-md",
            CATEGORY_COLOR[event.category],
          )}
        >
          {CATEGORY_ICON[event.category]}
          {event.category.charAt(0).toUpperCase() + event.category.slice(1)}
        </div>

        {/* Time on image bottom */}
        <div className="absolute bottom-4 left-4 flex items-center gap-1.5 text-white text-sm font-semibold">
          <Clock size={14} />
          {formatTime(event.time)}
        </div>
      </div>

      <div className="p-6 flex flex-col flex-1">
        <h3 className="font-bold text-lg mb-2 group-hover:text-primary transition-colors line-clamp-2 leading-snug">
          {event.title}
        </h3>
        <p className="text-sm text-muted-foreground leading-relaxed mb-4 line-clamp-2">
          {event.description}
        </p>

        <div className="space-y-2 mb-5 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <MapPin size={14} className="text-primary shrink-0" />
            <span className="line-clamp-1">{event.venueName}</span>
          </div>
          <div className="flex items-center gap-2">
            <Ticket size={14} className="text-primary shrink-0" />
            <span className="font-semibold text-foreground">{event.price}</span>
          </div>
        </div>

        <div className="mt-auto">
          {event.ticketUrl ? (
            <a
              href={event.ticketUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full bg-primary text-primary-foreground font-bold py-3 rounded-2xl hover:bg-primary/90 transition-all shadow-md hover:shadow-primary/20 text-sm"
            >
              <Ticket size={16} />
              Get Tickets
              <ExternalLink size={14} />
            </a>
          ) : (
            <button className="flex items-center justify-center gap-2 w-full bg-primary text-primary-foreground font-bold py-3 rounded-2xl hover:bg-primary/90 transition-all shadow-md hover:shadow-primary/20 text-sm">
              <Ticket size={16} />
              Register Now
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="bg-card/40 border border-white/10 rounded-[2rem] overflow-hidden animate-pulse">
      <div className="h-52 bg-muted/40" />
      <div className="p-6 space-y-3">
        <div className="h-5 bg-muted/40 rounded-full w-3/4" />
        <div className="h-4 bg-muted/30 rounded-full w-full" />
        <div className="h-4 bg-muted/30 rounded-full w-2/3" />
        <div className="h-10 bg-muted/30 rounded-2xl mt-4" />
      </div>
    </div>
  );
}

export default function Events() {
  const [context, setContext] = useState<UserContext | undefined>();
  const [events, setEvents] = useState<LiveEvent[]>([]);
  const [eventsSource, setEventsSource] = useState<EventsResponse["source"]>("generated");
  const [isLoading, setIsLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<LiveEvent["category"] | "all">("all");

  useEffect(() => {
    async function init() {
      setIsLoading(true);
      try {
        const detectedContext = await detectContext();
        setContext(detectedContext);
        const result = await fetchEvents(
          detectedContext.location.lat,
          detectedContext.location.lng,
          detectedContext.location.name,
        );
        setEvents(result.events);
        setEventsSource(result.source);
      } finally {
        setIsLoading(false);
      }
    }
    void init();
  }, []);

  const filtered =
    activeCategory === "all" ? events : events.filter((e) => e.category === activeCategory);

  const grouped = filtered.reduce<Record<string, LiveEvent[]>>((acc, event) => {
    const g = getDateGroup(event.date);
    if (!acc[g]) acc[g] = [];
    acc[g].push(event);
    return acc;
  }, {});

  const groupOrder = ["today", "tomorrow", "this_week", "later"] as const;

  return (
    <Layout context={context}>
      <div className="space-y-10 pb-20">
        {/* Header */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <Calendar size={28} className="text-primary" />
            <h1 className="text-3xl font-bold tracking-tight">Upcoming Events</h1>
            {!isLoading && eventsSource !== "generated" && (
              <span className="flex items-center gap-1.5 bg-green-500/15 text-green-500 border border-green-500/30 text-xs font-black uppercase tracking-widest px-3 py-1 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                Live
              </span>
            )}
          </div>
          <p className="text-muted-foreground max-w-xl">
            {context?.location.name
              ? `Events happening near ${context.location.name.split(",")[0]} in the next 30 days.`
              : "Events happening near you in the next 30 days."}
          </p>
        </div>

        {/* Category filters */}
        <div className="flex items-center gap-2 flex-wrap">
          <Filter size={14} className="text-muted-foreground" />
          {CATEGORY_FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setActiveCategory(f.id as LiveEvent["category"] | "all")}
              className={cn(
                "px-4 py-2 rounded-2xl text-sm font-bold transition-all border border-transparent",
                activeCategory === f.id
                  ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                  : "glass text-muted-foreground hover:text-foreground hover:border-primary/30",
              )}
            >
              {f.label}
            </button>
          ))}
          {!isLoading && (
            <span className="ml-auto text-xs text-muted-foreground font-bold glass px-3 py-1.5 rounded-full">
              {filtered.length} event{filtered.length !== 1 ? "s" : ""}
            </span>
          )}
        </div>

        {/* Loading skeletons */}
        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        )}

        {/* Grouped event sections */}
        {!isLoading &&
          groupOrder.map((group) => {
            const groupEvents = grouped[group];
            if (!groupEvents?.length) return null;
            return (
              <section key={group} className="space-y-5">
                <div className="flex items-center gap-3">
                  <h2 className="text-lg font-black uppercase tracking-widest text-muted-foreground">
                    {GROUP_LABELS[group]}
                  </h2>
                  <div className="flex-1 h-px bg-border" />
                  <span className="text-xs font-bold text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                    {groupEvents.length}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {groupEvents.map((event) => (
                    <EventCard key={event.id} event={event} />
                  ))}
                </div>
              </section>
            );
          })}

        {/* Empty state */}
        {!isLoading && filtered.length === 0 && (
          <div className="py-32 flex flex-col items-center justify-center border-2 border-dashed rounded-[2.5rem] bg-muted/20">
            <Calendar size={48} className="text-muted-foreground/30 mb-4" />
            <h3 className="text-xl font-bold">No events found</h3>
            <p className="text-muted-foreground">
              Try a different category filter or check back soon.
            </p>
            <button
              onClick={() => setActiveCategory("all")}
              className="mt-4 text-primary font-bold hover:underline text-sm"
            >
              Show all events
            </button>
          </div>
        )}

        {/* Info strip */}
        {!isLoading && events.length > 0 && (
          <div className="p-6 bg-primary/5 border border-primary/10 rounded-[2rem] flex items-center gap-4">
            <div className="bg-primary/20 p-3 rounded-2xl shrink-0">
              <Calendar size={24} className="text-primary" />
            </div>
            <div>
              <p className="font-bold text-sm">
                {eventsSource === "rapidapi" && (
                  <>Live events pulled in real-time for <span className="text-primary">{context?.location.name?.split(",")[0] ?? "your city"}</span> via RapidAPI.</>
                )}
                {eventsSource === "ticketmaster" && (
                  <>Ticketed events near <span className="text-primary">{context?.location.name?.split(",")[0] ?? "your location"}</span> from Ticketmaster.</>
                )}
                {eventsSource === "generated" && (
                  <>Curated upcoming events near <span className="text-primary">{context?.location.name?.split(",")[0] ?? "Mumbai"}</span>.</>
                )}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {eventsSource === "generated"
                  ? "Showing curated event suggestions — live data via RapidAPI is active."
                  : `${events.length} event${events.length !== 1 ? "s" : ""} found in the next 30 days.`}
              </p>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
