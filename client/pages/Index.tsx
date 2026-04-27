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
      const filteredRecommendations = applyUserFilters(nextRecommendations, nextPreferences, searchQuery);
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
        const filteredInitialRecs = applyUserFilters(initialRecs, initialPrefs, searchQuery);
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
              <h1 className="text-4xl md:text-6xl font-black tracking-tight leading-tight">
                Discover the <span className="text-primary bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent">perfect vibe</span> near you.
              </h1>
              <p className="text-xl text-muted-foreground leading-relaxed max-w-xl">
                Real-time recommendations for food, gigs, and events, tailored to your mood, budget, and safety.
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
        <section className="space-y-4">
          <h2 className="text-xs font-bold text-muted-foreground uppercase tracking-widest px-1">What's the vibe today?</h2>
          <div className="flex flex-wrap gap-4">
            {MOODS.map((m) => (
              <button
                key={m.id}
                onClick={() => setMood(m.id as UserPreferences["mood"])}
                className={cn(
                  "flex items-center gap-3 px-6 py-4 rounded-[2rem] font-bold transition-all border-2",
                  preferences.mood === m.id
                    ? "bg-primary border-primary text-primary-foreground shadow-xl shadow-primary/20 scale-105"
                    : "bg-background/50 backdrop-blur-sm border-border hover:border-primary/40 hover:bg-primary/5"
                )}
              >
                <span className="text-xl">{m.icon}</span>
                {m.label}
              </button>
            ))}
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
