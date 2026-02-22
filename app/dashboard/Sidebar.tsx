'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Home, Archive, Phone, Menu, Loader2, Sparkles } from 'lucide-react'; // Added missing icons
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Sidebar() {
  const [mounted, setMounted] = useState(false);
  const [isBriefingLoading, setIsBriefingLoading] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Dispatch event to trigger Daily Briefing in DashboardPage
  const handleDailyBriefing = async () => {
    setIsBriefingLoading(true);
    // Dispatch custom event for dashboard page to listen to
    window.dispatchEvent(new CustomEvent('daily-briefing'));
    // Reset loading state after a delay for UI feedback
    setTimeout(() => setIsBriefingLoading(false), 2000);
  };

  const isActive = (path: string) => pathname === path;

  if (!mounted) {
    return (
      <div className="flex h-full flex-col p-4 border-r bg-background">
        <div className="mb-8">
          <div className="h-8 w-32 animate-pulse rounded bg-muted" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col p-4 border-r bg-background">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-xl font-bold tracking-tight">Digital FTE</h1>
        <p className="text-xs text-muted-foreground">Command Center</p>
      </div>

      {/* Navigation */}
      <nav className="flex-1">
        <ul className="space-y-2">

          <li>
            {/* <Link href="/dashboard/vault">
              <Button
                variant={isActive('/dashboard/vault') ? 'default' : 'ghost'}
                className="w-full justify-start"
              >
                <Archive className="mr-2 h-4 w-4" />
                Action Center
              </Button>
            </Link> */}
          </li>
        </ul>
      </nav>

      {/* Bottom Section */}
      <div className="mt-auto space-y-4 pt-4">
        {/* Daily Briefing Button */}
        <div className="relative group">
          <Button
            variant="outline"
            onClick={handleDailyBriefing}
            disabled={isBriefingLoading}
            className="w-full justify-start bg-white/5 border-white/10 text-foreground hover:bg-accent hover:text-accent-foreground shadow-[0_0_15px_rgba(251,191,36,0.1)] transition-all duration-300"
          >
            {isBriefingLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="mr-2 h-4 w-4 text-amber-400" />
            )}
            Daily Briefing
          </Button>

          {/* Tooltip */}
          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1.5 bg-popover border rounded-md text-xs opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 pointer-events-none">
            Get AI Summary
            <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-4 border-transparent border-t-popover"></div>
          </div>
        </div>

        {/* System Health Pulse Indicator */}
        <div className="flex items-center gap-3 rounded-lg bg-green-500/10 px-3 py-2 border border-green-500/20">
          <div className="relative flex h-2 w-2">
            <div className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></div>
            <div className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></div>
          </div>
          <span className="text-xs font-medium text-green-600 dark:text-green-400">System Operational</span>
        </div>
      </div>
    </div>
  );
}