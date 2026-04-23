import { Place } from "@shared/api";
import { Star, MapPin, Shield, ThumbsUp, ThumbsDown, Heart, Info, Calendar } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { useTheme } from "@/context/ThemeContext";

interface PlaceCardProps {
  place: Place;
  onFeedback: (id: string, type: 'like' | 'dislike', isSafetyFeedback: boolean) => void;
  onPin: (id: string) => void;
  onViewDetails: (id: string) => void;
}

export default function PlaceCard({ place, onFeedback, onPin, onViewDetails }: PlaceCardProps) {
  const { womenMode } = useTheme();
  const [isLiked, setIsLiked] = useState<boolean | null>(null);
  const [isPinned, setIsPinned] = useState(place.isPinned);
  const [safetyFeedbackEnabled, setSafetyFeedbackEnabled] = useState(false);

  const handleFeedback = (type: 'like' | 'dislike') => {
    setIsLiked(type === 'like');
    onFeedback(place.id, type, safetyFeedbackEnabled && womenMode);
  };

  const handlePin = () => {
    setIsPinned(!isPinned);
    onPin(place.id);
  };

  return (
    <div className="group bg-card border rounded-3xl overflow-hidden hover:shadow-xl transition-all duration-300 flex flex-col h-full">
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
            <div className="bg-amber-500 text-white px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-lg">
              <Calendar size={12} />
              Featured Event
            </div>
          )}
        </div>
        <button
          onClick={handlePin}
          className={cn(
            "absolute top-4 right-4 p-2 rounded-full backdrop-blur-md transition-all",
            isPinned ? "bg-red-500 text-white" : "bg-black/20 text-white hover:bg-black/40"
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
            {"$".repeat(place.costLevel)}
          </div>
          <div className="w-1 h-1 rounded-full bg-muted-foreground/30" />
          <div className="font-medium text-women">
            Safety {place.safetyScore}/10
          </div>
        </div>

        <div className="bg-primary/5 border border-primary/10 rounded-2xl p-4 mb-4 relative overflow-hidden group/info">
          <div className="flex gap-2 text-xs text-primary/80 font-medium leading-relaxed">
            <Info size={14} className="shrink-0 mt-0.5" />
            <p>{place.explanation}</p>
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
          {womenMode && (
            <label className="flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold text-muted-foreground">
              <span>Use feedback for women's safety</span>
              <input
                type="checkbox"
                checked={safetyFeedbackEnabled}
                onChange={(e) => setSafetyFeedbackEnabled(e.target.checked)}
                className="h-4 w-4 accent-[hsl(var(--women))]"
              />
            </label>
          )}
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
