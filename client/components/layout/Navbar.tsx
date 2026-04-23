import { Search, MapPin, Bell, User, Cloud, Clock } from "lucide-react";
import { UserContext } from "@shared/api";
import { FormEvent, useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";

interface NavbarProps {
  context?: UserContext;
}

export default function Navbar({ context }: NavbarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [searchText, setSearchText] = useState(searchParams.get("q") || "");

  useEffect(() => {
    setSearchText(searchParams.get("q") || "");
  }, [searchParams]);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = searchText.trim();
    if (location.pathname !== "/") {
      navigate(query ? `/?q=${encodeURIComponent(query)}` : "/");
      return;
    }
    const next = new URLSearchParams(searchParams);
    if (query) next.set("q", query);
    else next.delete("q");
    const nextQuery = next.toString();
    navigate(nextQuery ? `/?${nextQuery}` : "/");
  };

  return (
    <header className="h-16 border-b bg-background/80 backdrop-blur-md sticky top-0 z-10 px-4 md:px-8 flex items-center justify-between">
      <div className="flex items-center gap-6 flex-1">
        <form onSubmit={handleSearch} className="relative max-w-md w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
          <input
            type="text"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Search places, vibes, or events..."
            className="w-full pl-10 pr-20 py-2 bg-muted/50 border-none rounded-full text-sm focus:ring-2 focus:ring-primary/20 transition-all"
          />
          <button
            type="submit"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 text-xs font-semibold px-3 py-1.5 rounded-full bg-primary text-primary-foreground"
          >
            Go
          </button>
        </form>
        
        {context && (
          <div className="flex items-center gap-4 text-xs font-medium text-muted-foreground">
            <div className="flex items-center gap-1.5 bg-muted/50 px-3 py-1.5 rounded-full">
              <MapPin size={14} className="text-primary" />
              <span>{context.location.name}</span>
            </div>
            <div className="flex items-center gap-1.5 bg-muted/50 px-3 py-1.5 rounded-full">
              <Cloud size={14} className="text-blue-500" />
              <span>{context.weather}</span>
            </div>
            <div className="flex items-center gap-1.5 bg-muted/50 px-3 py-1.5 rounded-full">
              <Clock size={14} className="text-amber-500" />
              <span>{context.time}</span>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center gap-4">
        <button className="p-2 hover:bg-muted rounded-full relative transition-colors">
          <Bell size={20} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-background"></span>
        </button>
        <div className="flex items-center gap-3 pl-2 border-l ml-2">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-semibold leading-none">Aashika</p>
            <p className="text-[10px] text-muted-foreground mt-1 uppercase tracking-wider">Premium Member</p>
          </div>
          <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
            <User size={20} />
          </div>
        </div>
      </div>
    </header>
  );
}
