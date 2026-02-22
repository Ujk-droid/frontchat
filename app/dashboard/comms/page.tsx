'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Mail, MessageCircle, Phone, Search, Filter, Clock, User, Send, Reply } from 'lucide-react';
import { getGmailUnread, getWhatsAppList } from '@/lib/api';

export default function CommsPage() {
  const [gmailMessages, setGmailMessages] = useState<any[]>([]);
  const [whatsappMessages, setWhatsappMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadCommsData();
  }, []);

  const loadCommsData = async () => {
    try {
      setLoading(true);
      
      // Load Gmail messages
      const gmailResponse = await getGmailUnread();
      setGmailMessages(gmailResponse.data || []);
      
      // Load WhatsApp messages
      const whatsappResponse = await getWhatsAppList();
      setWhatsappMessages(whatsappResponse.data || []);
    } catch (error) {
      console.error('Error loading communications data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Filter messages based on search term
  const filteredGmail = gmailMessages.filter(message =>
    message.sender?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    message.subject?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    message.preview?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredWhatsApp = whatsappMessages.filter(message =>
    message.sender?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    message.content?.toLowerCase().includes(searchTerm.toLowerCase())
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

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <motion.div 
        className="mb-8"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1 className="text-3xl font-bold">Communications Hub</h1>
        <p className="text-gray-400">Manage all your business communications in one place</p>
      </motion.div>

      {/* Search and Filter Controls */}
      <motion.div 
        className="flex flex-col sm:flex-row gap-4 mb-6"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search messages..."
            className="w-full pl-10 pr-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Button variant="outline" className="flex items-center gap-2">
          <Filter className="h-4 w-4" />
          Filter
        </Button>
      </motion.div>

      {/* Tabs for Gmail and WhatsApp */}
      <Tabs defaultValue="gmail" className="w-full">
        <TabsList className="grid w-full grid-cols-2 bg-white/5 backdrop-blur-xl border border-white/10">
          <TabsTrigger value="gmail" className="flex items-center gap-2">
            <Mail className="h-4 w-4" />
            Gmail
          </TabsTrigger>
          <TabsTrigger value="whatsapp" className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4" />
            WhatsApp
          </TabsTrigger>
        </TabsList>

        <TabsContent value="gmail" className="mt-6">
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
            </div>
          ) : filteredGmail.length > 0 ? (
            <motion.div 
              className="space-y-4"
              variants={containerVariants}
              initial="hidden"
              animate="visible"
            >
              {filteredGmail.map((message, index) => (
                <motion.div
                  key={message.id || index}
                  variants={itemVariants}
                  className="w-full"
                >
                  <Card className="border-white/10 bg-white/5 backdrop-blur-xl hover:bg-white/10 transition-colors cursor-pointer w-full">
                    <CardContent className="p-4 w-full">
                      <div className="flex flex-col gap-3 w-full">
                        <div className="flex justify-between items-start w-full">
                          <div className="flex items-start gap-3 flex-1 min-w-0">
                            <div className="bg-blue-500 rounded-full w-10 h-10 flex items-center justify-center shrink-0">
                              <User className="h-5 w-5 text-white" />
                            </div>
                            <div className="flex-1 min-w-0 text-left">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="font-medium text-left whitespace-normal break-words max-w-full">{message.sender || 'Unknown Sender'}</h3>
                                <Badge variant="secondary">{message.label || 'inbox'}</Badge>
                              </div>
                              <p className="font-medium text-left whitespace-normal break-words max-w-full">{message.subject || 'No Subject'}</p>
                              <p className="text-sm text-gray-400 text-left whitespace-normal break-words line-clamp-3 mt-1 max-w-full">
                                {message.preview || 'No preview available'}
                              </p>
                            </div>
                          </div>
                          <div className="text-right shrink-0 ml-2">
                            <p className="text-xs text-gray-400 whitespace-nowrap">{message.timeAgo || 'Just now'}</p>
                            {!message.read && (
                              <Badge className="mt-1">New</Badge>
                            )}
                          </div>
                        </div>
                      <div className="flex gap-2 mt-4">
                        <Button variant="outline" size="sm" className="flex items-center gap-1">
                          <Reply className="h-4 w-4" />
                          Reply
                        </Button>
                        <Button variant="outline" size="sm" className="flex items-center gap-1">
                          <Send className="h-4 w-4" />
                          Forward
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
              <Mail className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-300 mb-2">No Gmail messages</h3>
              <p className="text-gray-400">You have no unread messages</p>
            </motion.div>
          )}
        </TabsContent>

        <TabsContent value="whatsapp" className="mt-6">
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
            </div>
          ) : filteredWhatsApp.length > 0 ? (
            <motion.div 
              className="space-y-4"
              variants={containerVariants}
              initial="hidden"
              animate="visible"
            >
              {filteredWhatsApp.map((message, index) => (
                <motion.div
                  key={message.id || index}
                  variants={itemVariants}
                  className="w-full"
                >
                  <Card className="border-white/10 bg-white/5 backdrop-blur-xl hover:bg-white/10 transition-colors cursor-pointer w-full">
                    <CardContent className="p-4 w-full">
                      <div className="flex flex-col gap-3 w-full">
                        <div className="flex justify-between items-start w-full">
                          <div className="flex items-start gap-3 flex-1 min-w-0">
                            <div className="bg-green-500 rounded-full w-10 h-10 flex items-center justify-center shrink-0">
                              <MessageCircle className="h-5 w-5 text-white" />
                            </div>
                            <div className="flex-1 min-w-0 text-left">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="font-medium text-left whitespace-normal break-words max-w-full">{message.sender || 'Unknown Contact'}</h3>
                                <Badge variant="secondary">{message.type || 'received'}</Badge>
                              </div>
                              <p className="text-sm text-gray-400 text-left whitespace-normal break-words line-clamp-3 mt-1 max-w-full">
                                {message.content || 'No content available'}
                              </p>
                            </div>
                          </div>
                          <div className="text-right shrink-0 ml-2">
                            <p className="text-xs text-gray-400 whitespace-nowrap">{message.timeAgo || 'Just now'}</p>
                            {!message.read && (
                              <Badge className="mt-1">New</Badge>
                            )}
                          </div>
                        </div>
                      <div className="flex gap-2 mt-4">
                        <Button variant="outline" size="sm" className="flex items-center gap-1">
                          <Reply className="h-4 w-4" />
                          Reply
                        </Button>
                        <Button variant="outline" size="sm">
                          <Phone className="h-4 w-4" />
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
              <MessageCircle className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-300 mb-2">No WhatsApp messages</h3>
              <p className="text-gray-400">You have no recent messages</p>
            </motion.div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}