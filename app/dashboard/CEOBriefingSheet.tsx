'use client';

import { useState, useEffect } from 'react';
import { Loader2, FileText, RefreshCw, AlertCircle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ReactMarkdown from 'react-markdown';

interface CEOBriefingSheetProps {
  onClose: () => void;
  onSwitchToTasks?: () => void;
}

export default function CEOBriefingSheet({ onClose, onSwitchToTasks }: CEOBriefingSheetProps) {
  const [currentDay, setCurrentDay] = useState<string>(new Date().toLocaleDateString('en-US', { weekday: 'long' }));
  const [briefingContent, setBriefingContent] = useState<string>('## CEO Daily Briefing\n\n* System is ready.\n* Intelligence gathering in progress.\n* No critical alerts for this hour.');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch CEO briefing from the generator endpoint
  const fetchBriefing = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch('http://localhost:8000/api/briefing/ceo_briefing_generator');

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      if (data.success && data.content) {
        setBriefingContent(data.content);
        setCurrentDay(new Date().toLocaleDateString('en-US', { weekday: 'long' }));
      } else {
        setError('Failed to generate briefing content');
      }
    } catch (err: any) {
      console.error('Error fetching CEO briefing:', err);
      setError(`Could not connect to backend: ${err.message}`);
      // Set fallback content
      setBriefingContent('## CEO Daily Briefing\n\n* System is ready.\n* Intelligence gathering in progress.\n* No critical alerts for this hour.');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle refresh - regenerate the briefing
  const handleRefresh = async () => {
    try {
      setIsRefreshing(true);
      setError(null);

      const response = await fetch('http://localhost:8000/api/briefing/ceo_briefing_generator');

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      if (data.success && data.content) {
        setBriefingContent(data.content);
        setCurrentDay(new Date().toLocaleDateString('en-US', { weekday: 'long' }));
      } else {
        setError('Failed to regenerate briefing');
      }
    } catch (err: any) {
      console.error('Error refreshing briefing:', err);
      setError(`Could not refresh: ${err.message}`);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Fetch briefing on component mount
  useEffect(() => {
    fetchBriefing();
  }, []);

  return (
    <div className="flex h-full flex-col bg-slate-950" style={{ height: '100%', overflowY: 'auto', zIndex: 10 }}>
      {/* Header with Dynamic Day */}
      <div className="mb-6 sticky top-0 bg-slate-950 z-10 pb-4 border-b border-white/10">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-3">
            {/* Live pulse dot */}
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </span>
            <h2 className="text-xl font-bold text-blue-400 tracking-tight drop-shadow-[0_0_10px_rgba(59,130,246,0.5)]">
              {currentDay} CEO Briefing
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <Button
              onClick={handleRefresh}
              disabled={isRefreshing || isLoading}
              size="sm"
              variant="outline"
              className="gap-2 h-8"
            >
              {isRefreshing || isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            <Button
              onClick={onClose}
              size="sm"
              variant="ghost"
              className="h-8 w-8 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-400" />
            <p className="text-white/70">Generating CEO Briefing...</p>
          </div>
        </div>
      )}

      {/* Error State */}
      {error && !isLoading && (
        <div className="flex-1 overflow-y-auto bg-[#030712] rounded-lg p-4 min-h-[400px] border border-blue-500/20">
          <div className="bg-rose-900/20 border border-rose-500/30 rounded-lg p-4 mb-4">
            <p className="text-rose-400 text-sm font-medium">⚠️ {error}</p>
          </div>
          <pre className="whitespace-pre-wrap font-sans text-slate-100 text-sm leading-7 font-semibold antialiased">
            {briefingContent}
          </pre>
        </div>
      )}

      {/* Content in scrollable div with high-contrast visibility */}
      {!isLoading && !error && (
        <div className="flex-1 overflow-y-auto bg-[#030712] rounded-lg p-4 min-h-[400px] border border-blue-500/20">
          <div className="prose prose-invert prose-sm max-w-none">
            <ReactMarkdown
              components={{
                h2: ({ node, ...props }) => (
                  <h2 className="text-blue-400 font-bold text-lg mt-4 mb-2 border-b border-white/10 pb-1" {...props} />
                ),
                h3: ({ node, ...props }) => (
                  <h3 className="text-emerald-400 font-semibold text-base mt-3 mb-1" {...props} />
                ),
                p: ({ node, ...props }) => (
                  <p className="text-slate-100 leading-7 mb-2" {...props} />
                ),
                ul: ({ node, ...props }) => (
                  <ul className="list-disc list-outside ml-4 space-y-1 my-2" {...props} />
                ),
                ol: ({ node, ...props }) => (
                  <ol className="list-decimal list-outside ml-4 space-y-1 my-2" {...props} />
                ),
                li: ({ node, ...props }) => (
                  <li className="text-slate-100 pl-1" {...props} />
                ),
                strong: ({ node, ...props }) => (
                  <strong className="font-bold text-white" {...props} />
                ),
                em: ({ node, ...props }) => (
                  <em className="text-slate-300" {...props} />
                ),
                a: ({ node, ...props }) => (
                  <a className="text-blue-400 hover:text-blue-300 underline" {...props} />
                ),
              }}
            >
              {briefingContent}
            </ReactMarkdown>
          </div>
          
          {/* Actionable Items Highlight */}
          {briefingContent.toLowerCase().includes('unpaid invoice') && (
            <button
              onClick={() => {
                onClose();
                window.dispatchEvent(
                  new CustomEvent('set-dashboard-tab', {
                    detail: { tab: 'tasks', filter: 'unpaid' }
                  })
                );
              }}
              className="mt-4 w-full bg-amber-900/20 border border-amber-500/50 rounded-lg p-3 flex items-start gap-3 hover:bg-yellow-500/20 hover:border-amber-400 hover:shadow-[0_0_15px_rgba(251,191,36,0.3)] transition-all cursor-pointer text-left"
            >
              <AlertCircle className="h-5 w-5 text-amber-400 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-amber-400 font-semibold text-sm">Action Required</p>
                <p className="text-amber-200/80 text-sm mt-0.5">
                  There are unpaid invoices requiring your attention. Click to view.
                </p>
              </div>
            </button>
          )}

          {/* Bottom Close Button */}
          <div className="mt-6 pt-4 border-t border-white/10">
            <Button onClick={onClose} variant="outline" className="w-full">
              Close Briefing
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
