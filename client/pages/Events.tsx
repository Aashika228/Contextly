import Layout from "@/components/layout/Layout";
import { useEffect, useState } from "react";
import { Place, UserContext } from "@shared/api";
import { detectContext, getRecommendations } from "@/lib/recommender";
import { Calendar, MapPin, Users, Ticket, ArrowRight } from "lucide-react";

export default function Events() {
  const [context, setContext] = useState<UserContext | undefined>();
  const [events, setEvents] = useState<Place[]>([]);

  useEffect(() => {
    async function init() {
      const detectedContext = await detectContext();
      setContext(detectedContext);
      const live = await getRecommendations(detectedContext, {
        categories: ["event"],
        cuisines: [],
        costMax: 4,
        womenMode: false,
        history: [],
      });
      setEvents(live.filter((item) => item.category === "event"));
    }
    void init();
  }, []);

  return (
    <Layout context={context}>
      <div className="space-y-10">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3 text-primary">
            <Calendar size={28} />
            <h1 className="text-3xl font-bold tracking-tight">Nearby Events</h1>
          </div>
          <p className="text-muted-foreground max-w-xl">
            Discover contextually relevant events happening near you.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {events.map((event) => (
            <div key={event.id} className="group bg-card border rounded-[2rem] overflow-hidden hover:shadow-xl transition-all duration-300">
              <div className="relative h-64 overflow-hidden">
                <img src={event.imageUrl} alt={event.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                <div className="absolute top-4 left-4 bg-background/90 backdrop-blur-md px-4 py-2 rounded-2xl border font-bold text-sm shadow-lg">
                  Near you ({event.distance})
                </div>
              </div>
              <div className="p-8">
                <div className="flex items-center gap-2 text-primary font-bold text-xs uppercase tracking-widest mb-3">
                   <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                   Live event venue
                </div>
                <h3 className="text-2xl font-bold mb-4 group-hover:text-primary transition-colors">{event.name}</h3>
                <p className="text-muted-foreground mb-6 leading-relaxed">{event.explanation}</p>
                
                <div className="flex flex-wrap gap-6 mb-8 text-sm font-medium text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <MapPin size={18} className="text-primary" />
                    {context?.location.name ?? "Current city"}
                  </div>
                  <div className="flex items-center gap-2">
                    <Users size={18} className="text-primary" />
                    {event.reviewsCount} community signals
                  </div>
                  <div className="flex items-center gap-2">
                    <Ticket size={18} className="text-primary" />
                    {"$".repeat(event.costLevel)}
                  </div>
                </div>

                <button className="w-full bg-primary text-primary-foreground font-bold py-4 rounded-2xl flex items-center justify-center gap-2 hover:bg-primary/90 transition-all shadow-lg hover:shadow-primary/20">
                  Register Now
                  <ArrowRight size={20} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Layout>
  );
}
