import { Place } from "@shared/api";
import { Star, MapPin, Shield, ThumbsUp, ThumbsDown, Heart, Info, Calendar, Music, Trees, Mountain } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { isPlacePinned, togglePin } from "@/lib/pinned";
import { getGeneralVote, saveGeneralVote, getSafetyVote, saveSafetyVote } from "@/lib/feedback";

interface PlaceCardProps {
  place: Place;
  onFeedback: (id: string, type: 'like' | 'dislike', isSafetyFeedback: boolean) => void;
  onPin: (id: string, isNowPinned: boolean) => void;
  onViewDetails: (id: string) => void;
}

export default function PlaceCard({ place, onFeedback, onPin, onViewDetails }: PlaceCardProps) {
  const [isLiked, setIsLiked] = useState<boolean | null>(() => {
    const v = getGeneralVote(place.id);
    if (v === "like") return true;
    if (v === "dislike") return false;
    return null;
  });
  const [mySafetyVote, setMySafetyVote] = useState<"like" | "dislike" | null>(() => getSafetyVote(place.id));
  const [isPinned, setIsPinned] = useState(() => isPlacePinned(place.id));
  const positiveFeedbackCount = (place as Place & { positiveFeedbackCount?: number }).positiveFeedbackCount ?? 0;
  const negativeFeedbackCount = (place as Place & { negativeFeedbackCount?: number }).negativeFeedbackCount ?? 0;

  const handleFeedback = (type: 'like' | 'dislike') => {
    setIsLiked(type === 'like');
    saveGeneralVote(place.id, type);
    onFeedback(place.id, type, false);
  };

  const handleSafetyFeedback = (type: 'like' | 'dislike') => {
    if (mySafetyVote === type) return; // already voted this way
    setMySafetyVote(type);
    saveSafetyVote(place.id, type);
    onFeedback(place.id, type, true);
  };

  const handlePin = () => {
    const nowPinned = togglePin(place);
    setIsPinned(nowPinned);
    onPin(place.id, nowPinned);
  };

  return (
    <div className="group bg-card/40 backdrop-blur-md border border-white/20 rounded-[2rem] overflow-hidden hover:shadow-2xl transition-all duration-500 flex flex-col h-full hover:-translate-y-1">
      <div className="relative h-48 overflow-hidden">
        <img
          src={place.imageUrl}
          alt={place.name}
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
        />
        <div className="absolute top-4 left-4 flex flex-col gap-2">
          {place.isSafeForWomen && (
            <div className="bg-women text-women-foreground px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-lg">
              <Shield size={12} />
              Women Safe
            </div>
          )}
          {place.category === 'event' && (
            <div className="bg-amber-500/90 backdrop-blur-md text-white px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-lg">
              <Calendar size={12} />
              Featured Event
            </div>
          )}
          {place.category === 'gigs' && (
            <div className="bg-indigo-600/90 backdrop-blur-md text-white px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-lg">
              <Music size={12} />
              Live Gig
            </div>
          )}
          {place.category === 'nature' && (
            <div className="bg-emerald-600/90 backdrop-blur-md text-white px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-lg">
              <Trees size={12} />
              Nature Activity
            </div>
          )}
          {place.category === 'nature' && (
            <div className="bg-green-600/90 backdrop-blur-md text-white px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-lg">
              <Mountain size={12} />
              Park & Outdoors
            </div>
          )}
        </div>
        <button
          onClick={handlePin}
          className={cn(
            "absolute top-4 right-4 p-2.5 rounded-full backdrop-blur-xl transition-all duration-300",
            isPinned ? "bg-red-500 text-white shadow-lg shadow-red-500/40 scale-110" : "bg-black/20 text-white hover:bg-black/40"
          )}
        >
          <Heart size={18} fill={isPinned ? "currentColor" : "none"} />
        </button>
      </div>

      <div className="p-6 flex flex-col flex-1">
        <div className="flex justify-between items-start mb-2">
          <h3 className="font-bold text-lg group-hover:text-primary transition-colors line-clamp-1">{place.name}</h3>
          <div className="flex items-center gap-1 text-sm font-semibold bg-primary/5 text-primary px-2 py-0.5 rounded-lg">
            <Star size={14} fill="currentColor" />
            {place.rating}
          </div>
        </div>

        <div className="flex items-center gap-3 text-sm text-muted-foreground mb-4">
          <div className="flex items-center gap-1">
            <MapPin size={14} />
            {place.distance}
          </div>
          <div className="w-1 h-1 rounded-full bg-muted-foreground/30" />
          <div className="font-medium text-primary/80">
            {"₹".repeat(place.costLevel)}
          </div>
          <div className="w-1 h-1 rounded-full bg-muted-foreground/30" />
          <div className="font-medium text-women">
            Safety {place.safetyScore}/10
          </div>
        </div>

        <div className="bg-primary/5 border border-primary/10 rounded-2xl p-4 mb-4 relative overflow-hidden group/info glass-morphism">
          <div className="flex gap-2 text-xs text-primary font-semibold leading-relaxed">
            <Info size={14} className="shrink-0 mt-0.5" />
            <p className="z-10">{place.explanation}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-6">
          {place.tags.map(tag => (
            <span key={tag} className="text-[10px] font-bold uppercase tracking-wider bg-muted px-2 py-1 rounded-md text-muted-foreground">
              {tag}
            </span>
          ))}
        </div>

        <div className="mt-auto flex flex-col gap-3 border-t pt-4">
          <div className="rounded-xl border px-3 py-2">
            <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
              <span>Women safety score: {place.safetyScore}/10</span>
              <span>{positiveFeedbackCount} safe · {negativeFeedbackCount} unsafe</span>
            </div>
            {place.safetyFactors && place.safetyFactors.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {place.safetyFactors.slice(0, 3).map(f => (
                  <span key={f} className="text-[9px] bg-women/10 text-women px-1.5 py-0.5 rounded-md border border-women/20">
                    {f}
                  </span>
                ))}
              </div>
            )}
            <div className="mt-2 flex gap-2">
              <button
                onClick={() => handleSafetyFeedback("like")}
                className={cn(
                  "flex-1 rounded-lg border px-3 py-1.5 text-xs font-bold transition-all",
                  mySafetyVote === "like"
                    ? "bg-women border-women text-white"
                    : "bg-women/10 hover:bg-women/20 text-women"
                )}
              >
                {mySafetyVote === "like" ? "✓ Marked Safe" : "Mark Safe"}
              </button>
              <button
                onClick={() => handleSafetyFeedback("dislike")}
                className={cn(
                  "flex-1 rounded-lg border px-3 py-1.5 text-xs font-bold transition-all",
                  mySafetyVote === "dislike"
                    ? "bg-destructive border-destructive text-destructive-foreground"
                    : "bg-destructive/10 hover:bg-destructive/20 text-destructive"
                )}
              >
                {mySafetyVote === "dislike" ? "✓ Marked Unsafe" : "Mark Unsafe"}
              </button>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3">
            <div className="flex gap-2">
              <button
                onClick={() => handleFeedback('like')}
                className={cn(
                  "p-2 rounded-xl border transition-all",
                  isLiked === true ? "bg-accent border-accent text-accent-foreground" : "hover:bg-accent/10 bg-transparent text-muted-foreground hover:text-accent"
                )}
              >
                <ThumbsUp size={18} />
              </button>
              <button
                onClick={() => handleFeedback('dislike')}
                className={cn(
                  "p-2 rounded-xl border transition-all",
                  isLiked === false ? "bg-destructive border-destructive text-destructive-foreground" : "hover:bg-destructive/10 bg-transparent text-muted-foreground hover:text-destructive"
                )}
              >
                <ThumbsDown size={18} />
              </button>
            </div>
            <button
              onClick={() => onViewDetails(place.id)}
              className="flex-1 bg-primary text-primary-foreground font-semibold py-2 rounded-xl hover:bg-primary/90 transition-all text-sm shadow-md hover:shadow-lg"
            >
              View Details
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
