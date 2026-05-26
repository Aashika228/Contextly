import { useEffect, useState } from "react";
import Layout from "@/components/layout/Layout";
import PlaceCard from "@/components/places/PlaceCard";
import Survey from "@/components/Survey";
import { detectContext, getRecommendations } from "@/lib/recommender";
import { Place, UserContext, UserPreferences } from "@shared/api";
import { Shield, Sparkles, Filter, X, Wallet, Activity, MessageSquareWarning } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useTheme } from "@/context/ThemeContext";
import {
  getWomenSafetyDashboard,
  onWomenSafetyFeedbackChange,
  submitSafetyFeedback,
} from "@/lib/womenSafety";
import { useNavigate, useSearchParams } from "react-router-dom";
import { addPlaceToHistory } from "@/lib/history";

const CATEGORIES = [
  { id: "restaurant", label: "Dining" },
  { id: "cafe", label: "Cafes" },
  { id: "bar", label: "Nightlife" },
  { id: "gigs", label: "Gigs" },
  { id: "event", label: "Events" },
  { id: "nature", label: "Nature" },
];

const MOODS = [
  { id: "chill", label: "Chill", icon: "🍦" },
  { id: "social", label: "Social", icon: "🤝" },
  { id: "romantic", label: "Romantic", icon: "✨" },
  { id: "party", label: "Party", icon: "🎸" },
  { id: "work", label: "Work", icon: "💻" },
  { id: "adventurous", label: "Explore", icon: "🏔️" },
] as const;

const COST_LEVELS = [1, 2, 3, 4];

function locationSourceLabel(source?: UserContext["location"]["source"]) {
  if (source === "gps") return "GPS";
  if (source === "ip") return "Approximate (IP)";
  return "Default";
}

function applyUserFilters(places: Place[], prefs: UserPreferences, searchQuery: string): Place[] {
  return places.filter((place) => {
    if (prefs.categories.length > 0 && !prefs.categories.includes(place.category)) return false;
    if (place.costLevel > prefs.costMax) return false;
    if (prefs.womenMode && !place.isSafeForWomen) return false;
    if (!searchQuery) return true;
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
  });
}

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
    categories: (searchParams.get("categories")?.split(",") || [])
      .map(c => c === "park" ? "nature" : c) as Place["category"][],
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

  const recalculateRecommendations = async (detectedContext: UserContext, nextPreferences: UserPreferences) => {
    try {
      const nextRecommendations = await getRecommendations(detectedContext, nextPreferences);
      // Don't filter by searchQuery if it was used for geocoding the location
      const filterQuery = detectedContext.location.source === "gps" ? "" : searchQuery;
      const filteredRecommendations = applyUserFilters(nextRecommendations, nextPreferences, filterQuery);
      setRecommendations(filteredRecommendations);
      setWomenSafetyDashboard(getWomenSafetyDashboard(filteredRecommendations));
    } catch (error) {
      setRecommendations([]);
      setWomenSafetyDashboard(getWomenSafetyDashboard([]));
      toast({
        title: "Could not refresh recommendations",
        description: error instanceof Error ? error.message : "Please try again in a moment.",
      });
    }
  };

  // Sync preferences with global womenMode
  useEffect(() => {
    setPreferences(prev => ({ ...prev, womenMode }));
    if (context && !showSurvey) {
      void recalculateRecommendations(context, { ...preferences, womenMode });
    }
  }, [womenMode, searchQuery]);

  const handleSurveyComplete = (prefs: UserPreferences) => {
    const updatedPrefs = { ...prefs, womenMode };
    setPreferences(updatedPrefs);
    setShowSurvey(false);
    if (context) {
      void recalculateRecommendations(context, updatedPrefs);
    }
  };

  useEffect(() => {
    async function init() {
      setIsLoading(true);
      try {
        const detectedContext = await detectContext(searchQuery);
        setContext(detectedContext);
        const initialPrefs = { ...preferences, womenMode };
        const initialRecs = await getRecommendations(detectedContext, initialPrefs);
        // Don't filter by searchQuery if it was used for geocoding the location
        const filterQuery = detectedContext.location.source === "gps" ? "" : searchQuery;
        const filteredInitialRecs = applyUserFilters(initialRecs, initialPrefs, filterQuery);
        setRecommendations(filteredInitialRecs);
        setWomenSafetyDashboard(getWomenSafetyDashboard(filteredInitialRecs));

        const veryClosePlace = filteredInitialRecs.find((p) => parseFloat(p.distance) <= 0.2);
        if (veryClosePlace) {
          setTimeout(() => {
            toast({
              title: "Nearby Discovery! 📍",
              description: `${veryClosePlace.name} is just ${veryClosePlace.distance} away. Want to check it out?`,
              action: <button className="bg-primary text-primary-foreground px-3 py-1 rounded-md text-xs font-bold">Show Path</button>,
            });
          }, 2000);
        }
      } catch (error) {
        toast({
          title: "Live data unavailable",
          description:
            error instanceof Error
              ? error.message
              : "We could not load nearby places right now.",
        });
      } finally {
        setIsLoading(false);
      }
    }
    void init();
  }, [searchQuery]);

  useEffect(() => {
    if (!context) return;
    const unsubscribe = onWomenSafetyFeedbackChange(() => {
      void recalculateRecommendations(context, preferences);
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
        void recalculateRecommendations(context, newPrefs);
      }
      return newPrefs;
    });
  };

  const setMood = (mood: UserPreferences["mood"]) => {
    setPreferences(prev => {
      const newPrefs = { ...prev, mood };
      if (context) {
        void recalculateRecommendations(context, newPrefs);
      }
      return newPrefs;
    });
    toast({
      title: `Vibe set to ${mood}`,
      description: "Updating recommendations for your mood.",
    });
  };

  const setCostFilter = (level: number) => {
    setPreferences(prev => {
      const newPrefs = { ...prev, costMax: level };
      if (context) {
        void recalculateRecommendations(context, newPrefs);
      }
      return newPrefs;
    });
  };

  const handleFeedback = (id: string, type: 'like' | 'dislike', isSafetyFeedback: boolean) => {
    if (isSafetyFeedback) {
      setRecommendations((prev) => {
        const updated = prev.map((place) => {
          if (place.id !== id) return place;
          const current = place as Place & {
            positiveFeedbackCount?: number;
            negativeFeedbackCount?: number;
          };
          const positiveFeedbackCount = current.positiveFeedbackCount ?? 0;
          const negativeFeedbackCount = current.negativeFeedbackCount ?? 0;
          const nextPositive = type === "like" ? positiveFeedbackCount + 1 : positiveFeedbackCount;
          const nextNegative = type === "dislike" ? negativeFeedbackCount + 1 : negativeFeedbackCount;
          const delta = (nextPositive - nextNegative) * 0.35;
          const adjustedSafety = Math.max(1, Math.min(10, Number((place.safetyScore + delta).toFixed(1))));

          return {
            ...place,
            safetyScore: adjustedSafety,
            isSafeForWomen: adjustedSafety >= 7,
            positiveFeedbackCount: nextPositive,
            negativeFeedbackCount: nextNegative,
          };
        });
        setWomenSafetyDashboard(getWomenSafetyDashboard(updated));
        return updated;
      });
      submitSafetyFeedback(id, type);
      toast({
        title: "Safety rating submitted",
        description: "Women safety score was updated in real time.",
      });
      return;
    }
    console.log(`General feedback for ${id}: ${type}`);
  };

  const handlePin = (id: string, isNowPinned: boolean) => {
    setRecommendations(prev => prev.map(p => p.id === id ? { ...p, isPinned: isNowPinned } : p));
    const place = recommendations.find(p => p.id === id);
    toast({
      title: isNowPinned ? "Pinned!" : "Unpinned",
      description: isNowPinned
        ? `${place?.name ?? "Place"} saved to your Pinned tab.`
        : `${place?.name ?? "Place"} removed from pins.`,
    });
  };

  const handleViewDetails = (id: string) => {
    const place = recommendations.find(p => p.id === id);
    if (place) addPlaceToHistory(place.id, place.name);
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
        <div className="space-y-12 pb-20">
        {/* Hero Section */}
        <section className="relative overflow-hidden glass rounded-[3rem] p-8 md:p-16">
          {/* Animated Background blobs */}
          <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-br from-primary/10 to-accent/10 blur-[100px] animate-glow" />
          <div className="absolute bottom-0 left-0 w-1/3 h-1/2 bg-gradient-to-tr from-accent/5 to-primary/5 blur-[80px]" />
          
          <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-12">
            <div className="space-y-8 max-w-2xl text-center lg:text-left">
              <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-5 py-2.5 rounded-full text-sm font-black uppercase tracking-widest animate-in fade-in slide-in-from-top-4 duration-700">
                <Sparkles size={16} className="animate-pulse" />
                Next-Gen Discovery
              </div>
              <h1 className="text-5xl md:text-7xl font-black tracking-tight leading-[1.1] animate-in fade-in slide-in-from-left-8 duration-1000">
                Your vibe, <span className="text-gradient">reimagined.</span>
              </h1>
              <p className="text-xl md:text-2xl text-muted-foreground leading-relaxed max-w-xl animate-in fade-in slide-in-from-left-12 duration-1000">
                Experience the city like never before with AI-curated recommendations tailored to your every mood.
              </p>

              <div className="flex flex-wrap gap-4 pt-4 justify-center lg:justify-start">
                <button
                  onClick={toggleWomenMode}
                  className={cn(
                    "flex items-center gap-3 px-8 py-4 rounded-2xl font-black transition-all shadow-xl hover:scale-105 active:scale-95 group",
                    womenMode
                      ? "bg-women text-women-foreground shadow-women/20"
                      : "glass text-primary hover:bg-primary/5"
                  )}
                >
                  <Shield size={22} className={cn(womenMode && "animate-pulse")} />
                  Women Mode: {womenMode ? "Active" : "Off"}
                </button>
                <div className="flex items-center gap-3 px-8 py-4 rounded-2xl glass text-muted-foreground font-bold border-white/5">
                  <Filter size={20} className="text-primary" />
                  Context: <span className="text-foreground">{context?.intent || "General Discovery"}</span>
                </div>
                <div className="flex items-center gap-2 px-6 py-3 rounded-full bg-background border border-border text-muted-foreground font-medium">
                  Location:{" "}
                  <span className={cn("text-foreground", context?.location.source === 'default' && "text-amber-600 font-bold")}>
                    {context?.location.name ?? "Unknown"} ({locationSourceLabel(context?.location.source)})
                  </span>
                  {context?.location.source === 'default' && (
                    <button 
                      onClick={() => {
                        const newLoc = window.prompt("Enter City Name (e.g. London, Navi Mumbai):");
                        if (newLoc) {
                          const next = new URLSearchParams(searchParams);
                          next.set("q", newLoc);
                          navigate(`/?${next.toString()}`);
                          toast({ title: "Location updated", description: `Searching in ${newLoc}...` });
                        }
                      }}
                      className="ml-2 text-xs text-primary hover:underline"
                    >
                      Change
                    </button>
                  )}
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

        {/* Quick Mood Switcher */}
        <section className="space-y-6">
          <div className="flex items-center gap-3 px-1">
            <Activity size={18} className="text-primary" />
            <h2 className="text-sm font-black text-muted-foreground uppercase tracking-[0.2em]">What's the vibe today?</h2>
          </div>
          <div className="flex flex-wrap gap-4">
            {MOODS.map((m) => (
              <button
                key={m.id}
                onClick={() => setMood(m.id as UserPreferences["mood"])}
                className={cn(
                  "flex items-center gap-4 px-8 py-5 rounded-3xl font-black transition-all border border-transparent shadow-sm",
                  preferences.mood === m.id
                    ? "bg-primary text-primary-foreground shadow-xl shadow-primary/30 scale-105 border-white/20"
                    : "glass hover:border-primary/30 hover:scale-105 active:scale-95 text-muted-foreground hover:text-foreground"
                )}
              >
                <span className="text-2xl filter drop-shadow-md">{m.icon}</span>
                {m.label}
              </button>
            ))}
          </div>
        </section>


        {/* Categories & Cost Filters */}
        <section className="flex flex-col gap-8">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="flex flex-wrap gap-3">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => toggleCategory(cat.id)}
                  className={cn(
                    "px-7 py-3 rounded-2xl text-sm font-black transition-all border border-transparent",
                    preferences.categories.includes(cat.id)
                      ? "bg-accent text-accent-foreground shadow-lg shadow-accent/20"
                      : "glass text-muted-foreground hover:text-foreground hover:border-primary/30"
                  )}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-4 text-[11px] font-black text-muted-foreground glass px-5 py-2.5 rounded-2xl border-white/5 uppercase tracking-widest">
              <span className="text-primary">{recommendations.length}</span> Results
              <div className="w-1.5 h-1.5 rounded-full bg-primary/40" />
              <span>Vibe Optimized</span>
            </div>
          </div>

          <div className="flex items-center gap-4 p-2 bg-muted/20 rounded-3xl w-fit border border-border/50">
            <div className="flex items-center gap-2 px-4 text-xs font-bold text-muted-foreground uppercase tracking-widest">
              <Wallet size={14} />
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
                  {"₹".repeat(level)}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Recommendations Grid */}
        {womenMode && (
          <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="glass-card p-6 border-women/10">
              <div className="flex items-center gap-3 text-women font-black text-xs uppercase tracking-widest mb-3">
                <Shield size={16} />
                Safety Quotient
              </div>
              <p className="text-4xl font-black tracking-tighter">
                {womenSafetyDashboard.safeCount}<span className="text-muted-foreground/40 text-2xl mx-1">/</span>{womenSafetyDashboard.totalCount}
              </p>
              <p className="text-[10px] text-muted-foreground font-bold mt-2 uppercase tracking-wider">Trusted Safe Locations</p>
            </div>
            <div className="glass-card p-6 border-primary/10">
              <div className="flex items-center gap-3 text-primary font-black text-xs uppercase tracking-widest mb-3">
                <Activity size={16} />
                Avg Safety Score
              </div>
              <p className="text-4xl font-black tracking-tighter">{womenSafetyDashboard.avgSafetyScore}<span className="text-muted-foreground/40 text-2xl mx-1">/</span>10</p>
              <div className="w-full h-1.5 bg-muted/30 rounded-full mt-4 overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-primary to-accent transition-all duration-1000" 
                  style={{ width: `${womenSafetyDashboard.avgSafetyScore * 10}%` }}
                />
              </div>
            </div>
            <div className="glass-card p-6 border-accent/10">
              <div className="flex items-center gap-3 text-accent font-black text-xs uppercase tracking-widest mb-3">
                <MessageSquareWarning size={16} />
                Community Reports
              </div>
              <p className="text-4xl font-black tracking-tighter">{womenSafetyDashboard.totalSafetyFeedback}</p>
              <p className="text-[10px] text-muted-foreground font-bold mt-2 uppercase tracking-wider">Verified User Inputs</p>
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
