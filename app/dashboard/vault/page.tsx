'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FileText, Folder, Eye, Search, Filter, Check, X, Loader2, Twitter, Linkedin, CreditCard, DollarSign } from 'lucide-react';
import { getVaultList } from '@/lib/api';
import axios from 'axios';

export default function VaultPage() {
  const [activeTab, setActiveTab] = useState<'social' | 'invoices'>('invoices');
  const [vaultItems, setVaultItems] = useState<any[]>([]);
  const [unpaidInvoices, setUnpaidInvoices] = useState<any[]>([]);
  const [socialLoading, setSocialLoading] = useState(true);
  const [invoicesLoading, setInvoicesLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [processingIds, setProcessingIds] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<{show: boolean, message: string, type: 'success' | 'error'}>({show: false, message: '', type: 'success'});

  // Load unpaid invoices on initial mount
  useEffect(() => {
    if (activeTab === 'invoices') {
      fetchOdooInvoices();
    }
  }, []);

  // Load data when tab changes
  useEffect(() => {
    if (activeTab === 'invoices') {
      fetchOdooInvoices();
    }
  }, [activeTab]);

  // Listen for switch-to-unpaid-tab event from OdooAuditSheet
  useEffect(() => {
    const handleSwitchToUnpaidTab = () => {
      setActiveTab('invoices');
    };

    window.addEventListener('switch-to-unpaid-tab', handleSwitchToUnpaidTab);

    return () => {
      window.removeEventListener('switch-to-unpaid-tab', handleSwitchToUnpaidTab);
    };
  }, []);

  const loadVaultData = async () => {
    try {
      setSocialLoading(true);

      // Load vault items that need approval (social media posts only)
      const itemsResponse = await getVaultList();
      const itemsNeedingApproval = Array.isArray(itemsResponse.data)
        ? itemsResponse.data.filter(item => item.status === 'pending' || !item.status)
        : [];

      setVaultItems(itemsNeedingApproval);
    } catch (error) {
      console.error('Error loading vault data:', error);
    } finally {
      setSocialLoading(false);
    }
  };

  const fetchOdooInvoices = async () => {
    try {
      setInvoicesLoading(true);

      // Load unpaid invoices from Odoo API only
      const invoicesResponse = await axios.get(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/odoo/unpaid-invoices`);
      if (invoicesResponse.data && Array.isArray(invoicesResponse.data)) {
        setUnpaidInvoices(invoicesResponse.data);
      } else {
        setUnpaidInvoices([]);
      }
    } catch (error) {
      console.error('Error loading unpaid invoices:', error);
      setUnpaidInvoices([]);
    } finally {
      setInvoicesLoading(false);
    }
  };

  // Filter items based on search term
  const filteredItems = vaultItems.filter(item =>
    item.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.type?.toLowerCase().includes(searchTerm.toLowerCase())
  );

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

  const handleApprove = async (itemId: string) => {
    setProcessingIds(prev => new Set(prev).add(itemId));

    try {
      // Determine platform from item or default to LinkedIn
      const platform = 'linkedin'; // Could be dynamic based on item properties

      let response;
      if (platform === 'linkedin') {
        // Call the API to post to LinkedIn
        response = await axios.post(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/social/post-linkedin`, {
          id: itemId
        });
      } else {
        // Call the API to post to Twitter
        response = await axios.post(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/social/post-twitter`, {
          id: itemId
        });
      }

      // Show success toast
      setToast({show: true, message: `Successfully posted to ${platform === 'linkedin' ? 'LinkedIn' : 'Twitter'}!`, type: 'success'});
      setTimeout(() => setToast({show: false, message: '', type: 'success'}), 3000);

      // Remove the item from the list after successful approval
      setVaultItems(prev => prev.filter(item => item.id !== itemId));
    } catch (error) {
      console.error('Error approving file:', error);
      setToast({show: true, message: 'Failed to approve file. Please try again.', type: 'error'});
      setTimeout(() => setToast({show: false, message: '', type: 'error'}), 3000);
    } finally {
      setProcessingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(itemId);
        return newSet;
      });
    }
  };

  const handleReject = async (itemId: string) => {
    setProcessingIds(prev => new Set(prev).add(itemId));

    try {
      // Call the API to delete the file from vault
      await axios.delete(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/vault/delete`, {
        data: { id: itemId }
      });

      // Remove the item from the list after successful rejection
      setVaultItems(prev => prev.filter(item => item.id !== itemId));
    } catch (error) {
      console.error('Error rejecting file:', error);
      alert('Failed to reject file. Please try again.');
    } finally {
      setProcessingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(itemId);
        return newSet;
      });
    }
  };

  const handleApprovePayment = async (invoiceId: string) => {
    setProcessingIds(prev => new Set(prev).add(invoiceId));

    try {
      // TODO: Implement actual payment logic
      console.log(`Processing payment for invoice: ${invoiceId}`);

      // Show success toast
      setToast({show: true, message: 'Payment approved successfully!', type: 'success'});
      setTimeout(() => setToast({show: false, message: '', type: 'success'}), 3000);

      // Remove the invoice from the list after approval
      setUnpaidInvoices(prev => prev.filter(inv => inv.id !== invoiceId));
    } catch (error) {
      console.error('Error processing payment:', error);
      setToast({show: true, message: 'Failed to process payment. Please try again.', type: 'error'});
      setTimeout(() => setToast({show: false, message: '', type: 'error'}), 3000);
    } finally {
      setProcessingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(invoiceId);
        return newSet;
      });
    }
  };

  // Skeleton loader for cards
  const SkeletonCard = () => (
    <Card className="border-zinc-800 bg-white/5 backdrop-blur-xl animate-pulse">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-2">
            <div className="h-5 w-5 bg-zinc-700 rounded" />
            <div className="h-4 bg-zinc-700 rounded w-32" />
          </div>
          <div className="h-5 w-16 bg-zinc-700 rounded" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <div className="h-3 bg-zinc-700 rounded w-full" />
          <div className="h-3 bg-zinc-700 rounded w-2/3" />
          <div className="flex gap-2 mt-4">
            <div className="h-8 bg-zinc-700 rounded flex-1" />
            <div className="h-8 bg-zinc-700 rounded w-20" />
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const InvoiceSkeletonCard = () => (
    <Card className="border-yellow-600/40 bg-white/5 backdrop-blur-xl animate-pulse">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-2">
            <div className="h-5 w-5 bg-yellow-700/50 rounded" />
            <div className="h-4 bg-zinc-700 rounded w-32" />
          </div>
          <div className="h-5 w-16 bg-yellow-700/50 rounded" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <div className="h-3 bg-zinc-700 rounded w-full" />
          <div className="h-3 bg-zinc-700 rounded w-2/3" />
          <div className="h-3 bg-zinc-700 rounded w-1/2" />
          <div className="h-8 bg-yellow-700/50 rounded w-full mt-4" />
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="p-6 max-w-6xl mx-auto bg-black text-zinc-100">
      {/* Toast Notification */}
      {toast.show && (
        <div className={`fixed top-4 right-4 z-50 p-4 rounded-md shadow-lg transition-opacity duration-300 ${
          toast.type === 'success'
            ? 'bg-green-600 text-white'
            : 'bg-red-600 text-white'
        }`}>
          {toast.message}
        </div>
      )}

      <motion.div
        className="mb-8"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1 className="text-3xl font-bold mb-2">Action Center</h1>
        <p className="text-zinc-400">Manage approvals for social media and invoices</p>
      </motion.div>

      {/* Tab Headers */}
      <motion.div
        className="flex gap-2 mb-6"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <Button
          variant={activeTab === 'social' ? 'default' : 'outline'}
          onClick={() => setActiveTab('social')}
          className={`flex items-center gap-2 ${
            activeTab === 'social'
              ? 'bg-blue-600 hover:bg-blue-700'
              : 'border-zinc-700 hover:bg-zinc-800'
          }`}
        >
          <FileText className="h-4 w-4" />
          Social Media Approvals
        </Button>
        <Button
          variant={activeTab === 'invoices' ? 'default' : 'outline'}
          onClick={() => setActiveTab('invoices')}
          className={`flex items-center gap-2 ${
            activeTab === 'invoices'
              ? 'bg-yellow-600 hover:bg-yellow-700'
              : 'border-yellow-600/50 text-yellow-400 hover:bg-yellow-500/20'
          }`}
        >
          <CreditCard className="h-4 w-4" />
          Approval Required: Unpaid Invoices
        </Button>
      </motion.div>

      {/* Search and Filter Controls - Only show for social tab */}
      {activeTab === 'social' && (
        <motion.div
          className="flex flex-col sm:flex-row gap-4 mb-6"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-zinc-400" />
            <input
              type="text"
              placeholder="Search files..."
              className="w-full pl-10 pr-4 py-2 bg-white/5 border border-zinc-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-zinc-100"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Button variant="outline" className="flex items-center gap-2 border-zinc-700">
            <Filter className="h-4 w-4" />
            Filter
          </Button>
        </motion.div>
      )}

      {/* Tab Content */}
      {activeTab === 'social' ? (
        /* Social Media Approvals Tab */
        socialLoading ? (
          <motion.div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {[1, 2, 3].map((i) => (
              <SkeletonCard key={i} />
            ))}
          </motion.div>
        ) : filteredItems.length > 0 ? (
          <motion.div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {filteredItems.map((item, index) => (
              <motion.div
                key={item.id || index}
                variants={itemVariants}
              >
                <Card className="border-zinc-800 bg-white/5 backdrop-blur-xl">
                  <CardHeader className="pb-3">
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-2">
                        <FileText className="h-5 w-5 text-blue-400" />
                        <CardTitle className="text-base break-all">{item.name || 'Unnamed File'}</CardTitle>
                      </div>
                      <Badge variant="secondary">{item.type || 'Document'}</Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-zinc-400 mb-4 break-all line-clamp-3">
                      {item.description || 'No description available'}
                    </p>

                    <div className="flex gap-2 mt-4">
                      <Button
                        variant="default"
                        size="sm"
                        className="flex-1 bg-green-600 hover:bg-green-700"
                        onClick={() => handleApprove(item.id)}
                        disabled={processingIds.has(item.id)}
                      >
                        {processingIds.has(item.id) ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                            Processing...
                          </>
                        ) : (
                          <>
                            <Check className="h-4 w-4 mr-2" />
                            Approve & Post
                          </>
                        )}
                      </Button>

                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleReject(item.id)}
                        disabled={processingIds.has(item.id)}
                      >
                        {processingIds.has(item.id) ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                            Processing...
                          </>
                        ) : (
                          <>
                            <X className="h-4 w-4 mr-2" />
                            Reject
                          </>
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <motion.div
            className="text-center py-12"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            <Folder className="mx-auto h-12 w-12 text-zinc-400 mb-4" />
            <h3 className="text-lg font-medium text-zinc-300 mb-2">No social media posts pending approval</h3>
            <p className="text-zinc-400">All posts have been reviewed</p>
          </motion.div>
        )
      ) : (
        /* Unpaid Invoices Tab */
        invoicesLoading ? (
          <motion.div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {[1, 2, 3].map((i) => (
              <InvoiceSkeletonCard key={i} />
            ))}
          </motion.div>
        ) : unpaidInvoices.length > 0 ? (
          <motion.div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {unpaidInvoices.map((invoice, index) => (
              <motion.div
                key={invoice.id || index}
                variants={itemVariants}
              >
                <Card className="border-yellow-600/40 bg-white/5 backdrop-blur-xl">
                  <CardHeader className="pb-3">
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-2">
                        <CreditCard className="h-5 w-5 text-yellow-400" />
                        <CardTitle className="text-base break-all">{invoice.name || `Invoice ${invoice.id}`}</CardTitle>
                      </div>
                      <Badge variant="outline" className="bg-yellow-500/20 text-yellow-400 border-yellow-500/50">
                        Invoice
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-zinc-400">Vendor:</span>
                        <span className="text-sm font-medium text-zinc-200">{invoice.partner || 'Unknown'}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-zinc-400">Amount:</span>
                        <span className="text-lg font-bold text-yellow-400">
                          {invoice.amount?.toLocaleString() || 0} {invoice.currency || 'PKR'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-zinc-400">Due Date:</span>
                        <span className="text-sm text-zinc-300">{invoice.due_date || 'N/A'}</span>
                      </div>
                    </div>

                    <div className="flex gap-2 mt-4">
                      <Button
                        variant="default"
                        size="sm"
                        className="flex-1 bg-yellow-600 hover:bg-yellow-700"
                        onClick={() => handleApprovePayment(invoice.id)}
                        disabled={processingIds.has(invoice.id)}
                      >
                        {processingIds.has(invoice.id) ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                            Processing...
                          </>
                        ) : (
                          <>
                            <DollarSign className="h-4 w-4 mr-2" />
                            Approve Payment
                          </>
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <motion.div
            className="text-center py-12"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            <CreditCard className="mx-auto h-12 w-12 text-zinc-400 mb-4" />
            <h3 className="text-lg font-medium text-zinc-300 mb-2">No unpaid invoices</h3>
            <p className="text-zinc-400">All invoices have been paid</p>
          </motion.div>
        )
      )}
    </div>
  );
}
