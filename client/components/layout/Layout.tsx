import Sidebar from "./Sidebar";
import Navbar from "./Navbar";
import ChatBot from "@/components/ChatBot";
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
  const { womenMode, isDark } = useTheme();

  return (
    <div className={cn(
      "min-h-screen bg-background flex transition-all duration-500 selection:bg-primary/20",
      womenMode && "women-mode-active"
    )}>
      {/* Background decoration */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[10%] -right-[10%] w-[40%] h-[40%] rounded-full bg-primary/5 blur-[120px] animate-glow" />
        <div className="absolute -bottom-[10%] -left-[10%] w-[40%] h-[40%] rounded-full bg-accent/5 blur-[120px] animate-glow" />
      </div>

      <div className="hidden md:block relative z-10">
        <Sidebar />
      </div>
      <div className="flex-1 flex flex-col relative z-10">
        <Navbar context={context} />
        <main className="p-4 md:p-8 mb-16 md:mb-0">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>

        <ChatBot context={context} />

        {/* Mobile Bottom Nav */}
        <div className="md:hidden fixed bottom-4 left-4 right-4 h-16 glass rounded-2xl flex items-center justify-around z-50 px-4 border border-white/10 shadow-2xl">
          <RouterLink to="/" className="p-2 text-primary transition-transform active:scale-90">
            <Home size={24} />
          </RouterLink>
          <RouterLink to="/pinned" className="p-2 text-muted-foreground hover:text-primary transition-all active:scale-90">
            <Heart size={24} />
          </RouterLink>
          <RouterLink to="/events" className="p-2 text-muted-foreground hover:text-primary transition-all active:scale-90">
            <Calendar size={24} />
          </RouterLink>
          <RouterLink to="/history" className="p-2 text-muted-foreground hover:text-primary transition-all active:scale-90">
            <HistoryIcon size={24} />
          </RouterLink>
        </div>
      </div>
    </div>
  );
}
