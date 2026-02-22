'use client';

import { ReactNode } from 'react';
import Sidebar from './Sidebar';
import SensesPanel from './SensesPanel';
import ChatWidget from '@/components/ChatWidget';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative h-screen overflow-hidden bg-black text-white">
      {/* Fixed Left Sidebar - Positioned separately */}
      <div className="fixed left-0 top-0 h-full w-[260px] border-r border-white/10 bg-white/5 backdrop-blur-xl overflow-y-auto z-50">
        <Sidebar />
      </div>

      {/* Main Content Area - With left margin to accommodate sidebar */}
      <div className="ml-[260px] grid grid-cols-[1fr_340px] h-full">
        {/* Center Column - Flexible width, overflow-y-auto, p-6 padding */}
        <div className="overflow-y-auto p-6">
          {children}
        </div>

        {/* Right Sidebar (System Senses) - Fixed width 340px */}
        <div className="border-l border-white/10 bg-white/5 backdrop-blur-xl overflow-y-auto">
          <SensesPanel />
        </div>
      </div>

      {/* Floating Chat Widget */}
      <ChatWidget />
    </div>
  );
}