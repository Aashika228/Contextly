import Layout from "@/components/layout/Layout";
import { useEffect, useState } from "react";
import { UserContext } from "@shared/api";
import { detectContext } from "@/lib/recommender";
import { History as HistoryIcon, Clock, ChevronRight, Star, MapPin } from "lucide-react";
import { getPlaceHistory, onPlaceHistoryChange, PlaceViewHistoryItem } from "@/lib/history";
import { useNavigate } from "react-router-dom";

export default function History() {
  const navigate = useNavigate();
  const [context, setContext] = useState<UserContext | undefined>();
  const [historyItems, setHistoryItems] = useState<PlaceViewHistoryItem[]>([]);

  useEffect(() => {
    async function init() {
      const detectedContext = await detectContext();
      setContext(detectedContext);
    }
    init();
  }, []);

  useEffect(() => {
    const refresh = () => setHistoryItems(getPlaceHistory());
    refresh();
    return onPlaceHistoryChange(refresh);
  }, []);

  const formatTimeAgo = (isoString: string) => {
    const viewedDate = new Date(isoString).getTime();
    const diffMs = Date.now() - viewedDate;
    const minutes = Math.max(1, Math.floor(diffMs / 60000));
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hr ago`;
    const days = Math.floor(hours / 24);
    return `${days} day${days > 1 ? "s" : ""} ago`;
  };

  return (
    <Layout context={context}>
      <div className="space-y-8">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3 text-primary">
            <HistoryIcon size={28} />
            <h1 className="text-3xl font-bold tracking-tight">Activity History</h1>
          </div>
          <p className="text-muted-foreground max-w-xl">
            Review your past interactions. Our ML models use this history to refine your future recommendations.
          </p>
        </div>

        <div className="bg-card border rounded-[2.5rem] overflow-hidden shadow-sm">
          <div className="divide-y">
            {historyItems.length === 0 && (
              <div className="p-8 text-center text-muted-foreground">
                No places viewed yet. Open a place from Explore to start history.
              </div>
            )}
            {historyItems.map((item) => (
              <div
                key={item.placeId}
                onClick={() => navigate(`/places/${item.placeId}`)}
                className="p-6 flex items-center justify-between hover:bg-muted/30 transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-4">
                  {item.place?.imageUrl ? (
                    <img
                      src={item.place.imageUrl}
                      alt={item.placeName}
                      className="w-14 h-14 rounded-2xl object-cover border border-primary/10"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
                      <Clock size={20} />
                    </div>
                  )}
                  <div>
                    <h3 className="font-bold text-lg group-hover:text-primary transition-colors">{item.placeName}</h3>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                      <span className="bg-muted px-2 py-0.5 rounded-lg text-xs font-bold uppercase tracking-widest">{item.type}</span>
                      <span>•</span>
                      <span>{formatTimeAgo(item.viewedAt)}</span>
                      {item.place && (
                        <>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <Star size={12} className="text-amber-500" fill="currentColor" />
                            {item.place.rating}
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <MapPin size={12} />
                            {item.place.distance}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <ChevronRight className="text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" size={24} />
              </div>
            ))}
          </div>
        </div>
        
        <div className="p-8 bg-primary/5 border border-primary/10 rounded-[2.5rem] flex flex-col md:flex-row items-center gap-6">
          <div className="bg-primary/20 p-4 rounded-3xl">
             <HistoryIcon size={32} className="text-primary" />
          </div>
          <div className="flex-1 text-center md:text-left">
            <h3 className="text-xl font-bold mb-2">Machine Learning Accuracy: 94%</h3>
            <p className="text-muted-foreground">Based on your last 10 visits, our models are becoming highly accurate at predicting your intent.</p>
          </div>
          <button className="px-8 py-3 bg-primary text-primary-foreground font-bold rounded-2xl shadow-lg hover:shadow-primary/20 transition-all">
            View Analytics
          </button>
        </div>
      </div>
    </Layout>
  );
}
