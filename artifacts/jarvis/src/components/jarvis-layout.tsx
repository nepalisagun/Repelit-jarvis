import { useState } from "react";
import { Link, useLocation } from "wouter";
import { MessageSquare, Monitor, FolderOpen, Gamepad2, TrendingUp, BookOpen, Printer, Brain, Cpu, Code2, Settings } from "lucide-react";
import { useGetSystemStats, useGetJarvisStatus } from "@workspace/api-client-react";

interface JarvisLayoutProps {
  children: React.ReactNode;
}

export default function JarvisLayout({ children }: JarvisLayoutProps) {
  const [location] = useLocation();
  const [isExpanded, setIsExpanded] = useState(false);
  const { data: stats } = useGetSystemStats();
  const { data: status } = useGetJarvisStatus();

  const navItems = [
    { href: "/", icon: MessageSquare, label: "JARVIS" },
    { href: "/system", icon: Monitor, label: "SYSTEM" },
    { href: "/files", icon: FolderOpen, label: "FILES" },
    { href: "/controls", icon: Gamepad2, label: "CONTROLS" },
    { href: "/market", icon: TrendingUp, label: "MARKET" },
    { href: "/models", icon: Brain, label: "MODELS" },
    { href: "/gpio", icon: Cpu, label: "GPIO" },
    { href: "/scripts", icon: Code2, label: "SCRIPTS" },
    { href: "/print", icon: Printer, label: "PRINT" },
    { href: "/docs", icon: BookOpen, label: "DOCS" },
    { href: "/settings", icon: Settings, label: "SETTINGS" },
  ];

  return (
    <div className="flex h-screen w-full bg-background text-foreground overflow-hidden">
      <div 
        className={`flex flex-col h-full bg-background/80 backdrop-blur-md border-r border-primary/20 transition-all duration-300 z-50 relative ${isExpanded ? "w-[200px]" : "w-[64px]"}`}
        onMouseEnter={() => setIsExpanded(true)}
        onMouseLeave={() => setIsExpanded(false)}
      >
        <div className="absolute top-0 left-0 w-full h-[1px] bg-primary/30 animate-pulse-glow" />
        
        <div className="flex-1 py-6 flex flex-col gap-2 overflow-y-auto overflow-x-hidden custom-scrollbar">
          {navItems.map((item) => {
            const isActive = location === item.href;
            return (
              <Link key={item.href} href={item.href} className={`flex items-center h-12 px-4 whitespace-nowrap transition-colors ${isActive ? "bg-primary/10 text-primary border-l-2 border-primary" : "text-primary/50 hover:text-primary hover:bg-primary/5 border-l-2 border-transparent"}`} data-testid={`nav-${item.label.toLowerCase()}`}>
                <item.icon className="w-6 h-6 min-w-[24px] shrink-0" />
                <span className={`ml-4 font-mono tracking-widest text-sm transition-opacity duration-300 ${isExpanded ? "opacity-100" : "opacity-0"}`}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>

        <div className="mt-auto p-4 border-t border-primary/20 bg-primary/5">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-none border border-primary/30 bg-primary/10 flex items-center justify-center shrink-0">
              <span className="text-[10px] font-bold text-primary tracking-tighter">PI</span>
            </div>
            <div className={`flex flex-col transition-opacity duration-300 overflow-hidden ${isExpanded ? "opacity-100 w-full" : "opacity-0 w-0"}`}>
              <div className="text-[10px] text-primary/70 tracking-widest truncate">{stats?.hostname || "UNKNOWN"}</div>
              <div className="flex items-center gap-1.5 mt-1">
                <div className={`w-1.5 h-1.5 rounded-full ${status?.ollamaReachable ? "bg-green-500 shadow-[0_0_5px_#22c55e]" : "bg-red-500 shadow-[0_0_5px_#ef4444]"}`} />
                <span className="text-[8px] text-primary/50 tracking-widest">OLLAMA</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="flex-1 overflow-auto relative">
        {children}
      </div>
    </div>
  );
}
