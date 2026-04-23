import { Home, MapPin, History as HistoryIcon, Calendar, Heart, Shield, Settings } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import React from "react";

const navItems = [
  { icon: Home, label: "Explore", path: "/" },
  { icon: Heart, label: "Pinned", path: "/pinned" },
  { icon: HistoryIcon, label: "History", path: "/history" },
  { icon: Calendar, label: "Events", path: "/events" },
];

export default function Sidebar() {
  const location = useLocation();

  return (
    <aside className="w-64 border-r bg-sidebar h-screen flex flex-col sticky top-0">
      <div className="p-6">
        <div className="flex items-center gap-2 text-primary font-bold text-xl tracking-tight">
          <div className="bg-primary text-primary-foreground p-1.5 rounded-lg">
            <MapPin size={24} />
          </div>
          <span>Contextly</span>
        </div>
      </div>

      <nav className="flex-1 px-4 space-y-2 mt-4">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group",
              location.pathname === item.path
                ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            )}
          >
            <item.icon size={20} className={cn(
              location.pathname === item.path ? "text-primary-foreground" : "text-muted-foreground group-hover:text-primary"
            )} />
            <span className="font-medium">{item.label}</span>
          </Link>
        ))}
      </nav>

      <div className="p-4 border-t">
        <div className="bg-primary/5 rounded-2xl p-4 border border-primary/10">
          <div className="flex items-center gap-2 text-primary font-semibold mb-2">
            <Shield size={18} />
            <span className="text-sm">Safety Priority</span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            AI-driven safety checks active for all suggested locations.
          </p>
        </div>
        
        <button className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-muted-foreground hover:bg-sidebar-accent w-full mt-4 transition-colors">
          <Settings size={20} />
          <span className="font-medium text-sm">Settings</span>
        </button>
      </div>
    </aside>
  );
}
