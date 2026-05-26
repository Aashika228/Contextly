import Layout from "@/components/layout/Layout";
import { useEffect, useState } from "react";
import { Place, UserContext, UserPreferences } from "@shared/api";
import { detectContext, getPlaceById, getRecommendations } from "@/lib/recommender";
import { Link, useNavigate, useParams } from "react-router-dom";
import { addPlaceToHistory, getPlaceFromHistory } from "@/lib/history";
import { ArrowLeft, MapPin, Shield, Star, Wallet, Heart } from "lucide-react";
import { isPlacePinned, togglePin, onPinnedPlacesChange } from "@/lib/pinned";
import { cn } from "@/lib/utils";

export default function PlaceDetails() {
  const { placeId } = useParams();
  const navigate = useNavigate();
  const [context, setContext] = useState<UserContext | undefined>();
  const [place, setPlace] = useState<Place | undefined>();
  const [pinned, setPinned] = useState(false);

  useEffect(() => {
    async function init() {
      const detectedContext = await detectContext();
      setContext(detectedContext);
    }
    init();
  }, []);

  useEffect(() => {
    async function loadPlace() {
      if (!placeId) return;
      let found = await getPlaceById(placeId);
      if (!found) {
        found = getPlaceFromHistory(placeId);
      }
      if (!found) {
        const liveContext = await detectContext();
        const broadPrefs: UserPreferences = {
          categories: [],
          cuisines: [],
          costMax: 4,
          womenMode: false,
          history: [],
        };
        await getRecommendations(liveContext, broadPrefs);
        found = await getPlaceById(placeId);
        if (!found) {
          found = getPlaceFromHistory(placeId);
        }
      }
      setPlace(found);
      setPinned(found ? isPlacePinned(found.id) : false);
      if (found) {
        addPlaceToHistory(found.id, found.name, found);
      }
    }
    void loadPlace();
  }, [placeId]);

  useEffect(() => {
    return onPinnedPlacesChange(() => {
      if (place) setPinned(isPlacePinned(place.id));
    });
  }, [place]);

  const handlePin = () => {
    if (!place) return;
    const nowPinned = togglePin(place);
    setPinned(nowPinned);
  };

  if (!place) {
    return (
      <Layout context={context}>
        <div className="py-20 text-center space-y-4">
          <h2 className="text-2xl font-bold">Place not found</h2>
          <button
            onClick={() => navigate("/")}
            className="px-5 py-2 rounded-xl bg-primary text-primary-foreground font-semibold"
          >
            Back to Explore
          </button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout context={context}>
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border hover:bg-muted/30"
          >
            <ArrowLeft size={16} />
            Back
          </button>
          <div className="flex items-center gap-3">
            <button
              onClick={handlePin}
              className={cn(
                "inline-flex items-center gap-2 px-5 py-2 rounded-xl font-semibold transition-all",
                pinned
                  ? "bg-red-500 text-white shadow-lg shadow-red-500/30"
                  : "border hover:bg-muted/30"
              )}
            >
              <Heart size={16} fill={pinned ? "currentColor" : "none"} />
              {pinned ? "Pinned" : "Pin"}
            </button>
            <Link to="/history" className="text-primary font-semibold hover:underline">
              View history
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="rounded-3xl overflow-hidden border bg-card">
            <img src={place.imageUrl} alt={place.name} className="w-full h-[380px] object-cover" />
          </div>

          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-black tracking-tight">{place.name}</h1>
              <p className="text-muted-foreground mt-2">{place.explanation}</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-2xl border p-4 bg-card">
                <div className="text-xs uppercase font-semibold text-muted-foreground mb-1">Rating</div>
                <div className="flex items-center gap-2 font-bold text-lg">
                  <Star size={16} className="text-amber-500" />
                  {place.rating} ({place.reviewsCount} reviews)
                </div>
              </div>
              <div className="rounded-2xl border p-4 bg-card">
                <div className="text-xs uppercase font-semibold text-muted-foreground mb-1">Distance</div>
                <div className="flex items-center gap-2 font-bold text-lg">
                  <MapPin size={16} className="text-primary" />
                  {place.distance}
                </div>
              </div>
              <div className="rounded-2xl border p-4 bg-card">
                <div className="text-xs uppercase font-semibold text-muted-foreground mb-1">Budget</div>
                <div className="flex items-center gap-2 font-bold text-lg">
                  <Wallet size={16} className="text-primary" />
                  {"₹".repeat(place.costLevel)}
                </div>
              </div>
              <div className="rounded-2xl border p-4 bg-card">
                <div className="text-xs uppercase font-semibold text-muted-foreground mb-1">Women Safety</div>
                <div className="flex items-center gap-2 font-bold text-lg">
                  <Shield size={16} className="text-women" />
                  {place.safetyScore}/10
                </div>
              </div>
            </div>

            <div>
              <h2 className="font-bold mb-3">Tags</h2>
              <div className="flex flex-wrap gap-2">
                {place.tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-xs px-3 py-1 rounded-full bg-muted text-muted-foreground font-semibold"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {place.cuisines && place.cuisines.length > 0 && (
              <div>
                <h2 className="font-bold mb-3">Cuisines</h2>
                <p className="text-muted-foreground">{place.cuisines.join(", ")}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
