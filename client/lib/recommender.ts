import { Place, UserContext, UserPreferences } from "@shared/api";
import { getAdjustedSafety } from "@/lib/womenSafety";

const MOCK_PLACES: Place[] = [
  {
    id: "1",
    name: "Kala Ghoda Coffee Co.",
    category: "cafe",
    rating: 4.7,
    reviewsCount: 1890,
    safetyScore: 9,
    costLevel: 1,
    distance: "0.4km",
    tags: ["Work-friendly", "Fast WiFi", "South Bombay"],
    cuisines: ["Coffee", "Bakery"],
    imageUrl: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&q=80&w=800",
    explanation: "Very close to your area with strong reviews for work sessions and coffee.",
    isSafeForWomen: true,
  },
  {
    id: "2",
    name: "Bandra Seaface Social",
    category: "bar",
    rating: 4.4,
    reviewsCount: 1320,
    safetyScore: 8,
    costLevel: 3,
    distance: "2.8km",
    tags: ["Sea View", "Nightlife", "Group Friendly"],
    cuisines: ["Asian Fusion", "Cocktails"],
    imageUrl: "https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&q=80&w=800",
    explanation: "Popular evening option around Bandra, matching your nightlife preference.",
    isSafeForWomen: true,
  },
  {
    id: "3",
    name: "Trishna Fort",
    category: "restaurant",
    rating: 4.6,
    reviewsCount: 2760,
    safetyScore: 8,
    costLevel: 3,
    distance: "1.1km",
    tags: ["Seafood", "Iconic", "Family Friendly"],
    cuisines: ["Seafood", "Coastal"],
    imageUrl: "https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&q=80&w=800",
    explanation: "Highly rated Mumbai seafood pick with consistently strong safety feedback.",
    isSafeForWomen: true,
  },
  {
    id: "4",
    name: "Marine Drive Sunrise Run",
    category: "event",
    rating: 4.8,
    reviewsCount: 920,
    safetyScore: 9,
    costLevel: 1,
    distance: "1.9km",
    tags: ["Outdoor", "Community", "Fitness"],
    imageUrl: "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&q=80&w=800",
    explanation: "Morning community run near Marine Drive fits an active routine.",
    isSafeForWomen: true,
    events: [{
      id: "e1",
      title: "Marine Drive 5K",
      type: "marathon",
      date: "Sunday, 6:30 AM",
      location: "Marine Drive Promenade"
    }]
  },
  {
    id: "5",
    name: "Dockyard Late Night Lounge",
    category: "bar",
    rating: 4.1,
    reviewsCount: 510,
    safetyScore: 5,
    costLevel: 4,
    distance: "4.6km",
    tags: ["Live Music", "Late Night", "Premium"],
    cuisines: ["Tapas"],
    imageUrl: "https://images.unsplash.com/photo-1485872299829-c673f5194813?auto=format&fit=crop&q=80&w=800",
    explanation: "Great music and ambience, but safety confidence is weaker at late hours.",
    isSafeForWomen: false,
  },
  {
    id: "6",
    name: "Prithvi Cafe Juhu",
    category: "cafe",
    rating: 4.7,
    reviewsCount: 3420,
    safetyScore: 9,
    costLevel: 2,
    distance: "3.1km",
    tags: ["Open Air", "Art Crowd", "Casual"],
    cuisines: ["Cafe", "Snacks"],
    imageUrl: "https://images.unsplash.com/photo-1453614512568-c4024d13c247?auto=format&fit=crop&q=80&w=800",
    explanation: "A trusted Juhu cafe with high ratings and reliable women-safety sentiment.",
    isSafeForWomen: true,
  },
  {
    id: "7",
    name: "Soam Babulnath",
    category: "restaurant",
    rating: 4.5,
    reviewsCount: 1980,
    safetyScore: 8,
    costLevel: 2,
    distance: "1.4km",
    tags: ["Vegetarian", "Gujarati", "Family"],
    cuisines: ["Gujarati", "Vegetarian"],
    imageUrl: "https://images.unsplash.com/photo-1541544741938-0af808871cc0?auto=format&fit=crop&q=80&w=800",
    explanation: "Popular vegetarian option with strong local trust and safe neighborhood traffic.",
    isSafeForWomen: true,
  },
  {
    id: "8",
    name: "Powai Lake Promenade",
    category: "park",
    rating: 4.3,
    reviewsCount: 1640,
    safetyScore: 7,
    costLevel: 1,
    distance: "6.8km",
    tags: ["Lake View", "Walk", "Sunset"],
    imageUrl: "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&q=80&w=800",
    explanation: "Great for low-cost outdoor time and evening walks around Powai.",
    isSafeForWomen: true,
  },
  {
    id: "9",
    name: "Lower Parel Taproom",
    category: "bar",
    rating: 4.2,
    reviewsCount: 980,
    safetyScore: 6,
    costLevel: 3,
    distance: "3.7km",
    tags: ["Craft Beer", "Crowded", "Weekend"],
    cuisines: ["Bar Bites"],
    imageUrl: "https://images.unsplash.com/photo-1572116469696-31de0f17cc34?auto=format&fit=crop&q=80&w=800",
    explanation: "Strong social vibe and reviews, though safety confidence is moderate at late night.",
    isSafeForWomen: false,
  },
  {
    id: "10",
    name: "Versova Pottery Collective",
    category: "event",
    rating: 4.6,
    reviewsCount: 430,
    safetyScore: 8,
    costLevel: 2,
    distance: "5.2km",
    tags: ["Workshop", "Creative", "Weekend"],
    imageUrl: "https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&q=80&w=800",
    explanation: "Upcoming pottery workshop in Versova for a safe and creative daytime outing.",
    isSafeForWomen: true,
    events: [{
      id: "e2",
      title: "Saturday Pottery Workshop",
      type: "pottery",
      date: "Saturday, 11:00 AM",
      location: "Versova Art Lane"
    }]
  },
  {
    id: "11",
    name: "Phoenix Palladium Food Court",
    category: "mall",
    rating: 4.4,
    reviewsCount: 2250,
    safetyScore: 8,
    costLevel: 2,
    distance: "2.6km",
    tags: ["Indoor", "Multi-cuisine", "Family"],
    cuisines: ["Indian", "Asian", "Fast Food"],
    imageUrl: "https://images.unsplash.com/photo-1519567241046-7f570eee3ce6?auto=format&fit=crop&q=80&w=800",
    explanation: "Reliable indoor option for heat/rain with broad cuisine choices and monitored premises.",
    isSafeForWomen: true,
  },
  {
    id: "12",
    name: "BKC Morning Yoga Circle",
    category: "event",
    rating: 4.4,
    reviewsCount: 360,
    safetyScore: 9,
    costLevel: 1,
    distance: "4.1km",
    tags: ["Wellness", "Community", "Morning"],
    imageUrl: "https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&q=80&w=800",
    explanation: "Community yoga event in BKC with strong daytime safety sentiment.",
    isSafeForWomen: true,
    events: [{
      id: "e3",
      title: "Sunrise Yoga Session",
      type: "workshop",
      date: "Tomorrow, 7:00 AM",
      location: "BKC Central Park"
    }]
  }
];

export const getRecommendations = (
  context: UserContext,
  preferences: UserPreferences
): Place[] => {
  // ML Ranking System
  return MOCK_PLACES
    .map(place => {
      const adjustedSafety = getAdjustedSafety(place);
      let score = 0;

      // 1. Context Matching (Contextual Intelligence)
      const distNum = parseFloat(place.distance);
      if (distNum < 0.5) score += 50;
      else if (distNum < 1.0) score += 20;

      // 2. User Preference Matching (Survey & History)
      if (preferences.categories.includes(place.category)) score += 100;
      
      // Cuisine Matching (Crucial update)
      if (preferences.cuisines && place.cuisines) {
        const matches = place.cuisines.filter(c => preferences.cuisines.includes(c));
        score += matches.length * 150; // High boost for cuisine match
      }

      // Cost Matching
      if (place.costLevel <= preferences.costMax) {
        score += 30;
        if (place.costLevel === preferences.costMax) score += 20;
      } else {
        score -= 500; 
      }

      // 3. Safety Check
      if (preferences.womenMode && !adjustedSafety.isSafeForWomen) {
        score -= 1000;
      } else if (adjustedSafety.isSafeForWomen) {
        score += 40;
      }

      // 4. Quality Signals
      score += place.rating * 10;
      score += Math.min(place.reviewsCount / 100, 20);

      return { ...place, ...adjustedSafety, score };
    })
    .filter(p => p.score > -200) 
    .sort((a, b) => (b as any).score - (a as any).score);
};

export const detectContext = async (): Promise<UserContext> => {
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  return {
    location: {
      lat: 18.9388,
      lng: 72.8354,
      name: "Fort, Mumbai"
    },
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    weather: "Humid, 31°C",
    intent: "Looking for a safe and convenient evening plan"
  };
};

export const getPlaceById = (placeId: string): Place | undefined => {
  const place = MOCK_PLACES.find((item) => item.id === placeId);
  if (!place) return undefined;
  const adjustedSafety = getAdjustedSafety(place);
  return { ...place, ...adjustedSafety };
};
