import Sidebar from "./Sidebar";
import Navbar from "./Navbar";
import { UserContext } from "@shared/api";
import { Home, Heart, Calendar, History as HistoryIcon } from "lucide-react";
import { Link as RouterLink } from "react-router-dom";
import React from "react";
import { cn } from "@/lib/utils";
import { useTheme } from "@/context/ThemeContext";

interface LayoutProps {
  children: React.ReactNode;
  context?: UserContext;
}

export default function Layout({ children, context }: LayoutProps) {
  const { womenMode } = useTheme();

  return (
    <div className={cn(
      "min-h-screen bg-background flex transition-colors duration-500",
      womenMode && "women-mode-active"
    )}>
      <div className="hidden md:block">
        <Sidebar />
      </div>
      <div className="flex-1 flex flex-col">
        <Navbar context={context} />
        <main className="p-4 md:p-8 mb-16 md:mb-0">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>

        {/* Mobile Bottom Nav */}
        <div className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-background/80 backdrop-blur-md border-t flex items-center justify-around z-50 px-4">
          <RouterLink to="/" className="p-2 text-primary">
            <Home size={24} />
          </RouterLink>
          <RouterLink to="/pinned" className="p-2 text-muted-foreground">
            <Heart size={24} />
          </RouterLink>
          <RouterLink to="/events" className="p-2 text-muted-foreground">
            <Calendar size={24} />
          </RouterLink>
          <RouterLink to="/history" className="p-2 text-muted-foreground">
            <HistoryIcon size={24} />
          </RouterLink>
        </div>
      </div>
    </div>
  );
}
