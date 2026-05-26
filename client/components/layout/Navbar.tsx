import { Search, MapPin, Bell, User, Cloud, Clock, Sun, Moon } from "lucide-react";
import { UserContext } from "@shared/api";
import { FormEvent, useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useTheme } from "@/context/ThemeContext";
import { cn } from "@/lib/utils";

interface NavbarProps {
  context?: UserContext;
}

export default function Navbar({ context }: NavbarProps) {
  const { isDark, toggleTheme } = useTheme();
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
    <header className="h-20 glass sticky top-0 z-50 px-4 md:px-8 flex items-center justify-between border-b-0 shadow-none">
      <div className="flex items-center gap-6 flex-1">
        <form onSubmit={handleSearch} className="relative max-w-md w-full group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" size={18} />
          <input
            type="text"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Search places, vibes, or events..."
            className="w-full pl-12 pr-20 py-2.5 bg-muted/30 border border-transparent rounded-2xl text-sm focus:ring-4 focus:ring-primary/10 focus:bg-background focus:border-primary/20 transition-all placeholder:text-muted-foreground/60"
          />
          <button
            type="submit"
            className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-bold px-4 py-1.5 rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/20 hover:scale-105 active:scale-95 transition-all"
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

      <div className="flex items-center gap-2 md:gap-4">
        <button 
          onClick={toggleTheme}
          className="p-2.5 hover:bg-muted rounded-2xl transition-all active:scale-90 text-muted-foreground hover:text-foreground"
          title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
        >
          {isDark ? <Sun size={20} className="animate-in spin-in-90 duration-500" /> : <Moon size={20} className="animate-in spin-in-90 duration-500" />}
        </button>
        
        <button className="p-2.5 hover:bg-muted rounded-2xl relative transition-all active:scale-90 text-muted-foreground hover:text-foreground">
          <Bell size={20} />
          <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-accent rounded-full border-2 border-background animate-pulse"></span>
        </button>

        <div className="flex items-center gap-3 pl-4 border-l ml-2 border-border/50">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-bold leading-none">Aashika</p>
            <p className="text-[10px] text-primary font-black mt-1 uppercase tracking-widest bg-primary/10 px-2 py-0.5 rounded-md">Premium</p>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-primary to-accent p-[1px] shadow-lg shadow-primary/10">
            <div className="w-full h-full rounded-[14px] bg-background flex items-center justify-center text-primary">
              <User size={22} />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
