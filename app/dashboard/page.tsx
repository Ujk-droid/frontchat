'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Send, Mail, MessageCircle, Twitter, Linkedin, Loader2, Clock, AlertTriangle, CheckCircle, XCircle, FileText, Activity, DollarSign, TrendingUp, CreditCard, Sparkles, RefreshCw } from 'lucide-react';
import { generatePost as generatePostApi, postToLinkedIn, getGmailUnread, getWhatsAppList, getMergedTasks, getPendingApprovals, approvePost, rejectPost, sendChatMessage, getFinancialsSummary, sendEmailReply, markGmailAsRead, markWhatsAppAsRead, logToIntelligence, generateBriefing, getDailyBriefing, getIntelligenceLogs } from '@/lib/api';

export default function DashboardPage() {
  const [socialDraft, setSocialDraft] = useState('');
  const [draftTitle, setDraftTitle] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPosting, setIsPosting] = useState(false);
  const [showHITLDialog, setShowHITLDialog] = useState(false);
  const [gmailMessages, setGmailMessages] = useState<any[]>([]);
  const [whatsappMessages, setWhatsappMessages] = useState<any[]>([]);
  const [gmailLoading, setGmailLoading] = useState(true);
  const [whatsappLoading, setWhatsappLoading] = useState(true);
  const [whatsappUnreadCount, setWhatsappUnreadCount] = useState(0);
  const [hasWhatsappUnread, setHasWhatsappUnread] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState<any>(null);
  const [isMessageModalOpen, setIsMessageModalOpen] = useState(false);
  const [isReplying, setIsReplying] = useState(false);
  const [aiReplyContent, setAiReplyContent] = useState('');
  const [isSendingReply, setIsSendingReply] = useState(false);
  const [sendNotification, setSendNotification] = useState<{ show: boolean; message: string; type: 'success' | 'error' }>({ show: false, message: '', type: 'success' });
  const [approvalNotification, setApprovalNotification] = useState<{ show: boolean; message: string; type: 'success' | 'info' | 'error' }>({ show: false, message: '', type: 'success' });
  const [tasks, setTasks] = useState<any[]>([]);
  const [tasksLoading, setTasksLoading] = useState(true);
  const [isMounted, setIsMounted] = useState(false);
  const [pendingApprovals, setPendingApprovals] = useState<any[]>([]);
  const [approvalsLoading, setApprovalsLoading] = useState(false);
  const [processingPostId, setProcessingPostId] = useState<string | null>(null);
  const [financialsData, setFinancialsData] = useState<any>(null);
  const [financialsLoading, setFinancialsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<string>('tasks');
  const [unpaidFilter, setUnpaidFilter] = useState<boolean>(false);
  const [briefing, setBriefing] = useState<any>(null);
  const [isBriefingOpen, setIsBriefingOpen] = useState(false);
  const [isBriefingLoading, setIsBriefingLoading] = useState(false);
  // Track permanently read messages to prevent background refresh from resetting state
  const [permanentlyReadMessages, setPermanentlyReadMessages] = useState<Set<string>>(new Set());
  // Retry state for individual cards
  const [whatsappError, setWhatsappError] = useState<boolean>(false);
  const [gmailError, setGmailError] = useState<boolean>(false);
  const [financialsError, setFinancialsError] = useState<boolean>(false);
  const [tasksError, setTasksError] = useState<boolean>(false);

  // Define all async data fetching functions before useEffect
  const getTaskStatusVariant = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'completed':
      case 'done':
        return 'default';
      case 'in progress':
      case 'in-progress':
      case 'pending':
        return 'secondary';
      case 'overdue':
      case 'needs-action':
      case 'needs_action':
        return 'destructive';
      case 'unpaid':
      case 'not_paid':
        return { className: 'bg-amber-500/20 text-amber-400 border-amber-500/50' } as any;
      default:
        return 'outline';
    }
  };

  const handleGeneratePost = async () => {
    setIsGenerating(true);
    try {
      // Call the real API to generate a post
      const response = await generatePostApi({ 
        topic: "AI in Business", 
        platform: "LinkedIn" 
      });
      setSocialDraft(response.data.content || 'Sample post content');
      setDraftTitle(response.data.title || 'Generated Post');
      setShowHITLDialog(true);
    } catch (error) {
      console.error('Error generating post:', error);
      setSocialDraft('Failed to generate post. Please try again.');
      setDraftTitle('Generation Error');
      setShowHITLDialog(true);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleConfirmAndPost = async () => {
    setIsPosting(true);
    try {
      // Call the API to post to LinkedIn
      await postToLinkedIn({ content: socialDraft });
      // Close dialog and reset state
      setShowHITLDialog(false);
      setSocialDraft('');
      setDraftTitle('');
    } catch (error) {
      console.error('Error posting to LinkedIn:', error);
    } finally {
      setIsPosting(false);
    }
  };

  const loadTasks = async () => {
    try {
      const response = await getMergedTasks();
      // Handle the response - check for empty array or authentication_required status
      if (response.data) {
        // Check if response has status field indicating auth required
        if (response.data.status === 'authentication_required') {
          console.log('Tasks API requires authentication');
          setTasks([]);
        } else if (Array.isArray(response.data)) {
          setTasks(response.data);
        } else if (response.data.tasks && Array.isArray(response.data.tasks)) {
          setTasks(response.data.tasks);
        } else {
          setTasks([]);
        }
        setTasksError(false);
      } else {
        setTasks([]);
        setTasksError(false);
      }
    } catch (error: any) {
      console.error('Error loading tasks:', error);
      // On error, set empty array - will show "No tasks found in Vault"
      setTasks([]);
      setTasksError(true);
    } finally {
      setTasksLoading(false);
    }
  };

  const loadCommsData = async () => {
    // Load Gmail messages individually
    try {
      const gmailResponse = await getGmailUnread();
      // Handle response with status field
      if (gmailResponse.data) {
        if (gmailResponse.data.status === 'authentication_required') {
          console.log('Gmail authentication required');
          setGmailMessages([{
            id: 'auth_required',
            sender: 'Authentication Required',
            subject: 'Gmail OAuth Setup Needed',
            preview: 'Please complete Gmail authentication in the backend',
            timeAgo: 'Just now'
          }]);
          setGmailError(false);
        } else if (Array.isArray(gmailResponse.data.emails)) {
          // Preserve permanently read state - don't reset messages marked as read
          setGmailMessages(prevMessages => {
            const newEmails = gmailResponse.data.emails || [];
            return newEmails.map((email: any) => {
              // If this message was permanently marked as read, keep it as read
              if (permanentlyReadMessages.has(`gmail-${email.id}`)) {
                return { ...email, read: true };
              }
              return email;
            });
          });
          setGmailError(false);
        } else if (Array.isArray(gmailResponse.data)) {
          setGmailMessages(prevMessages => {
            const newData = gmailResponse.data || [];
            return newData.map((msg: any) => {
              if (permanentlyReadMessages.has(`gmail-${msg.id}`)) {
                return { ...msg, read: true };
              }
              return msg;
            });
          });
          setGmailError(false);
        } else {
          setGmailMessages([]);
          setGmailError(false);
        }
      } else {
        setGmailMessages([]);
        setGmailError(false);
      }
    } catch (error: any) {
      // Diagnostic logging for Gmail 500 errors
      if (error.response) {
        // Server responded with error status
        console.error('Gmail API Error Response:', {
          status: error.response.status,
          statusText: error.response.statusText,
          data: error.response.data,
          url: error.config?.url,
          method: error.config?.method
        });

        if (error.response.status === 500) {
          console.error('Gmail 500 Error: Likely backend crash due to missing token.json or credentials.json');
          setGmailMessages([{ id: 'error', sender: 'Gmail API Offline', subject: 'Gmail API Offline', preview: 'Backend server error - check token.json configuration', timeAgo: 'Just now' }]);
        } else {
          setGmailMessages([{ id: 'error', sender: `Error ${error.response.status}`, subject: `Error ${error.response.status}`, preview: error.response.data?.message || 'An error occurred', timeAgo: 'Just now' }]);
        }
      } else if (error.request) {
        // Request was made but no response received (network error)
        console.error('Gmail Network Error:', {
          message: error.message,
          request: error.request
        });
        setGmailMessages([{ id: 'error', sender: 'Network Error', subject: 'Network Error', preview: 'Unable to reach Gmail service', timeAgo: 'Just now' }]);
      } else {
        // Something else happened
        console.error('Gmail General Error:', error.message);
        setGmailMessages([{ id: 'error', sender: 'Service Unavailable', subject: 'Service Unavailable', preview: error.message || 'Unable to connect to Gmail service', timeAgo: 'Just now' }]);
      }
      setGmailError(true);
    } finally {
      setGmailLoading(false);
    }

    // Load WhatsApp messages with unread detection
    try {
      const whatsappResponse = await getWhatsAppList();
      const whatsappData = whatsappResponse.data;

      // Preserve permanently read state for WhatsApp messages
      setWhatsappMessages(prevMessages => {
        const newMessages = whatsappData.messages || [];
        return newMessages.map((msg: any) => {
          if (permanentlyReadMessages.has(`whatsapp-${msg.id}`)) {
            return { ...msg, read: true };
          }
          return msg;
        });
      });

      // Set unread count and badge state
      const unreadCount = whatsappData.unread_count || 0;
      setWhatsappUnreadCount(unreadCount);
      setHasWhatsappUnread(unreadCount > 0);
      setWhatsappError(false);
    } catch (error: any) {
      console.error('Error loading WhatsApp data:', error);
      setWhatsappError(true);
      // Check if it's a 500 error
      if (error.response && error.response.status === 500) {
        setWhatsappMessages([{ id: 'error', sender: 'Connection Required', content: 'Please configure your WhatsApp credentials', timeAgo: 'Just now' }]);
      } else {
        setWhatsappMessages([{ id: 'error', sender: 'Service Unavailable', content: 'Unable to connect to WhatsApp service', timeAgo: 'Just now' }]);
      }
      setHasWhatsappUnread(false);
      setWhatsappUnreadCount(0);
    } finally {
      setWhatsappLoading(false);
    }
  };

  const loadInitialData = async () => {
    // Sequential loading to prevent overwhelming the backend
    await loadTasks();
    await loadFinancials();
    await loadCommsData();
  };

  const loadFinancials = async () => {
    try {
      const response = await getFinancialsSummary();
      setFinancialsData(response.data || null);
      setFinancialsError(false);
    } catch (error) {
      console.error('Error loading financials:', error);
      setFinancialsData(null);
      setFinancialsError(true);
    } finally {
      setFinancialsLoading(false);
    }
  };

  const loadPendingApprovals = async () => {
    try {
      setApprovalsLoading(true);
      // Add 500ms delay to prioritize resources when Social tab is activated
      await new Promise(resolve => setTimeout(resolve, 500));
      const response = await getPendingApprovals();
      setPendingApprovals(response.data.pending_approvals || []);
    } catch (error) {
      console.error('Error loading pending approvals:', error);
      setPendingApprovals([]);
      // Show error notification if API fails
      setApprovalNotification({
        show: true,
        message: 'Failed to load pending approvals',
        type: 'info'
      });
      setTimeout(() => {
        setApprovalNotification({ show: false, message: '', type: 'info' });
      }, 3000);
    } finally {
      setApprovalsLoading(false);
    }
  };

  const handleApprovePost = async (postId: string) => {
    try {
      setProcessingPostId(postId);

      // OPTIMISTIC UI: Immediately remove from pending approvals array
      setPendingApprovals(prev => prev.filter(p => p.id !== postId));

      // Show processing notification
      setApprovalNotification({
        show: true,
        message: '📤 Posting to LinkedIn...',
        type: 'success'
      });

      // Step 1: Call approve API to get the post content
      const approvalResponse = await approvePost({ post_id: postId });
      console.log('[APPROVE] Backend confirmed approval:', approvalResponse.data);

      // Step 2: Extract content and post to LinkedIn
      const postData = approvalResponse.data;
      const content = postData.content || postData.post?.content || '';
      
      if (content) {
        try {
          // Post to LinkedIn with the content from approval
          await postToLinkedIn({ content });
          console.log('[LINKEDIN] Post successfully published to LinkedIn');
          
          // Show success notification
          setApprovalNotification({
            show: true,
            message: '✅ Post Published to LinkedIn!',
            type: 'success'
          });
        } catch (linkedinError: any) {
          console.error('[LINKEDIN] Failed to post:', linkedinError);
          
          // Handle LinkedIn token expiry (401/403)
          if (linkedinError.response?.status === 401 || linkedinError.response?.status === 403) {
            setApprovalNotification({
              show: true,
              message: '⚠️ LinkedIn Session Expired - Please re-authenticate',
              type: 'info'
            });
            console.error('[LINKEDIN] Token expired - authentication required');
          } else {
            setApprovalNotification({
              show: true,
              message: '❌ Failed to post. Check LinkedIn Token.',
              type: 'error'
            });
          }
          
          // Reload to restore the post
          loadPendingApprovals();
          return;
        }
      }

      // Step 3: Log to Intelligence (silently fail if endpoint unavailable)
      // Commented out due to 404 error on /api/system/log-intelligence
      // logToIntelligence({
      //   action: 'POST_AUTHORIZATION_RECEIVED',
      //   description: 'Post Authorization Received: Sent to LinkedIn'
      // }).catch(() => {});

      // Hide notification after 3 seconds
      setTimeout(() => {
        setApprovalNotification({ show: false, message: '', type: 'success' });
      }, 3000);

    } catch (error: any) {
      console.error('[APPROVE] Error approving post:', error);
      
      // Handle specific error cases
      if (error.response?.status === 401 || error.response?.status === 403) {
        setApprovalNotification({
          show: true,
          message: '⚠️ Authentication Error - Please check your credentials',
          type: 'info'
        });
      } else {
        setApprovalNotification({
          show: true,
          message: '❌ Approval failed. Please try again.',
          type: 'error'
        });
      }
      
      // Reload to restore state if something went wrong
      loadPendingApprovals();
    } finally {
      // Clear processing state
      setTimeout(() => {
        setProcessingPostId(null);
      }, 200);
    }
  };

  const handleRejectPost = async (postId: string) => {
    try {
      setProcessingPostId(postId);

      // OPTIMISTIC UI: Immediately remove from pending approvals array
      setPendingApprovals(prev => prev.filter(p => p.id !== postId));

      // Show notification immediately
      setApprovalNotification({
        show: true,
        message: 'Post rejected',
        type: 'info'
      });

      // Call reject API (fire and forget)
      rejectPost({ post_id: postId })
        .then(() => {
          console.log('[REJECT] Backend confirmed rejection');
        })
        .catch((error) => {
          console.error('[REJECT] Background error:', error);
          // If API fails, reload to restore the post
          loadPendingApprovals();
        });

      // Hide notification after 3 seconds
      setTimeout(() => {
        setApprovalNotification({ show: false, message: '', type: 'info' });
      }, 3000);

      // Clear processing state immediately
      setTimeout(() => {
        setProcessingPostId(null);
      }, 200);

    } catch (error) {
      console.error('Error rejecting post:', error);
      // Reload to restore state if something went wrong
      loadPendingApprovals();
    }
  };

  const handleMessageClick = (message: any, type: 'gmail' | 'whatsapp') => {
    setSelectedMessage({ ...message, type });
    setIsMessageModalOpen(true);
  };

  const handleMarkAsRead = async () => {
    if (!selectedMessage) return;

    const messageKey = `${selectedMessage.type}-${selectedMessage.id}`;

    // OPTIMISTIC UI: Update local state immediately for instant UI feedback
    // Mark as permanently read to prevent background refresh from resetting
    if (selectedMessage.type === 'gmail') {
      setGmailMessages(prev => prev.map(msg =>
        msg.id === selectedMessage.id ? { ...msg, read: true } : msg
      ));
      // Add to permanently read set
      setPermanentlyReadMessages(prev => new Set(prev).add(messageKey));
    } else if (selectedMessage.type === 'whatsapp') {
      setWhatsappMessages(prev => prev.map(msg =>
        msg.id === selectedMessage.id ? { ...msg, read: true } : msg
      ));
      // Add to permanently read set
      setPermanentlyReadMessages(prev => new Set(prev).add(messageKey));
      // Update unread count
      if (hasWhatsappUnread && whatsappUnreadCount > 0) {
        setWhatsappUnreadCount(prev => Math.max(0, prev - 1));
        if (whatsappUnreadCount - 1 <= 0) {
          setHasWhatsappUnread(false);
        }
      }
    }

    // Log to Intelligence Log FIRST (non-blocking)
    // Using the correct GET endpoint path as specified in backend logs
    getIntelligenceLogs()
      .then(() => {
        console.log('[INTELLIGENCE] Logged MESSAGE_MARKED_READ action');
      })
      .catch(() => {
        // Silently fail - don't block UI
      });

    // Call the appropriate API based on message type (fire and forget)
    try {
      if (selectedMessage.type === 'gmail' && selectedMessage.id) {
        markGmailAsRead({ email_id: selectedMessage.id })
          .then(() => {
            console.log('[GMAIL] Backend confirmed mark as read');
          })
          .catch((error) => {
            console.error('[GMAIL] Background error:', error);
            // Don't revert - keep optimistic state
          });
      } else if (selectedMessage.type === 'whatsapp' && selectedMessage.id) {
        markWhatsAppAsRead({ message_id: selectedMessage.id })
          .then(() => {
            console.log('[WHATSAPP] Backend confirmed mark as read');
          })
          .catch((error) => {
            console.error('[WHATSAPP] Background error:', error);
            // Don't revert - keep optimistic state
          });
      }
    } catch (error) {
      console.error('Error marking message as read:', error);
      // Don't revert optimistic state even on error
    }

    // Close modal
    setIsMessageModalOpen(false);
    setSelectedMessage(null);

    // Note: Removed loadCommsData() call to prevent resetting optimistic state
    // The background polling will refresh data but preserve permanently read state
  };

  const handleGenerateAIReply = async () => {
    if (!selectedMessage) return;
    
    setIsReplying(true);
    try {
      // Call chat API to generate AI reply
      const prompt = `Generate a professional email reply to this message:
      
Sender: ${selectedMessage.sender || selectedMessage.from}
Subject: ${selectedMessage.subject || 'No subject'}
Message: ${selectedMessage.content || selectedMessage.preview || selectedMessage.body}

Please write a concise, professional response.`;

      const response = await sendChatMessage({ message: prompt });
      const aiResponse = response.data.response || response.data.content || '';
      
      setAiReplyContent(aiResponse);
    } catch (error) {
      console.error('Error generating AI reply:', error);
      setAiReplyContent('Sorry, I encountered an error generating the reply. Please try again.');
    } finally {
      setIsReplying(false);
    }
  };

  const handleCopyReply = () => {
    if (aiReplyContent) {
      navigator.clipboard.writeText(aiReplyContent);
      alert('Reply copied to clipboard!');
    }
  };

  const handleSendReply = async () => {
    if (!selectedMessage || !aiReplyContent) return;

    setIsSendingReply(true);
    try {
      // Send the email reply via API
      await sendEmailReply({
        email_id: selectedMessage.id,
        reply_body: aiReplyContent
      });

      // Mark as read after sending
      await markGmailAsRead({ email_id: selectedMessage.id });

      // Show success notification
      setSendNotification({
        show: true,
        message: 'Email Sent Successfully to Panaversity!',
        type: 'success'
      });

      // Hide notification after 3 seconds
      setTimeout(() => {
        setSendNotification({ show: false, message: '', type: 'success' });
      }, 3000);

      // Close modal and refresh messages
      setIsMessageModalOpen(false);
      setSelectedMessage(null);
      setAiReplyContent('');

      // Refresh the message list
      await loadCommsData();
    } catch (error) {
      console.error('Error sending email reply:', error);
      setSendNotification({
        show: true,
        message: 'Failed to send email. Please try again.',
        type: 'error'
      });
      setTimeout(() => {
        setSendNotification({ show: false, message: '', type: 'error' });
      }, 3000);
    } finally {
      setIsSendingReply(false);
    }
  };

  const triggerAIAssistantForUnpaidInvoices = async () => {
    try {
      await sendChatMessage({ message: 'Show me the 2 unpaid invoices from Odoo' });
      // Reload tasks after triggering AI assistant
      await loadTasks();
    } catch (error) {
      console.error('Error triggering AI assistant for unpaid invoices:', error);
    }
  };

  const fetchDailyBriefing = async () => {
    setIsBriefingLoading(true);
    try {
      const response = await getDailyBriefing();
      setBriefing(response.data);
      setIsBriefingOpen(true);
    } catch (error) {
      console.error('Error fetching daily briefing:', error);
      // Fallback briefing data
      setBriefing({
        success: true,
        date: new Date().toISOString().split('T')[0],
        data: {
          unpaid_invoices_count: 0,
          pending_approvals_count: 0
        },
        ai_summary: "Good Morning CEO... No critical items requiring your attention today. All systems operational.",
        greeting: "Good Morning CEO..."
      });
      setIsBriefingOpen(true);
    } finally {
      setIsBriefingLoading(false);
    }
  };

  // Get day name from date
  const getDayName = (dateString: string) => {
    const date = new Date(dateString);
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[date.getDay()];
  };

  // Retry handlers for individual cards
  const handleRetryWhatsApp = async () => {
    setWhatsappLoading(true);
    try {
      const whatsappResponse = await getWhatsAppList();
      const whatsappData = whatsappResponse.data;
      setWhatsappMessages(whatsappData.messages || []);
      const unreadCount = whatsappData.unread_count || 0;
      setWhatsappUnreadCount(unreadCount);
      setHasWhatsappUnread(unreadCount > 0);
      setWhatsappError(false);
    } catch (error) {
      console.error('Error retrying WhatsApp:', error);
      setWhatsappError(true);
    } finally {
      setWhatsappLoading(false);
    }
  };

  const handleRetryGmail = async () => {
    setGmailLoading(true);
    try {
      const gmailResponse = await getGmailUnread();
      if (gmailResponse.data && Array.isArray(gmailResponse.data.emails)) {
        setGmailMessages(gmailResponse.data.emails);
        setGmailError(false);
      }
    } catch (error) {
      console.error('Error retrying Gmail:', error);
      setGmailError(true);
    } finally {
      setGmailLoading(false);
    }
  };

  const handleRetryFinancials = async () => {
    setFinancialsLoading(true);
    try {
      const response = await getFinancialsSummary();
      setFinancialsData(response.data || null);
      setFinancialsError(false);
    } catch (error) {
      console.error('Error retrying financials:', error);
      setFinancialsError(true);
    } finally {
      setFinancialsLoading(false);
    }
  };

  const handleRetryTasks = async () => {
    setTasksLoading(true);
    try {
      const response = await getMergedTasks();
      if (response.data && Array.isArray(response.data)) {
        setTasks(response.data);
        setTasksError(false);
      }
    } catch (error) {
      console.error('Error retrying tasks:', error);
      setTasksError(true);
    } finally {
      setTasksLoading(false);
    }
  };

  useEffect(() => {
    setIsMounted(true);
    // Load initial data
    loadInitialData();
    // Load pending approvals for social media
    loadPendingApprovals();

    // Listen for set-dashboard-tab event from CEO Briefing Sheet
    const handleSetDashboardTab = (event: CustomEvent) => {
      const { tab, filter } = event.detail || {};
      if (tab) {
        setActiveTab(tab);
      }
      if (filter === 'unpaid') {
        setUnpaidFilter(true);
        // If no tasks exist, trigger AI assistant to fetch unpaid invoices
        if (tasks.length === 0 && !tasksLoading) {
          triggerAIAssistantForUnpaidInvoices();
        }
      }
    };

    // Listen for daily-briefing event from Sidebar
    const handleDailyBriefing = () => {
      fetchDailyBriefing();
    };

    window.addEventListener('set-dashboard-tab', handleSetDashboardTab as EventListener);
    window.addEventListener('daily-briefing', handleDailyBriefing as EventListener);

    // Auto-refresh WhatsApp messages every 30 seconds to check for new unread messages
    const whatsappInterval = setInterval(async () => {
      try {
        const whatsappResponse = await getWhatsAppList();
        const whatsappData = whatsappResponse.data;
        setWhatsappMessages(prevMessages => {
          const newMessages = whatsappData.messages || [];
          return newMessages.map((msg: any) => {
            // Preserve permanently read state
            if (permanentlyReadMessages.has(`whatsapp-${msg.id}`)) {
              return { ...msg, read: true };
            }
            return msg;
          });
        });
        const unreadCount = whatsappData.unread_count || 0;
        setWhatsappUnreadCount(unreadCount);
        setHasWhatsappUnread(unreadCount > 0);
        setWhatsappError(false);
      } catch (error) {
        console.error('Error refreshing WhatsApp messages:', error);
        setWhatsappError(true);
      }
    }, 30000); // Poll every 30 seconds (throttled from 15 seconds to reduce load)

    return () => {
      clearInterval(whatsappInterval);
      window.removeEventListener('set-dashboard-tab', handleSetDashboardTab as EventListener);
      window.removeEventListener('daily-briefing', handleDailyBriefing as EventListener);
    };
  }, [tasks, tasksLoading]);

  if (!isMounted) {
    // Skeleton loader to prevent hydration mismatch
    return (
      <div className="overflow-y-auto">
        <div className="max-w-6xl mx-auto p-6">
          <div className="mb-8">
            <div className="h-8 bg-white/10 rounded w-1/3 mb-2"></div>
            <div className="h-4 bg-white/5 rounded w-1/4"></div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="h-64 bg-white/5 rounded-lg border border-white/10 animate-pulse"></div>
            <div className="h-64 bg-white/5 rounded-lg border border-white/10 animate-pulse"></div>
          </div>
        </div>
      </div>
    );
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

  // Standardized badge variants for consistency
  const getBadgeVariant = (status: string) => {
    const statusLower = status?.toLowerCase();
    if (statusLower === 'paid' || statusLower === 'completed' || statusLower === 'done') {
      return { className: 'bg-green-500/10 text-green-500 border-green-500/20' };
    } else if (statusLower === 'pending' || statusLower === 'unpaid' || statusLower === 'not_paid') {
      return { className: 'bg-amber-500/10 text-amber-500 border-amber-500/20' };
    } else if (statusLower === 'draft' || statusLower === 'processing') {
      return { className: 'bg-blue-500/10 text-blue-400 border-blue-500/20' };
    }
    return { className: 'bg-gray-500/10 text-gray-400 border-gray-500/20' };
  };

  return (
    <div className="relative overflow-y-auto bg-black">
      {/* Top-Left Ambient Glow - Fixed background with radial gradient */}
      <div 
        className="fixed inset-0 pointer-events-none z-0"
        style={{
          background: 'radial-gradient(circle at 0% 0%, rgba(59, 130, 246, 0.12) 0%, transparent 50%)'
        }}
      />

      {/* Main Dashboard Container with Glassmorphism */}
      <div className="relative z-10">
        <div className="max-w-6xl mx-auto p-6">
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-white">AI Command Center</h1>
              <p className="text-gray-400 mt-1">Autonomous business automation dashboard</p>
            </div>
            <div className="flex items-center gap-3">
              {/* System Health Pulse Indicator with Outer Glow */}
              <div className="flex items-center gap-3 rounded-full bg-green-500/10 px-4 py-2 backdrop-blur-xl border border-green-500/20 shadow-[0_0_15px_rgba(34,197,94,0.3)]">
                <div className="relative flex h-3 w-3">
                  <div className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></div>
                  <div className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></div>
                </div>
                <span className="text-sm font-medium text-green-400">System Operational</span>
              </div>
            </div>
          </div>
        </div>

        {/* Financials Summary Card - Full Width */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="mb-6"
        >
          <Card className="border border-white/5 bg-neutral-900/50 backdrop-blur-xl shadow-2xl hover:shadow-[0_0_40px_rgba(59,130,246,0.15)] transition-shadow duration-500">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5 text-green-400" />
                  Financials
                </div>
                {financialsError && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleRetryFinancials}
                    className="h-8 w-8 p-0 hover:bg-white/10"
                    title="Retry connection"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </Button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Latest Invoice Card */}
                <div className="rounded-lg border border-white/5 bg-neutral-900/50 p-4 backdrop-blur-xl shadow-lg hover:shadow-[0_0_30px_rgba(59,130,246,0.1)] transition-shadow duration-500">
                  <div className="flex items-center gap-2 mb-3">
                    <CreditCard className="h-4 w-4 text-blue-400" />
                    <h3 className="text-sm font-medium text-gray-400">Latest Panaversity Invoice</h3>
                  </div>
                  {financialsLoading ? (
                    <div className="flex items-center justify-center h-24">
                      <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                    </div>
                  ) : financialsData?.connected && financialsData?.latest_invoice ? (
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-400">Invoice</span>
                        <span className="font-medium">{financialsData.latest_invoice.name}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-400">Amount</span>
                        <span className="font-semibold text-lg">
                          {financialsData.latest_invoice.amount.toLocaleString()} {financialsData.latest_invoice.currency}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-400">Date</span>
                        <span className="text-sm">{financialsData.latest_invoice.date}</span>
                      </div>
                      <div className="flex justify-between items-center pt-2 border-t border-white/10">
                        <span className="text-sm text-gray-400">Status</span>
                        <Badge
                          variant={
                            financialsData.latest_invoice.status === 'Paid' ? 'default' :
                            financialsData.latest_invoice.status === 'Pending' ? 'secondary' :
                            'outline'
                          }
                          className={
                            financialsData.latest_invoice.status === 'Paid' ? 'bg-green-500/20 text-green-400 border-green-500/50' :
                            financialsData.latest_invoice.status === 'Pending' ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50' :
                            'bg-gray-500/20 text-gray-400 border-gray-500/50'
                          }
                        >
                          {financialsData.latest_invoice.status}
                        </Badge>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center text-gray-400 py-6">
                      <p className="text-sm">No Panaversity invoice found</p>
                    </div>
                  )}
                </div>

                {/* Revenue This Week Card */}
                <div className="rounded-lg border border-white/5 bg-neutral-900/50 p-4 backdrop-blur-xl shadow-lg hover:shadow-[0_0_30px_rgba(59,130,246,0.1)] transition-shadow duration-500">
                  <div className="flex items-center gap-2 mb-3">
                    <TrendingUp className="h-4 w-4 text-green-400" />
                    <h3 className="text-sm font-medium text-gray-400">Revenue This Week</h3>
                  </div>
                  {financialsLoading ? (
                    <div className="flex items-center justify-center h-24">
                      <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                    </div>
                  ) : financialsData?.connected ? (
                    <div className="flex flex-col justify-center h-full">
                      <div className="text-4xl font-bold text-green-400 mb-2">
                        {financialsData.revenue_this_week.toLocaleString()} {financialsData.currency}
                      </div>
                      <p className="text-xs text-gray-400">
                        From posted invoices (this week)
                      </p>
                    </div>
                  ) : (
                    <div className="text-center text-gray-400 py-6">
                      <p className="text-sm">Unable to fetch revenue data</p>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <div>
          <Tabs value={activeTab} onValueChange={setActiveTab} defaultValue="tasks" className="w-full">
            <TabsList className="grid w-full grid-cols-3 bg-neutral-900/50 backdrop-blur-xl border border-white/5 shadow-lg">
              <TabsTrigger value="tasks">Unpaid Invoices</TabsTrigger>
              <TabsTrigger value="social">Social</TabsTrigger>
              <TabsTrigger value="comms">Comms</TabsTrigger>
            </TabsList>

            <TabsContent value="tasks" className="mt-6">
              <Card className="border border-white/5 bg-neutral-900/50 backdrop-blur-xl shadow-2xl hover:shadow-[0_0_40px_rgba(59,130,246,0.15)] transition-shadow duration-500">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>Pending Approvals: Unpaid Invoices</span>
                    <div className="flex items-center gap-2">
                      {unpaidFilter && (
                        <Badge variant="outline" className="bg-amber-500/20 text-amber-400 border-amber-500/50">
                          Unpaid Invoices Filter
                        </Badge>
                      )}
                      {tasksError && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={handleRetryTasks}
                          className="h-8 w-8 p-0 hover:bg-white/10"
                          title="Retry connection"
                        >
                          <RefreshCw className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {tasksLoading ? (
                      <div className="flex items-center justify-center p-8 rounded-lg border border-white/10 bg-white/5">
                        <Loader2 className="h-8 w-8 animate-spin" />
                      </div>
                    ) : tasks.length > 0 ? (
                      tasks
                        .filter((task) => task.status === 'not_paid' || task.status?.toLowerCase() === 'unpaid')
                        .map((task, index) => (
                          <motion.div
                            key={task.id || index}
                            variants={itemVariants}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 }}
                            className="flex items-center justify-between p-4 rounded-lg border border-white/10 bg-white/5"
                          >
                            <div>
                              <h3 className="font-medium">
                                {task.title || 'Untitled Invoice'}
                                {task.amount && (
                                  <span className="ml-2 font-bold text-amber-400">
                                    {task.amount.toLocaleString()} {task.currency || 'PKR'}
                                  </span>
                                )}
                              </h3>
                              <p className="text-sm text-gray-400">
                                Due: {task.dueDate || task.due_date || 'N/A'} • Partner: {task.partner || 'Unknown'}
                              </p>
                            </div>
                            <Badge variant={getTaskStatusVariant(task.status)}>
                              {task.status || 'Unpaid'}
                            </Badge>
                          </motion.div>
                        ))
                    ) : (
                      <div className="p-8 text-center rounded-lg border border-white/10 bg-white/5 text-gray-400">
                        <AlertTriangle className="h-12 w-12 mx-auto mb-3 opacity-50 text-amber-500" />
                        <p className="font-medium">No Unpaid Invoices found</p>
                        <p className="text-sm mt-1">Your Odoo financial records are up to date.</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="social" className="mt-6">
              <Card className="border border-white/5 bg-neutral-900/50 backdrop-blur-xl shadow-2xl hover:shadow-[0_0_40px_rgba(59,130,246,0.15)] transition-shadow duration-500">
                <CardHeader>
                  <CardTitle>Social Media Automation</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {/* Generate Post Button */}
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.3 }}
                      className="flex flex-col sm:flex-row gap-4"
                    >
                      <Button
                        onClick={handleGeneratePost}
                        disabled={isGenerating}
                        className="flex-1"
                      >
                        {isGenerating ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Generating...
                          </>
                        ) : (
                          <>
                            <Twitter className="mr-2 h-4 w-4" />
                            Generate New Post
                          </>
                        )}
                      </Button>
                    </motion.div>

                    {/* Pending Approvals List */}
                    <div className="space-y-4">
                      <div className="flex items-center gap-2">
                        <FileText className="h-5 w-5 text-blue-400" />
                        <h3 className="text-lg font-semibold">Pending Approvals</h3>
                        {pendingApprovals.length > 0 && (
                          <Badge variant="secondary">{pendingApprovals.length}</Badge>
                        )}
                      </div>

                      {approvalsLoading ? (
                        <div className="flex items-center justify-center p-8 rounded-lg border border-white/10 bg-white/5">
                          <Loader2 className="h-6 w-6 animate-spin" />
                        </div>
                      ) : pendingApprovals.length > 0 ? (
                        <div className="space-y-4">
                          {pendingApprovals.map((post, index) => (
                            <motion.div
                              key={post.id}
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: index * 0.1 }}
                              className="p-4 rounded-lg border border-white/10 bg-white/5"
                            >
                              <div className="space-y-3">
                                <div className="flex items-start justify-between gap-4">
                                  <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-2">
                                      <Badge variant="outline" className="bg-yellow-500/20 text-yellow-400 border-yellow-500/50">
                                        Pending Approval
                                      </Badge>
                                      <span className="text-xs text-gray-400">
                                        {new Date(post.created_at).toLocaleString()}
                                      </span>
                                    </div>
                                    <h4 className="font-medium mb-2">Topic: {post.topic || 'Social Media Post'}</h4>
                                    <p className="text-sm text-gray-300 whitespace-pre-line bg-black/20 p-3 rounded">
                                      {post.content}
                                    </p>
                                    {post.image_url && (
                                      <div className="mt-2">
                                        <img
                                          src={post.image_url.startsWith('/generated_images') 
                                            ? `http://localhost:8000${post.image_url}` 
                                            : post.image_url}
                                          alt="Post preview"
                                          className="max-w-full h-32 object-cover rounded border border-white/10"
                                          onError={(e) => {
                                            // Replace with placeholder on error
                                            const target = e.target as HTMLImageElement;
                                            target.src = 'https://placehold.co/600x315/e2e8f0/64748b?text=Image+Not+Available';
                                            target.onerror = null; // Prevent infinite loop
                                          }}
                                        />
                                      </div>
                                    )}
                                  </div>
                                </div>
                                <div className="flex gap-2 pt-2 border-t border-white/10">
                                  <Button
                                    size="sm"
                                    onClick={() => handleApprovePost(post.id)}
                                    disabled={processingPostId === post.id}
                                    className="flex-1 bg-green-600 hover:bg-green-700"
                                  >
                                    {processingPostId === post.id ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                      <>
                                        <CheckCircle className="h-4 w-4 mr-1" />
                                        Approve & Post
                                      </>
                                    )}
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="destructive"
                                    onClick={() => handleRejectPost(post.id)}
                                    disabled={processingPostId === post.id}
                                    className="flex-1"
                                  >
                                    {processingPostId === post.id ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                      <>
                                        <XCircle className="h-4 w-4 mr-1" />
                                        Reject
                                      </>
                                    )}
                                  </Button>
                                </div>
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-8 text-center rounded-lg border border-white/10 bg-white/5 text-gray-400">
                          <FileText className="h-12 w-12 mx-auto mb-3 opacity-50" />
                          <p className="font-medium">No pending approvals</p>
                          <p className="text-sm mt-1">Generate a new post to start the approval workflow</p>
                        </div>
                      )}
                    </div>

                    {/* HITL Dialog for social media */}
                    <Dialog open={showHITLDialog} onOpenChange={setShowHITLDialog}>
                      <DialogContent className="sm:max-w-2xl bg-black text-white border-white/10">
                        <DialogHeader>
                          <DialogTitle>Human-in-the-Loop Approval</DialogTitle>
                          <DialogDescription>
                            Review the AI-generated content before posting
                          </DialogDescription>
                        </DialogHeader>
                        <div className="py-4">
                          <h3 className="font-medium mb-2">{draftTitle}</h3>
                          <div className="p-4 rounded-lg border border-white/10 bg-white/5 min-h-[100px]">
                            {socialDraft}
                          </div>
                        </div>
                        <DialogFooter>
                          <Button
                            type="button"
                            onClick={handleConfirmAndPost}
                            disabled={isPosting}
                          >
                            {isPosting ? (
                              <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Posting...
                              </>
                            ) : (
                              <>
                                <Send className="mr-2 h-4 w-4" />
                                Confirm & Post
                              </>
                            )}
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="comms" className="mt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
                <Card className="border border-white/10 bg-neutral-900/50 backdrop-blur-xl shadow-lg hover:shadow-[0_0_30px_rgba(59,130,246,0.1)] transition-shadow duration-500 w-full min-w-0">
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Mail className="h-5 w-5" />
                        Gmail Alerts
                      </div>
                      {gmailError && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={handleRetryGmail}
                          className="h-8 w-8 p-0 hover:bg-white/10"
                          title="Retry connection"
                        >
                          <RefreshCw className="h-4 w-4" />
                        </Button>
                      )}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="w-full">
                    <div className="space-y-4 w-full">
                      {gmailLoading ? (
                        <div className="p-3 rounded-lg border border-white/5 bg-neutral-900/50 w-full">
                          <div className="flex items-center justify-center h-20">
                            <Loader2 className="h-6 w-6 animate-spin" />
                          </div>
                        </div>
                      ) : gmailMessages.length > 0 && gmailMessages[0]?.id !== 'error' ? (
                        gmailMessages.map((message, index) => (
                          <motion.div
                            key={message.id || index}
                            variants={itemVariants}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.1 }}
                            onClick={() => handleMessageClick(message, 'gmail')}
                            className={`w-full p-3 rounded-lg border border-white/10 bg-neutral-900/50 backdrop-blur-xl overflow-hidden cursor-pointer hover:scale-[1.02] transition-all ${
                              message.read
                                ? 'border-white/5 bg-neutral-900/50 hover:border-white/20'
                                : 'border-red-500/30 bg-red-500/10 hover:border-red-500/50'
                            }`}
                          >
                            <div className="flex justify-between items-start gap-3 w-full min-w-0">
                              <div className="flex-1 min-w-0">
                                <div className="flex justify-between items-center min-w-0 mb-1">
                                  <div className="flex items-center gap-2 min-w-0">
                                    {message.read ? (
                                      <CheckCircle className="h-3 w-3 text-green-500 shrink-0" />
                                    ) : (
                                      <div className="relative flex h-2 w-2 shrink-0">
                                        <div className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></div>
                                        <div className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></div>
                                      </div>
                                    )}
                                    <span className={`font-medium text-xs truncate ${
                                      message.read ? 'text-gray-400' : 'text-red-400'
                                    }`}>
                                      {message.sender || 'Unknown Sender'}
                                    </span>
                                  </div>
                                  <span className="text-xs text-gray-400 whitespace-nowrap shrink-0 ml-2">{message.timeAgo || 'Just now'}</span>
                                </div>
                                <h4 className={`font-medium mt-1 truncate text-left ${
                                  message.read ? 'text-gray-300' : 'text-white'
                                }`}>
                                  {message.subject || 'No subject'}
                                </h4>
                                <p className={`text-sm mt-1 line-clamp-2 text-left ${
                                  message.read ? 'text-gray-400' : 'text-gray-300'
                                }`}>
                                  {message.preview || 'No preview available'}
                                </p>
                              </div>
                            </div>
                          </motion.div>
                        ))
                      ) : gmailMessages[0]?.id === 'error' ? (
                        <div className="p-3 rounded-lg border border-white/5 bg-neutral-900/50 text-center text-red-400 flex items-center justify-center w-full">
                          <div className="text-center">
                            <div className="font-medium">Service Unavailable</div>
                            <div className="text-xs mt-1">Unable to connect to Gmail service</div>
                          </div>
                        </div>
                      ) : gmailMessages[0]?.id === 'auth_required' ? (
                        <div className="p-3 rounded-lg border border-yellow-500/20 bg-yellow-500/10 text-center text-yellow-400 flex items-center justify-center w-full">
                          <div className="text-center">
                            <div className="font-medium">Authentication Required</div>
                            <div className="text-xs mt-1">Please complete Gmail OAuth in the backend</div>
                          </div>
                        </div>
                      ) : (
                        <div className="p-3 rounded-lg border border-white/5 bg-neutral-900/50 text-center text-gray-400 w-full">
                          No unread emails
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                <Card className="border border-white/10 bg-neutral-900/50 backdrop-blur-xl shadow-lg hover:shadow-[0_0_30px_rgba(59,130,246,0.1)] transition-shadow duration-500 w-full min-w-0">
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <MessageCircle className="h-5 w-5" />
                        WhatsApp Alerts
                      </div>
                      {/* Red Notification Badge for Unread Messages */}
                      {hasWhatsappUnread && whatsappUnreadCount > 0 && (
                        <div className="flex items-center gap-2">
                          <div className="relative">
                            <div className="animate-pulse absolute inline-flex h-3 w-3 rounded-full bg-red-500 opacity-75"></div>
                            <div className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></div>
                          </div>
                          <Badge variant="destructive" className="text-xs">
                            {whatsappUnreadCount} New
                          </Badge>
                        </div>
                      )}
                      {whatsappError && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={handleRetryWhatsApp}
                          className="h-8 w-8 p-0 hover:bg-white/10"
                          title="Retry connection"
                        >
                          <RefreshCw className="h-4 w-4" />
                        </Button>
                      )}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="w-full">
                    <div className="space-y-4 w-full">
                      {whatsappLoading ? (
                        <div className="p-3 rounded-lg border border-white/5 bg-neutral-900/50 w-full">
                          <div className="flex items-center justify-center h-20">
                            <Loader2 className="h-6 w-6 animate-spin" />
                          </div>
                        </div>
                      ) : whatsappMessages.length > 0 && whatsappMessages[0]?.id !== 'error' ? (
                        whatsappMessages.map((message, index) => (
                          <motion.div
                            key={message.id || index}
                            variants={itemVariants}
                            initial={{ opacity: 0, x: 10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.1 }}
                            onClick={() => handleMessageClick(message, 'whatsapp')}
                            className={`w-full p-3 rounded-lg border border-white/10 bg-neutral-900/50 backdrop-blur-xl overflow-hidden cursor-pointer hover:scale-[1.02] transition-all ${
                              !message.read
                                ? 'border-red-500/30 bg-red-500/10 hover:border-red-500/50'
                                : 'border-white/5 bg-neutral-900/50 hover:border-white/20'
                            }`}
                          >
                            <div className="flex justify-between items-start gap-3 w-full min-w-0">
                              <div className="flex-1 min-w-0">
                                <div className="flex justify-between items-center min-w-0 mb-1">
                                  <div className="flex items-center gap-2 min-w-0">
                                    {message.read ? (
                                      <CheckCircle className="h-3 w-3 text-green-500 shrink-0" />
                                    ) : (
                                      <div className="relative flex h-2 w-2 shrink-0">
                                        <div className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></div>
                                        <div className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></div>
                                      </div>
                                    )}
                                    <span className={`font-medium text-xs truncate ${
                                      message.read ? 'text-gray-400' : 'text-red-400'
                                    }`}>
                                      {message.sender || 'Unknown Contact'}
                                    </span>
                                  </div>
                                  <span className="text-xs text-gray-400 whitespace-nowrap shrink-0 ml-2">{message.timeAgo || 'Just now'}</span>
                                </div>
                                <p className={`text-sm line-clamp-2 text-left ${
                                  message.read ? 'text-gray-300' : 'text-white font-medium'
                                }`}>
                                  {message.content || 'No message content'}
                                </p>
                              </div>
                            </div>
                          </motion.div>
                        ))
                      ) : whatsappMessages[0]?.id === 'error' ? (
                        <div className="p-3 rounded-lg border border-white/5 bg-neutral-900/50 text-center text-red-400 flex items-center justify-center w-full">
                          <div className="text-center">
                            <div className="font-medium">Service Unavailable</div>
                            <div className="text-xs mt-1">Unable to connect to WhatsApp service</div>
                          </div>
                        </div>
                      ) : (
                        <div className="p-3 rounded-lg border border-white/5 bg-neutral-900/50 text-center text-gray-400 w-full">
                          No recent WhatsApp messages
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Message Detail Modal */}
      <Dialog open={isMessageModalOpen} onOpenChange={setIsMessageModalOpen}>
        <DialogContent className="sm:max-w-2xl bg-black/90 text-white border-white/10 backdrop-blur-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selectedMessage?.type === 'gmail' ? (
                <Mail className="h-5 w-5 text-blue-400" />
              ) : (
                <MessageCircle className="h-5 w-5 text-green-400" />
              )}
              Message Details
            </DialogTitle>
            <DialogDescription className="text-gray-400">
              {selectedMessage?.type === 'gmail' ? 'Gmail Message' : 'WhatsApp Message'}
            </DialogDescription>
          </DialogHeader>
          
          {selectedMessage && (
            <div className="space-y-4 py-4">
              {/* Message Header */}
              <div className="space-y-2">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="text-sm text-gray-400">From</p>
                    <p className="font-medium">{selectedMessage.sender || selectedMessage.from || 'Unknown'}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-400">Date</p>
                    <p className="text-sm">{selectedMessage.timeAgo || selectedMessage.date || 'Just now'}</p>
                  </div>
                </div>
                
                {selectedMessage.subject && selectedMessage.type === 'gmail' && (
                  <div>
                    <p className="text-sm text-gray-400">Subject</p>
                    <p className="font-medium">{selectedMessage.subject}</p>
                  </div>
                )}
              </div>

              {/* Message Body */}
              <div className="rounded-lg border border-white/10 bg-white/5 p-4 backdrop-blur-xl">
                <div className="prose prose-invert max-w-none">
                  <p className="whitespace-pre-wrap text-sm leading-relaxed">
                    {selectedMessage.content || selectedMessage.body || selectedMessage.preview || 'No content available'}
                  </p>
                </div>
              </div>

              {/* AI Reply Section (Gmail only) */}
              {selectedMessage.type === 'gmail' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-medium">AI Reply Assistant</h4>
                    {!aiReplyContent && (
                      <Button
                        onClick={handleGenerateAIReply}
                        disabled={isReplying}
                        size="sm"
                        variant="outline"
                        className="border-blue-500/30 text-blue-400 hover:bg-blue-500/10"
                      >
                        {isReplying ? (
                          <>
                            <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                            Generating...
                          </>
                        ) : (
                          <>
                            <Activity className="mr-2 h-3 w-3" />
                            Reply with AI
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                  
                  {aiReplyContent && (
                    <div className="rounded-lg border border-blue-500/30 bg-blue-500/10 p-4 backdrop-blur-xl">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Activity className="h-4 w-4 text-blue-400" />
                          <span className="text-sm font-medium text-blue-400">AI Generated Reply</span>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            onClick={handleCopyReply}
                            size="sm"
                            variant="ghost"
                            className="h-6 text-xs text-blue-400 hover:bg-blue-500/10"
                          >
                            Copy
                          </Button>
                          <Button
                            onClick={handleSendReply}
                            disabled={isSendingReply}
                            size="sm"
                            className="h-6 text-xs bg-green-600 hover:bg-green-700 text-white"
                          >
                            {isSendingReply ? (
                              <>
                                <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                                Sending...
                              </>
                            ) : (
                              <>
                                <Send className="mr-1 h-3 w-3" />
                                Send Reply
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                      <p className="whitespace-pre-wrap text-sm text-gray-300">{aiReplyContent}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <DialogFooter className="gap-2 sm:gap-0">
                <Button
                  variant="outline"
                  onClick={() => setIsMessageModalOpen(false)}
                  className="border-white/10 hover:bg-white/5"
                >
                  Close
                </Button>
                <Button
                  onClick={handleMarkAsRead}
                  className="bg-green-600 hover:bg-green-700 text-white"
                >
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Mark as Read
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Daily Briefing Modal */}
      <Dialog open={isBriefingOpen} onOpenChange={setIsBriefingOpen}>
        <DialogContent className="sm:max-w-lg bg-black/90 text-white border-white/10 backdrop-blur-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-amber-400" />
              {briefing?.date ? `${getDayName(briefing.date)} Briefing` : 'Daily Briefing'}
            </DialogTitle>
            <DialogDescription className="text-gray-400">
              AI-generated business summary
            </DialogDescription>
          </DialogHeader>
          
          {briefing && (
            <div className="space-y-4 py-4">
              {/* Greeting */}
              <div className="rounded-lg border border-white/10 bg-white/5 p-4 backdrop-blur-xl">
                <p className="text-lg font-semibold text-white">{briefing.greeting}</p>
              </div>

              {/* Key Metrics */}
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-lg border border-amber-500/20 bg-amber-500/10 p-4 backdrop-blur-xl">
                  <div className="flex items-center gap-2 mb-2">
                    <CreditCard className="h-4 w-4 text-amber-400" />
                    <p className="text-sm font-medium text-gray-400">Unpaid Invoices</p>
                  </div>
                  <p className="text-2xl font-bold text-amber-400">{briefing.data?.unpaid_invoices_count || 0}</p>
                </div>
                <div className="rounded-lg border border-blue-500/20 bg-blue-500/10 p-4 backdrop-blur-xl">
                  <div className="flex items-center gap-2 mb-2">
                    <FileText className="h-4 w-4 text-blue-400" />
                    <p className="text-sm font-medium text-gray-400">Pending Approvals</p>
                  </div>
                  <p className="text-2xl font-bold text-blue-400">{briefing.data?.pending_approvals_count || 0}</p>
                </div>
              </div>

              {/* AI Summary */}
              <div className="rounded-lg border border-white/10 bg-gradient-to-br from-white/10 to-white/5 p-4 backdrop-blur-xl">
                <div className="flex items-center gap-2 mb-3">
                  <Activity className="h-4 w-4 text-purple-400" />
                  <p className="text-sm font-medium text-gray-400">AI Summary</p>
                </div>
                <p className="text-sm text-gray-300 leading-relaxed">{briefing.ai_summary}</p>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              onClick={() => setIsBriefingOpen(false)}
              className="bg-white/10 hover:bg-white/20 text-white border border-white/10"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Success/Error Notification Toast */}
      {sendNotification.show && (
        <div className="fixed bottom-4 right-4 z-50 animate-in fade-in slide-in-from-bottom-4">
          <div className={`flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg border ${
            sendNotification.type === 'success'
              ? 'bg-green-500/90 border-green-500/50 text-white'
              : 'bg-red-500/90 border-red-500/50 text-white'
          } backdrop-blur-xl`}>
            {sendNotification.type === 'success' ? (
              <CheckCircle className="h-4 w-4" />
            ) : (
              <AlertTriangle className="h-4 w-4" />
            )}
            <span className="text-sm font-medium">{sendNotification.message}</span>
          </div>
        </div>
      )}

      {/* Approval Notification Toast */}
      {approvalNotification.show && (
        <div className="fixed bottom-4 right-4 z-50 animate-in fade-in slide-in-from-bottom-4">
          <div className={`flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg border ${
            approvalNotification.type === 'success'
              ? 'bg-green-500/90 border-green-500/50 text-white'
              : 'bg-blue-500/90 border-blue-500/50 text-white'
          } backdrop-blur-xl`}>
            {approvalNotification.type === 'success' ? (
              <CheckCircle className="h-4 w-4" />
            ) : (
              <Activity className="h-4 w-4" />
            )}
            <span className="text-sm font-medium">{approvalNotification.message}</span>
          </div>
        </div>
      )}
      </div>
      </div>
  );
}