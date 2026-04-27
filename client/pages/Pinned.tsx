import Layout from "@/components/layout/Layout";
import PlaceCard from "@/components/places/PlaceCard";
import { getRecommendations, detectContext } from "@/lib/recommender";
import { useEffect, useState } from "react";
import { Place, UserContext } from "@shared/api";
import { Heart } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function Pinned() {
  const navigate = useNavigate();
  const [pinnedPlaces, setPinnedPlaces] = useState<Place[]>([]);
  const [context, setContext] = useState<UserContext | undefined>();

  useEffect(() => {
    async function init() {
      const detectedContext = await detectContext();
      setContext(detectedContext);
      const all = await getRecommendations(detectedContext, {
        categories: [],
        cuisines: [],
        costMax: 4,
        womenMode: false,
        history: [],
      });
      // For demo, we'll mark a few as pinned
      setPinnedPlaces(all.slice(0, 2).map(p => ({ ...p, isPinned: true })));
    }
    void init();
  }, []);

  return (
    <Layout context={context}>
      <div className="space-y-8">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3 text-primary">
            <Heart size={28} fill="currentColor" />
            <h1 className="text-3xl font-bold tracking-tight">Your Pinned Places</h1>
          </div>
          <p className="text-muted-foreground max-w-xl">
            A list of places you're planning to visit. We'll notify you when your preferences are met for these spots.
          </p>
        </div>

        {pinnedPlaces.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {pinnedPlaces.map(place => (
              <PlaceCard 
                key={place.id} 
                place={place} 
                onFeedback={() => {}} 
                onPin={(id) => setPinnedPlaces(prev => prev.filter(p => p.id !== id))} 
                onViewDetails={(id) => navigate(`/places/${id}`)}
              />
            ))}
          </div>
        ) : (
          <div className="py-32 flex flex-col items-center justify-center border-2 border-dashed rounded-[2.5rem] bg-muted/20">
            <Heart size={48} className="text-muted-foreground/30 mb-4" />
            <h3 className="text-xl font-bold">No pinned places yet</h3>
            <p className="text-muted-foreground">Start exploring and pin the spots you'd like to visit later.</p>
          </div>
        )}
      </div>
    </Layout>
  );
}
