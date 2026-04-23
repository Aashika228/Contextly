import Layout from "@/components/layout/Layout";
import { useEffect, useState } from "react";
import { UserContext } from "@shared/api";
import { detectContext } from "@/lib/recommender";
import { Calendar, MapPin, Users, Ticket, ArrowRight } from "lucide-react";

const MOCK_EVENTS = [
  {
    id: "e1",
    title: "Sunrise Yoga & Meditation",
    type: "workshop",
    date: "Tomorrow, 6:30 AM",
    location: "Central Park Terrace",
    attendees: 42,
    price: "Free",
    image: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&q=80&w=800",
    description: "Start your day with clarity. Open for all levels."
  },
  {
    id: "e2",
    title: "Community Marathon",
    type: "marathon",
    date: "Next Sunday, 8:00 AM",
    location: "Downtown Circuit",
    attendees: 1250,
    price: "$25",
    image: "https://images.unsplash.com/photo-1452626012306-97297611f0f5?auto=format&fit=crop&q=80&w=800",
    description: "Annual charity run through the heart of the city."
  },
  {
    id: "e3",
    title: "Pottery & Wine Night",
    type: "workshop",
    date: "Friday, 7:00 PM",
    location: "Clay Studio 42",
    attendees: 12,
    price: "$45",
    image: "https://images.unsplash.com/photo-1565191999001-551c187427bb?auto=format&fit=crop&q=80&w=800",
    description: "Create your own masterpiece while enjoying local wines."
  }
];

export default function Events() {
  const [context, setContext] = useState<UserContext | undefined>();

  useEffect(() => {
    async function init() {
      const detectedContext = await detectContext();
      setContext(detectedContext);
    }
    init();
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
          {MOCK_EVENTS.map(event => (
            <div key={event.id} className="group bg-card border rounded-[2rem] overflow-hidden hover:shadow-xl transition-all duration-300">
              <div className="relative h-64 overflow-hidden">
                <img src={event.image} alt={event.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                <div className="absolute top-4 left-4 bg-background/90 backdrop-blur-md px-4 py-2 rounded-2xl border font-bold text-sm shadow-lg">
                  {event.date}
                </div>
              </div>
              <div className="p-8">
                <div className="flex items-center gap-2 text-primary font-bold text-xs uppercase tracking-widest mb-3">
                   <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                   {event.type}
                </div>
                <h3 className="text-2xl font-bold mb-4 group-hover:text-primary transition-colors">{event.title}</h3>
                <p className="text-muted-foreground mb-6 leading-relaxed">{event.description}</p>
                
                <div className="flex flex-wrap gap-6 mb-8 text-sm font-medium text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <MapPin size={18} className="text-primary" />
                    {event.location}
                  </div>
                  <div className="flex items-center gap-2">
                    <Users size={18} className="text-primary" />
                    {event.attendees} Attending
                  </div>
                  <div className="flex items-center gap-2">
                    <Ticket size={18} className="text-primary" />
                    {event.price}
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
