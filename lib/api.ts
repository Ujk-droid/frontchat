import axios from 'axios';

// Get the API URL from environment variables, with fallback to default
// Using 127.0.0.1 instead of localhost to avoid DNS resolution delays on Windows
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';

// Set global axios timeout to 90 seconds for slow AI and Twilio responses
axios.defaults.timeout = 90000; // 90 seconds

// Create an Axios instance for the backend API
// Timeout increased to 90 seconds to accommodate slow API responses from Gmail/Odoo/Twilio/AI
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 90000, // 90 seconds timeout
});

// System Health endpoints
export const getSystemHealth = () => apiClient.get('/api/system/health');
export const getIntelligenceLogs = () => apiClient.get('/api/system/intelligence-logs');

// Tasks endpoints
export const getMergedTasks = () => apiClient.get('/api/taskMerged');

// Business endpoints
export const getOdooSummary = () => apiClient.get('/api/odoo/summary');
export const getInvoicesList = () => apiClient.get('/api/invoices/list');
export const getFinancialsSummary = () => apiClient.get('/api/financials/summary');

// Comms endpoints
export const getGmailUnread = () => apiClient.get('/api/gmail/unread');
export const getWhatsAppList = () => apiClient.get('/api/whatsapp/list');

// Vault endpoints
export const getVaultList = () => apiClient.get('/api/vault/list');
export const getVaultFileSummary = () => apiClient.get('/api/vault/file-summary');

// Social endpoints
export const generatePost = (data: any) => apiClient.post('/api/social/generate-post', data);
export const postToLinkedIn = (data: any) => apiClient.post('/api/social/post-linkedin', data);
export const getPendingApprovals = () => apiClient.get('/api/social/pending-approvals');
export const approvePost = (data: { post_id: string; scheduled_time?: string }) => apiClient.post('/api/social/approve', data);
export const rejectPost = (data: { post_id: string }) => apiClient.post('/api/social/reject', data);

// AI Chat endpoint
export const sendChatMessage = (data: any) => apiClient.post('/api/chat', data);

// Gmail endpoints
export const sendEmailReply = (data: { email_id: string; reply_body: string }) => apiClient.post('/api/gmail/send-reply', data);
export const markGmailAsRead = (data: { email_id: string }) => apiClient.post('/api/gmail/mark-read', data);

// WhatsApp endpoints
export const markWhatsAppAsRead = (data: { message_id: string }) => apiClient.post('/api/whatsapp/mark-read', data);

// Intelligence logging endpoint
export const logToIntelligence = (data: { action: string; description: string }) => apiClient.post('/api/system/log-intelligence', data);

// CEO Briefing endpoints
export const getLatestBriefing = () => apiClient.get('/api/briefing/latest');
export const generateBriefing = () => apiClient.post('/api/briefing/generate');

// Daily Briefing endpoint
export const getDailyBriefing = () => apiClient.get('/api/daily-briefing');

export default apiClient;