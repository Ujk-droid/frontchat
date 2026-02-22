'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, useSpring, useTransform, animate } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Activity, AlertTriangle, CheckCircle, Clock, Wifi, WifiOff, Mail, Globe, BarChart3, MessageCircle, Loader2, Cpu, MemoryStick, Server, DollarSign, TrendingUp, Trash2 } from 'lucide-react';
import { getSystemHealth, getIntelligenceLogs, getFinancialsSummary } from '@/lib/api';

export default function SensesPanel() {
  const [systemHealth, setSystemHealth] = useState<any>(null);
  const [intelligenceLogs, setIntelligenceLogs] = useState<any[]>([]);
  const [financialsData, setFinancialsData] = useState<any>(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [logsLoading, setLogsLoading] = useState(true);
  const [isRetrying, setIsRetrying] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [hasError, setHasError] = useState(false);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [displayRevenue, setDisplayRevenue] = useState(0);
  
  const logsEndRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const isRequestInProgress = useRef(false);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    loadSystemData();
    // Auto-refresh every 30 seconds for real-time updates (reduced from 20s to prevent WinError 10060 Connection Timeout)
    const interval = setInterval(loadSystemData, 30000);
    return () => {
      isMounted.current = false;
      clearInterval(interval);
    };
  }, []);

  // Auto-scroll logs to bottom when they update
  useEffect(() => {
    if (logsEndRef.current && scrollAreaRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [intelligenceLogs]);

  // Count-up animation for revenue
  useEffect(() => {
    if (financialsData?.connected && financialsData.revenue_this_week !== undefined) {
      const controls = animate(displayRevenue, financialsData.revenue_this_week, {
        duration: 1.5,
        ease: 'easeOut',
        onUpdate: (value) => setDisplayRevenue(Math.floor(value)),
      });
      return () => controls.stop();
    }
  }, [financialsData?.revenue_this_week]);

  // Listen for online/offline events
  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const loadSystemData = useCallback(async (isRetry: boolean = false) => {
    // Prevent duplicate requests
    if (isRequestInProgress.current) {
      return;
    }
    isRequestInProgress.current = true;

    try {
      // Check if browser is online
      if (!navigator.onLine) {
        setIsOffline(true);
        setHasError(true);
        if (isMounted.current) {
          setSystemHealth(null);
          setIntelligenceLogs([]);
          setFinancialsData(null);
        }
        return;
      }

      setIsOffline(false);

      // Load system health
      const healthResponse = await getSystemHealth();
      if (isMounted.current) {
        setSystemHealth(healthResponse.data || null);
        setHasError(false);
        setRetryCount(0);
      }

      // Load intelligence logs
      const logsResponse = await getIntelligenceLogs();
      if (isMounted.current) {
        setIntelligenceLogs(logsResponse.data.logs || []);
      }

      // Load financials for real-time revenue
      const finResponse = await getFinancialsSummary();
      if (isMounted.current) {
        setFinancialsData(finResponse.data || null);
      }
    } catch (error: any) {
      console.error('Error loading system data:', error);

      // Enhanced error logging for debugging
      if (error.response) {
        // Server responded with error status
        console.error('System Health API Error:', {
          status: error.response.status,
          statusText: error.response.statusText,
          data: error.response.data
        });
      } else if (error.request) {
        // Request was made but no response received (network error)
        console.error('System Health Network Error:', {
          message: error.message,
          code: error.code,
          request: error.request
        });
        console.error('Check if the backend server is running at http://127.0.0.1:8000');
      } else {
        // Something else happened
        console.error('System Health General Error:', error.message);
      }

      // Check if it's a timeout or network error and we haven't retried yet
      const isTimeoutError = error.code === 'ECONNABORTED' || error.message?.includes('timeout');
      const isNetworkError = !error.response && error.request;

      if ((isTimeoutError || isNetworkError) && !isRetry && retryCount < 2) {
        console.log(`Request timed out. Retrying in 3 seconds... (attempt ${retryCount + 1}/2)`);
        if (isMounted.current) {
          setIsRetrying(true);
          setHasError(true);
        }

        // Wait 3 seconds before retrying
        setTimeout(() => {
          if (isMounted.current) {
            setRetryCount(prev => prev + 1);
            loadSystemData(true);
            setIsRetrying(false);
          }
        }, 3000);
      } else {
        if (isMounted.current) {
          setHasError(true);
        }
        console.error('Failed to load system data after retries:', error);
      }
    } finally {
      isRequestInProgress.current = false;
      if (isMounted.current) {
        setHealthLoading(false);
        setLogsLoading(false);
      }
    }
  }, [retryCount]);

  const handleClearLogs = () => {
    setIntelligenceLogs([]);
  };

  // Map service names to icons
  const getServiceIcon = (serviceName: string) => {
    const lowerName = serviceName.toLowerCase();
    if (lowerName.includes('gmail') || lowerName.includes('email')) return Mail;
    if (lowerName.includes('odoo')) return Globe;
    if (lowerName.includes('task')) return Clock;
    if (lowerName.includes('social')) return BarChart3;
    if (lowerName.includes('whatsapp') || lowerName.includes('sms')) return MessageCircle;
    return Activity; // Default icon
  };

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { y: 10, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: {
        duration: 0.3
      }
    }
  };

  return (
    <motion.div
      className="flex h-full flex-col p-4"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      <motion.div className="mb-4 flex items-center justify-between" variants={itemVariants}>
        <h2 className="text-lg font-semibold">System Senses</h2>
        {/* System Health Pulse - Green blinking icon */}
        <div className="flex items-center gap-2 rounded-full bg-green-500/10 px-3 py-1">
          <div className="relative flex h-2 w-2">
            <div className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></div>
            <div className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></div>
          </div>
          <span className="text-xs font-medium text-green-400">AI Active</span>
        </div>
      </motion.div>

      {/* System Health Stats */}
      <motion.div className="mb-6 space-y-3" variants={itemVariants}>
        <h3 className="text-sm font-medium text-gray-400">System Health</h3>
        {healthLoading ? (
          <div className="flex items-center justify-center h-32">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : hasError && isRetrying ? (
          <div className="flex items-center justify-center h-32 text-yellow-400">
            <Loader2 className="h-6 w-6 animate-spin mr-2" />
            <span>Connection timed out. Retrying...</span>
          </div>
        ) : hasError ? (
          <div className="p-4 text-center text-red-400 rounded-lg border border-red-500/20 bg-red-500/10">
            <AlertTriangle className="h-5 w-5 mx-auto mb-2" />
            <p className="font-medium">Backend Server Not Responding</p>
            <p className="text-xs mt-1">Make sure the server is running:</p>
            <code className="block mt-2 text-xs bg-black/20 p-2 rounded">python start_server.py</code>
            <p className="text-xs mt-2 text-gray-400">Retrying automatically...</p>
          </div>
        ) : systemHealth ? (
          <div className="grid grid-cols-2 gap-3">
            {/* CPU Usage */}
            <motion.div
              variants={itemVariants}
              className="rounded-lg border border-white/10 bg-white/5 p-3 backdrop-blur-xl"
            >
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-blue-400" />
                <span className="text-xs text-gray-400">CPU</span>
              </div>
              <div className="mt-2 text-lg font-semibold">
                {systemHealth.cpu_usage_percent || 0}%
              </div>
              <div className="mt-1 h-1 w-full rounded-full bg-white/10">
                <div 
                  className="h-1 rounded-full bg-blue-500 transition-all"
                  style={{ width: `${Math.min(systemHealth.cpu_usage_percent || 0, 100)}%` }}
                />
              </div>
            </motion.div>

            {/* RAM Usage */}
            <motion.div
              variants={itemVariants}
              className="rounded-lg border border-white/10 bg-white/5 p-3 backdrop-blur-xl"
            >
              <div className="flex items-center gap-2">
                <MemoryStick className="h-4 w-4 text-purple-400" />
                <span className="text-xs text-gray-400">RAM</span>
              </div>
              <div className="mt-2 text-lg font-semibold">
                {systemHealth.ram_usage_percent || 0}%
              </div>
              <div className="mt-1 h-1 w-full rounded-full bg-white/10">
                <div 
                  className="h-1 rounded-full bg-purple-500 transition-all"
                  style={{ width: `${Math.min(systemHealth.ram_usage_percent || 0, 100)}%` }}
                />
              </div>
            </motion.div>

            {/* Uptime */}
            <motion.div
              variants={itemVariants}
              className="rounded-lg border border-white/10 bg-white/5 p-3 backdrop-blur-xl"
            >
              <div className="flex items-center gap-2">
                <Server className="h-4 w-4 text-green-400" />
                <span className="text-xs text-gray-400">Uptime</span>
              </div>
              <div className="mt-2 text-sm font-semibold">
                {systemHealth.uptime_formatted || '00:00:00'}
              </div>
              <div className="mt-1 text-xs text-gray-400">
                System running
              </div>
            </motion.div>

            {/* AI Agent Status */}
            <motion.div
              variants={itemVariants}
              className="rounded-lg border border-white/10 bg-white/5 p-3 backdrop-blur-xl"
            >
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-cyan-400" />
                <span className="text-xs text-gray-400">AI Agent</span>
              </div>
              <div className="mt-2 flex items-center gap-2">
                {systemHealth.ai_agent_running ? (
                  <div className="relative flex h-2 w-2">
                    <div className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></div>
                    <div className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></div>
                  </div>
                ) : (
                  <WifiOff className="h-2 w-2 text-red-500" />
                )}
                <span className={`text-xs font-medium ${systemHealth.ai_agent_running ? 'text-green-400' : 'text-red-400'}`}>
                  {systemHealth.ai_agent_running ? 'Running' : 'Offline'}
                </span>
              </div>
            </motion.div>

            {/* Revenue This Week */}
            <motion.div
              variants={itemVariants}
              className="rounded-lg border border-green-500/20 bg-green-500/10 p-3 backdrop-blur-xl"
            >
              <div className="flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-green-400" />
                <span className="text-xs text-gray-400">Revenue</span>
              </div>
              <div className="mt-2 text-lg font-semibold text-green-400">
                {financialsData?.connected ? `${financialsData.revenue_this_week.toLocaleString()} ${financialsData.currency}` : '0 PKR'}
              </div>
              <div className="mt-1 flex items-center gap-1">
                <TrendingUp className="h-3 w-3 text-green-400" />
                <span className="text-xs text-green-400">This week</span>
              </div>
            </motion.div>
          </div>
        ) : (
          <div className="p-4 text-center text-gray-400 rounded-lg border border-white/10 bg-white/5">
            No system health data available
          </div>
        )}
      </motion.div>

      {/* Intelligence Logs - Scrollable with real-time updates */}
      <motion.div className="flex-1" variants={itemVariants}>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-medium text-gray-400">Intelligence Log</h3>
          <div className="flex items-center gap-2">
            <div className="relative flex h-1.5 w-1.5">
              <div className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></div>
              <div className="relative inline-flex rounded-full h-1.5 w-1.5 bg-cyan-500"></div>
            </div>
            <span className="text-xs text-cyan-400">Live</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearLogs}
              className="h-5 px-2 hover:bg-red-500/20 hover:text-red-400"
              title="Clear logs"
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        </div>
        {logsLoading ? (
          <div className="h-[calc(100vh-380px)] flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : hasError && isRetrying ? (
          <div className="h-[calc(100vh-380px)] flex items-center justify-center text-yellow-400">
            <Loader2 className="h-6 w-6 animate-spin mr-2" />
            <span>Retrying connection...</span>
          </div>
        ) : hasError && intelligenceLogs.length === 0 ? (
          <div className="h-[calc(100vh-380px)] rounded-md border border-red-500/20 bg-red-500/10 backdrop-blur-xl p-3 text-center text-red-400 flex items-center justify-center">
            <div>
              <AlertTriangle className="h-6 w-6 mx-auto mb-2" />
              <p>Connection failed. Retrying...</p>
            </div>
          </div>
        ) : intelligenceLogs.length > 0 ? (
          <ScrollArea className="h-[calc(100vh-380px)] rounded-md border border-white/10 bg-white/5 backdrop-blur-xl p-3">
            <div className="space-y-3">
              {intelligenceLogs.map((log, index) => (
                <motion.div
                  key={log.id || index}
                  initial={{ opacity: 0, x: -5 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="flex items-start gap-2 text-sm"
                >
                  <span className="shrink-0 text-xs text-gray-500 font-mono">
                    {log.timestamp ? new Date(log.timestamp).toLocaleTimeString() : 'Just now'}
                  </span>
                  <span className={`${
                    log.action?.includes('Error') || log.level === 'error' ? 'text-red-400' :
                    log.action?.includes('Warning') || log.level === 'warning' ? 'text-yellow-400' :
                    log.action?.includes('Success') || log.level === 'success' ? 'text-green-400' :
                    'text-gray-300'
                  }`}>
                    <span className="font-medium">{log.action || 'AI Action'}</span>
                    {log.details && <span className="text-gray-500"> - {log.details}</span>}
                  </span>
                </motion.div>
              ))}
            </div>
          </ScrollArea>
        ) : (
          <div className="h-[calc(100vh-380px)] rounded-md border border-white/10 bg-white/5 backdrop-blur-xl p-3 text-center text-gray-400 flex items-center justify-center">
            <div>
              <Activity className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No intelligence logs available</p>
              <p className="text-xs mt-1">AI actions will appear here in real-time</p>
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}