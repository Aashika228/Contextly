import { useEffect, useState } from "react";
import Layout from "@/components/layout/Layout";
import PlaceCard from "@/components/places/PlaceCard";
import Survey from "@/components/Survey";
import { detectContext, getRecommendations } from "@/lib/recommender";
import { Place, UserContext, UserPreferences } from "@shared/api";
import { Shield, Sparkles, Filter, X, DollarSign, Activity, MessageSquareWarning } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useTheme } from "@/context/ThemeContext";
import {
  getWomenSafetyDashboard,
  onWomenSafetyFeedbackChange,
  submitSafetyFeedback,
} from "@/lib/womenSafety";
import { useNavigate, useSearchParams } from "react-router-dom";

const CATEGORIES = [
  { id: "restaurant", label: "Dining" },
  { id: "cafe", label: "Cafes" },
  { id: "bar", label: "Nightlife" },
  { id: "park", label: "Nature" },
  { id: "event", label: "Events" },
];

const COST_LEVELS = [1, 2, 3, 4];

export default function Index() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const searchQuery = (searchParams.get("q") || "").trim().toLowerCase();
  const { toast } = useToast();
  const { womenMode, toggleWomenMode } = useTheme();
  const [context, setContext] = useState<UserContext | undefined>();
  const [recommendations, setRecommendations] = useState<Place[]>([]);
  const [showSurvey, setShowSurvey] = useState(true);
  const [preferences, setPreferences] = useState<UserPreferences>({
    categories: [],
    cuisines: [],
    costMax: 4,
    womenMode: false,
    history: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [womenSafetyDashboard, setWomenSafetyDashboard] = useState({
    safeCount: 0,
    totalCount: 0,
    avgSafetyScore: 0,
    totalSafetyFeedback: 0,
  });

  const recalculateRecommendations = (detectedContext: UserContext, nextPreferences: UserPreferences) => {
    const nextRecommendations = getRecommendations(detectedContext, nextPreferences);
    const filteredRecommendations = searchQuery
      ? nextRecommendations.filter((place) => {
          const haystack = [
            place.name,
            place.category,
            place.explanation,
            ...(place.tags || []),
            ...(place.cuisines || []),
          ]
            .join(" ")
            .toLowerCase();
          return haystack.includes(searchQuery);
        })
      : nextRecommendations;
    setRecommendations(filteredRecommendations);
    setWomenSafetyDashboard(getWomenSafetyDashboard(filteredRecommendations));
  };

  // Sync preferences with global womenMode
  useEffect(() => {
    setPreferences(prev => ({ ...prev, womenMode }));
    if (context && !showSurvey) {
      recalculateRecommendations(context, { ...preferences, womenMode });
    }
  }, [womenMode, searchQuery]);

  const handleSurveyComplete = (prefs: UserPreferences) => {
    const updatedPrefs = { ...prefs, womenMode };
    setPreferences(updatedPrefs);
    setShowSurvey(false);
    if (context) {
      recalculateRecommendations(context, updatedPrefs);
    }
  };

  useEffect(() => {
    async function init() {
      const detectedContext = await detectContext();
      setContext(detectedContext);
      const initialPrefs = { ...preferences, womenMode };
      recalculateRecommendations(detectedContext, initialPrefs);
      const initialRecs = getRecommendations(detectedContext, initialPrefs);
      setIsLoading(false);

      // Simulate location notification
      const veryClosePlace = initialRecs.find(p => parseFloat(p.distance) <= 0.2);
      if (veryClosePlace) {
        setTimeout(() => {
          toast({
            title: "Nearby Discovery! 📍",
            description: `${veryClosePlace.name} is just ${veryClosePlace.distance} away. Want to check it out?`,
            action: <button className="bg-primary text-primary-foreground px-3 py-1 rounded-md text-xs font-bold">Show Path</button>
          });
        }, 2000);
      }
    }
    init();
  }, []);

  useEffect(() => {
    if (!context) return;
    const unsubscribe = onWomenSafetyFeedbackChange(() => {
      recalculateRecommendations(context, preferences);
    });
    return unsubscribe;
  }, [context, preferences, searchQuery]);

  const toggleCategory = (catId: string) => {
    setPreferences(prev => {
      const newCats = prev.categories.includes(catId)
        ? prev.categories.filter(c => c !== catId)
        : [...prev.categories, catId];
      const newPrefs = { ...prev, categories: newCats };
      if (context) {
        recalculateRecommendations(context, newPrefs);
      }
      return newPrefs;
    });
  };

  const setCostFilter = (level: number) => {
    setPreferences(prev => {
      const newPrefs = { ...prev, costMax: level };
      if (context) {
        recalculateRecommendations(context, newPrefs);
      }
      return newPrefs;
    });
  };

  const handleFeedback = (id: string, type: 'like' | 'dislike', isSafetyFeedback: boolean) => {
    if (isSafetyFeedback) {
      submitSafetyFeedback(id, type);
      toast({
        title: "Safety feedback captured",
        description: "Safety score was updated and reflected on your dashboard.",
      });
      return;
    }
    console.log(`General feedback for ${id}: ${type}`);
  };

  const handlePin = (id: string) => {
    console.log(`Pinning ${id}`);
    setRecommendations(prev => prev.map(p => p.id === id ? { ...p, isPinned: !p.isPinned } : p));
  };

  const handleViewDetails = (id: string) => {
    navigate(`/places/${id}`);
  };

  if (isLoading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
          <p className="text-muted-foreground font-medium animate-pulse">Detecting context and ranking places...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {showSurvey && <Survey onComplete={handleSurveyComplete} />}
      <Layout context={context}>
        <div className="space-y-10 pb-20">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-primary/5 border border-primary/10 rounded-[2.5rem] p-8 md:p-12">
          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="space-y-6 max-w-2xl">
              <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full text-sm font-bold">
                <Sparkles size={16} />
                AI-Powered Recommender
              </div>
              <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">
                Hey Aashika, we think you'll love these spots.
              </h1>
              <p className="text-lg text-muted-foreground leading-relaxed">
                We've analyzed the weather, time, and your past favorites to find the perfect places for your current vibe.
              </p>

              <div className="flex flex-wrap gap-4 pt-2">
                <button
                  onClick={toggleWomenMode}
                  className={cn(
                    "flex items-center gap-2 px-6 py-3 rounded-full font-bold transition-all shadow-lg",
                    womenMode
                      ? "bg-women text-women-foreground scale-105"
                      : "bg-background border-2 border-primary text-primary hover:bg-primary/5"
                  )}
                >
                  <Shield size={20} />
                  Women Mode: {womenMode ? "Active" : "Off"}
                </button>
                <div className="flex items-center gap-2 px-6 py-3 rounded-full bg-background border border-border text-muted-foreground font-medium">
                  <Filter size={18} />
                  Context: <span className="text-foreground">{context?.intent}</span>
                </div>
              </div>
            </div>

            <div className="relative w-full max-w-[300px] aspect-square hidden lg:block">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-accent/20 rounded-full animate-pulse" />
              <div className="absolute inset-4 bg-gradient-to-br from-primary/40 to-accent/40 rounded-full blur-2xl" />
              <div className="relative h-full flex items-center justify-center">
                 <div className="bg-background p-6 rounded-3xl shadow-2xl border border-primary/10 rotate-3 translate-x-4">
                    <p className="text-xs font-bold text-primary mb-1 uppercase tracking-widest">Predicted Intent</p>
                    <p className="text-sm font-semibold">{context?.intent}</p>
                 </div>
              </div>
            </div>
          </div>
        </section>

        {/* Categories & Cost Filters */}
        <section className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="flex flex-wrap gap-3">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => toggleCategory(cat.id)}
                  className={cn(
                    "px-6 py-2.5 rounded-2xl text-sm font-bold transition-all border-2",
                    preferences.categories.includes(cat.id)
                      ? "bg-primary border-primary text-primary-foreground shadow-lg shadow-primary/20"
                      : "bg-background border-border text-muted-foreground hover:border-primary/50 hover:text-primary"
                  )}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-4 text-sm font-bold text-muted-foreground bg-muted/30 px-4 py-2 rounded-2xl border">
              {recommendations.length} Results found
              <div className="w-px h-4 bg-muted-foreground/30" />
              <span className="text-primary uppercase tracking-wider text-[10px]">Optimized for vibe</span>
            </div>
          </div>

          <div className="flex items-center gap-4 p-2 bg-muted/20 rounded-3xl w-fit border border-border/50">
            <div className="flex items-center gap-2 px-4 text-xs font-bold text-muted-foreground uppercase tracking-widest">
              <DollarSign size={14} />
              Budget
            </div>
            <div className="flex gap-2">
              {COST_LEVELS.map((level) => (
                <button
                  key={level}
                  onClick={() => setCostFilter(level)}
                  className={cn(
                    "w-10 h-10 rounded-2xl flex items-center justify-center font-bold transition-all",
                    preferences.costMax === level
                      ? "bg-accent text-accent-foreground shadow-lg shadow-accent/20"
                      : "bg-background text-muted-foreground hover:text-primary"
                  )}
                >
                  {"$".repeat(level)}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Recommendations Grid */}
        {womenMode && (
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-3xl border bg-card p-5">
              <div className="flex items-center gap-2 text-muted-foreground text-sm font-medium mb-2">
                <Shield size={16} />
                Safe Places
              </div>
              <p className="text-3xl font-black">
                {womenSafetyDashboard.safeCount}/{womenSafetyDashboard.totalCount}
              </p>
            </div>
            <div className="rounded-3xl border bg-card p-5">
              <div className="flex items-center gap-2 text-muted-foreground text-sm font-medium mb-2">
                <Activity size={16} />
                Avg Safety Score
              </div>
              <p className="text-3xl font-black">{womenSafetyDashboard.avgSafetyScore}/10</p>
            </div>
            <div className="rounded-3xl border bg-card p-5">
              <div className="flex items-center gap-2 text-muted-foreground text-sm font-medium mb-2">
                <MessageSquareWarning size={16} />
                Safety Feedback Count
              </div>
              <p className="text-3xl font-black">{womenSafetyDashboard.totalSafetyFeedback}</p>
            </div>
          </section>
        )}

        {/* Recommendations Grid */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {recommendations.map((place) => (
            <PlaceCard
              key={place.id}
              place={place}
              onFeedback={handleFeedback}
              onPin={handlePin}
              onViewDetails={handleViewDetails}
            />
          ))}
          {recommendations.length === 0 && (
            <div className="col-span-full py-20 text-center">
              <div className="bg-muted/30 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <X size={32} className="text-muted-foreground" />
              </div>
              <h3 className="text-xl font-bold mb-2">No places match your filters</h3>
              <p className="text-muted-foreground">Try adjusting your preferences or turning off Women Mode.</p>
              <button
                onClick={() => setPreferences({ ...preferences, categories: [], womenMode: false })}
                className="mt-6 text-primary font-bold hover:underline"
              >
                Reset all filters
              </button>
            </div>
          )}
        </section>
      </div>
    </Layout>
    </>
  );
}
