import React, { useState } from "react";
import { UserPreferences } from "@shared/api";
import { Check, ArrowRight, DollarSign, Sparkles, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";

interface SurveyProps {
  onComplete: (prefs: UserPreferences) => void;
}

const CATEGORIES = [
  { id: "restaurant", label: "Dining", description: "Food, bistros, and eateries" },
  { id: "cafe", label: "Cafes", description: "Coffee shops and workspaces" },
  { id: "bar", label: "Nightlife", description: "Bars, clubs, and lounges" },
  { id: "nature", label: "Nature", description: "Parks and outdoor spaces" },
  { id: "event", label: "Events", description: "Workshops, marathons, etc." },
];

const MOODS: Array<{ id: NonNullable<UserPreferences["mood"]>; label: string }> = [
  { id: "chill", label: "Chill" },
  { id: "social", label: "Social" },
  { id: "romantic", label: "Romantic" },
  { id: "adventurous", label: "Adventurous" },
  { id: "work", label: "Work Focus" },
  { id: "family", label: "Family Time" },
];

export default function Survey({ onComplete }: SurveyProps) {
  const [step, setStep] = useState(1);
  const [selectedCats, setSelectedCats] = useState<string[]>([]);
  const [maxCost, setMaxCost] = useState(4);
  const [selectedMood, setSelectedMood] = useState<NonNullable<UserPreferences["mood"]>>("chill");

  const handleToggleCat = (id: string) => {
    setSelectedCats(prev => 
      prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]
    );
  };

  const handleFinish = () => {
    onComplete({
      categories: selectedCats,
      cuisines: [],
      costMax: maxCost,
      womenMode: false,
      mood: selectedMood,
      history: [],
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-xl p-6">
      <div className="bg-card border shadow-2xl rounded-[3rem] w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in duration-500">
        <div className="p-8 md:p-12">
          {step === 1 ? (
            <div className="space-y-8">
              <div className="space-y-4">
                <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
                  <Sparkles size={24} />
                </div>
                <h2 className="text-3xl font-extrabold tracking-tight">What are you in the mood for?</h2>
                <p className="text-muted-foreground text-lg italic leading-relaxed">
                  "Help us understand your vibe so we can suggest the perfect spots."
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {CATEGORIES.map(cat => (
                  <button
                    key={cat.id}
                    onClick={() => handleToggleCat(cat.id)}
                    className={cn(
                      "flex flex-col items-start p-5 rounded-3xl border-2 transition-all text-left group",
                      selectedCats.includes(cat.id)
                        ? "bg-primary border-primary text-primary-foreground shadow-lg shadow-primary/20 scale-[1.02]"
                        : "bg-background border-border hover:border-primary/50"
                    )}
                  >
                    <div className="flex justify-between w-full mb-2">
                      <span className="font-bold text-lg">{cat.label}</span>
                      {selectedCats.includes(cat.id) && <Check size={20} />}
                    </div>
                    <span className={cn(
                      "text-sm leading-snug",
                      selectedCats.includes(cat.id) ? "text-primary-foreground/80" : "text-muted-foreground"
                    )}>
                      {cat.description}
                    </span>
                  </button>
                ))}
              </div>

              <div className="space-y-3">
                <p className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Current mood</p>
                <div className="flex flex-wrap gap-2">
                  {MOODS.map((mood) => (
                    <button
                      key={mood.id}
                      onClick={() => setSelectedMood(mood.id)}
                      className={cn(
                        "px-4 py-2 rounded-xl border text-sm font-semibold transition-all",
                        selectedMood === mood.id
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background border-border hover:border-primary/60",
                      )}
                    >
                      {mood.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={() => setStep(2)}
                disabled={selectedCats.length === 0}
                className="w-full bg-primary text-primary-foreground font-bold py-4 rounded-2xl shadow-xl hover:shadow-primary/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:shadow-none"
              >
                Next Step
                <ArrowRight size={20} />
              </button>
            </div>
          ) : (
            <div className="space-y-8">
              <div className="space-y-4">
                <div className="w-12 h-12 bg-accent/10 rounded-2xl flex items-center justify-center text-accent">
                  <DollarSign size={24} />
                </div>
                <h2 className="text-3xl font-extrabold tracking-tight">Set your budget range</h2>
                <p className="text-muted-foreground text-lg">
                  What's the maximum you're looking to spend per person today?
                </p>
              </div>

              <div className="flex justify-between gap-4 py-8">
                {[1, 2, 3, 4].map(level => (
                  <button
                    key={level}
                    onClick={() => setMaxCost(level)}
                    className={cn(
                      "flex-1 aspect-square rounded-[2rem] border-2 flex flex-col items-center justify-center gap-2 transition-all",
                      maxCost === level
                        ? "bg-accent border-accent text-accent-foreground shadow-xl scale-110"
                        : "bg-background border-border text-muted-foreground hover:border-accent/50"
                    )}
                  >
                    <span className="text-2xl font-black">{"₹".repeat(level)}</span>
                    <span className="text-xs font-bold uppercase tracking-wider opacity-70">
                      {level === 1 ? "Cheap" : level === 2 ? "Fair" : level === 3 ? "Fancy" : "Elite"}
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => setStep(1)}
                  className="flex-1 bg-muted font-bold py-4 rounded-2xl hover:bg-muted/80 transition-all"
                >
                  Back
                </button>
                <button
                  onClick={handleFinish}
                  className="flex-[2] bg-primary text-primary-foreground font-bold py-4 rounded-2xl shadow-xl hover:shadow-primary/20 transition-all flex items-center justify-center gap-2"
                >
                  Get Personal Suggestions
                  <MapPin size={20} />
                </button>
              </div>
            </div>
          )}
        </div>
        
        <div className="bg-muted/30 p-4 border-t flex items-center justify-center gap-2 text-xs font-medium text-muted-foreground uppercase tracking-widest">
           Step {step} of 2
           <div className="flex gap-1 ml-2">
              <div className={cn("w-6 h-1 rounded-full transition-all", step === 1 ? "bg-primary" : "bg-primary/20")} />
              <div className={cn("w-6 h-1 rounded-full transition-all", step === 2 ? "bg-primary" : "bg-primary/20")} />
           </div>
        </div>
      </div>
    </div>
  );
}
