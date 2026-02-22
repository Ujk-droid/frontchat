'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { DollarSign, TrendingUp, AlertTriangle, Calendar, Loader2 } from 'lucide-react';
import { getOdooSummary } from '@/lib/api';

interface OdooAuditSheetProps {
  onClose: () => void;
}

export default function OdooAuditSheet({ onClose }: OdooAuditSheetProps) {
  const [auditData, setAuditData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadAuditData();
  }, []);

  const loadAuditData = async () => {
    try {
      setLoading(true);
      const response = await getOdooSummary();
      setAuditData(response.data);
    } catch (err) {
      console.error('Error loading Odoo audit data:', err);
      setError('Failed to load audit data. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  // Check if there are unpaid invoices requiring action
  const hasUnpaidInvoices = auditData?.invoices?.some(
    (invoice: any) => invoice.status === 'Pending' || invoice.status === 'Unpaid'
  );
  const unpaidInvoiceCount = auditData?.invoices?.filter(
    (invoice: any) => invoice.status === 'Pending' || invoice.status === 'Unpaid'
  ).length || 0;

  const handleActionRequiredClick = () => {
    // Close the briefing sheet
    onClose();
    // Dispatch custom event to switch to unpaid invoices tab in Vault
    window.dispatchEvent(new CustomEvent('switch-to-unpaid-tab'));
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
    hidden: { y: 20, opacity: 0 },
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
      className="flex h-full flex-col"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      <motion.div className="mb-6" variants={itemVariants}>
        <h2 className="text-2xl font-bold">Monday Morning Briefing</h2>
        <p className="text-sm text-gray-400">Odoo Financial Audit - {new Date().toLocaleDateString()}</p>
      </motion.div>

      {loading ? (
        <div className="flex flex-1 items-center justify-center">
          <Loader2 className="h-10 w-10 animate-spin" />
        </div>
      ) : error ? (
        <div className="flex flex-1 items-center justify-center text-red-500">
          <p>{error}</p>
        </div>
      ) : auditData ? (
        <motion.div className="space-y-4" variants={itemVariants}>
          <Card className="border-white/10 bg-white/5 backdrop-blur-xl">
            <CardHeader>
              <CardTitle className="text-sm font-medium">Financial Overview</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: 'Today', value: auditData.todayRevenue, index: 0 },
                  { label: 'This Week', value: auditData.weekRevenue, index: 1 },
                  { label: 'This Month', value: auditData.monthRevenue, index: 2 },
                  { label: 'Growth', value: auditData.growthPercentage, index: 3 }
                ].map(({ label, value, index }) => (
                  <motion.div
                    key={label}
                    variants={itemVariants}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.1 }}
                    className="p-3 rounded-lg bg-white/5"
                  >
                    <div className="flex items-baseline">
                      <span className="text-lg font-bold">
                        {index === 3 ? `+${value}%` : `$${value?.toLocaleString() || '0'}`}
                      </span>
                      <TrendingUp className="ml-2 h-4 w-4 text-green-500" />
                    </div>
                    <p className="text-xs text-gray-400">{label}</p>
                  </motion.div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Action Required Card - Only shows if there are unpaid invoices */}
          {hasUnpaidInvoices && (
            <motion.div
              variants={itemVariants}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
            >
              <Card 
                className="border-yellow-500/50 bg-yellow-500/10 backdrop-blur-xl cursor-pointer hover:bg-yellow-500/20 transition-colors animate-pulse"
                onClick={handleActionRequiredClick}
              >
                <CardHeader>
                  <CardTitle className="text-sm font-medium flex items-center gap-2 text-yellow-400">
                    <AlertTriangle className="h-4 w-4" />
                    Action Required
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-yellow-200">
                    You have {unpaidInvoiceCount} unpaid invoice{unpaidInvoiceCount !== 1 ? 's' : ''} that require approval
                  </p>
                  <p className="text-xs text-yellow-400/70 mt-2">Click to view and process payments</p>
                </CardContent>
              </Card>
            </motion.div>
          )}

          <Card className="border-white/10 bg-white/5 backdrop-blur-xl">
            <CardHeader>
              <CardTitle className="text-sm font-medium">Recent Invoices</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {(auditData.invoices || []).length > 0 ? (
                  (auditData.invoices || []).map((invoice: any, index: number) => (
                    <motion.div
                      key={invoice.id || index}
                      variants={itemVariants}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="flex justify-between items-center p-2 border-b border-white/10"
                    >
                      <div>
                        <p className="font-medium">{invoice.id || 'N/A'}</p>
                        <p className="text-xs text-gray-400">{invoice.customer || 'Unknown Customer'}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">${invoice.amount?.toLocaleString() || '0'}</p>
                        <p className={`text-xs ${
                          invoice.status === 'Paid' ? 'text-green-500' :
                          invoice.status === 'Pending' ? 'text-yellow-500' : 'text-red-500'
                        }`}>
                          {invoice.status || 'N/A'}
                        </p>
                      </div>
                    </motion.div>
                  ))
                ) : (
                  <p className="text-center text-gray-400 py-4">No invoices found</p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="border-white/10 bg-white/5 backdrop-blur-xl">
            <CardHeader>
              <CardTitle className="text-sm font-medium">Expenses by Category</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {(auditData.expenses || []).length > 0 ? (
                  (auditData.expenses || []).map((expense: any, index: number) => (
                    <motion.div
                      key={expense.category || index}
                      variants={itemVariants}
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="flex justify-between items-center"
                    >
                      <span className="text-sm">{expense.category || 'Uncategorized'}</span>
                      <span className="text-sm font-medium">${expense.amount?.toLocaleString() || '0'}</span>
                    </motion.div>
                  ))
                ) : (
                  <p className="text-center text-gray-400 py-4">No expense data found</p>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ) : (
        <div className="flex flex-1 items-center justify-center text-gray-400">
          <p>No audit data available</p>
        </div>
      )}

      <Separator className="my-4 bg-white/20" />

      <motion.div
        className="mt-auto"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
      >
        <Button onClick={onClose} className="w-full">
          Close Briefing
        </Button>
      </motion.div>
    </motion.div>
  );
}