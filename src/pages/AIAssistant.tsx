import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Settings, Brain, MessageSquare, Send, Users, Search, Zap, BookOpen, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Link } from "react-router-dom";
import backendService from "@/services/backendService";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { motion, AnimatePresence } from "framer-motion";

// Purdue palette
const PURDUE_GOLD = "#DAA520";
const PURDUE_BLACK = "#000000";
const PURDUE_GOLD_HOVER = "#C19A06";

// Extract first name from user email or full name
const getFirstName = (user: any): string => {
  if (!user) return '';
  
  // Try to get from display name first
  if (user.name) {
    const firstName = user.name.split(' ')[0];
    if (firstName && firstName.length > 0) {
      return firstName;
    }
  }
  
  // Fallback to email prefix if name not available
  if (user.email && user.email.includes('@purdue.edu')) {
    const emailPrefix = user.email.split('@')[0];
    // Handle common patterns like firstname.lastname or firstlast
    if (emailPrefix.includes('.')) {
      return emailPrefix.split('.')[0];
    }
    // Return email prefix as fallback
    return emailPrefix;
  }
  
  return '';
};

interface ChatMessage {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: Date;
  provider?: string;
  model?: string;
  service?: 'ai';
  mode?: 't2sql' | 'planner' | 'general_chat';
  structured?: boolean;
  reasoning?: any;
  isThinking?: boolean;
}

interface ChatSession {
  id: string;
  title: string;
  lastMessage: Date;
  messageCount: number;
  service: ServiceType;
}

type ServiceType = 'ai' | 'transcript' | 'llm_centric';

export default function AIAssistant() {
  const { user } = useAuth();
  
  // Service toggle state
  const [currentService, setCurrentService] = useState<ServiceType>('ai');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  
  // Chat management state
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [editingChatId, setEditingChatId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  
  // DeepThink is enabled but thinking process is hidden by default for cleaner user experience
  const [showThinkingProcess, setShowThinkingProcess] = useState(false);
  const [showDemo, setShowDemo] = useState(false);
  
  // Ref for auto-scrolling to bottom
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Transcript mode state
  const [hasTranscriptData, setHasTranscriptData] = useState(false);
  const [transcriptSummary, setTranscriptSummary] = useState<any>(null);
  const [personalizedGreeting, setPersonalizedGreeting] = useState<string>("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  
  useEffect(() => {
    // Check URL parameters for transcript mode
    const urlParams = new URLSearchParams(window.location.search);
    const mode = urlParams.get('mode');
    
    if (mode === 'transcript') {
      setCurrentService('transcript');
      // Clear URL parameter after setting mode
      window.history.replaceState({}, '', window.location.pathname);
    } else {
      // Load service preference from localStorage
      const savedService = localStorage.getItem('preferred_service') as ServiceType;
      if (savedService && (savedService === 'ai' || savedService === 'transcript')) {
        setCurrentService(savedService);
      }
    }
    
    // Load chat sessions and handle new session creation
    initializeChatSessions();
    
    // Check for transcript data and load personalized greeting
    initializeTranscriptData();
  }, []);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
  }, [messages?.length || 0]);

  const initializeTranscriptData = async () => {
    // Simplified - no transcript processing
    setHasTranscriptData(false);
    loadSuggestions();
  };

  const loadSuggestions = async () => {
    try {
      const newSuggestions = await getSuggestions();
      setSuggestions(newSuggestions);
    } catch (error) {
      console.error('Error loading suggestions:', error);
      setSuggestions(["What courses should I take?", "Help me plan my degree"]);
    }
  };
  
  const loadChatSessions = () => {
    const saved = localStorage.getItem('chat_sessions');
    if (saved) {
      const sessions = JSON.parse(saved).map((session: any) => ({
        ...session,
        lastMessage: new Date(session.lastMessage)
      }));
      setChatSessions(sessions);
      return sessions;
    }
    return [];
  };
  
  const initializeChatSessions = () => {
    const sessions = loadChatSessions();
    
    // Always create a new chat on each visit/login
    const shouldCreateNewChat = true; // Always create new chat
    
    if (shouldCreateNewChat) {
      // Save current chat if it exists and has messages
      const currentId = localStorage.getItem('current_chat_id');
      if (currentId) {
        // The current chat will remain in history for user to access later
        localStorage.removeItem('current_chat_id');
      }
      
      // Create a fresh new chat session
      createNewChatOnVisit();
    } else if (sessions?.length > 0) {
      // Fallback: load most recent chat (this path won't be used given always creating new)
      const mostRecentSession = sessions[0];
      setCurrentChatId(mostRecentSession.id);
      loadChatMessages(mostRecentSession.id);
    }
  };
  
  const createNewChatOnVisit = () => {
    const newChatId = `chat_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const newSession: ChatSession = {
      id: newChatId,
      title: 'New Chat',
      lastMessage: new Date(),
      messageCount: 0,
      service: currentService || 'ai'
    };
    
    // Add to beginning of sessions list (most recent first)
    const existingSessions = loadChatSessions();
    const updatedSessions = [newSession, ...existingSessions];
    saveChatSessions(updatedSessions);
    
    // Set as current chat
    setCurrentChatId(newChatId);
    localStorage.setItem('current_chat_id', newChatId);
    setMessages([]);
    
    console.log('🆕 Created new chat session on visit:', newChatId);
  };
  
  const saveChatSessions = (sessions: ChatSession[]) => {
    localStorage.setItem('chat_sessions', JSON.stringify(sessions));
    setChatSessions(sessions);
  };
  
  const loadChatMessages = (chatId: string) => {
    const saved = localStorage.getItem(`chat_messages_${chatId}`);
    if (saved) {
      const messages = JSON.parse(saved).map((msg: any) => ({
        ...msg,
        timestamp: new Date(msg.timestamp)
      }));
      setMessages(messages);
    }
  };
  
  const saveChatMessages = (chatId: string, messages: ChatMessage[]) => {
    localStorage.setItem(`chat_messages_${chatId}`, JSON.stringify(messages));
  };
  
  const createNewChat = () => {
    const newChatId = Date.now().toString();
    const newSession: ChatSession = {
      id: newChatId,
      title: 'New Chat',
      lastMessage: new Date(),
      messageCount: 0,
      service: currentService
    };
    
    const updatedSessions = [newSession, ...chatSessions];
    saveChatSessions(updatedSessions);
    setCurrentChatId(newChatId);
    localStorage.setItem('current_chat_id', newChatId);
    setMessages([]);
  };
  
  const switchToChat = (chatId: string) => {
    // Save current chat messages
    if (currentChatId) {
      saveChatMessages(currentChatId, messages);
    }
    
    setCurrentChatId(chatId);
    localStorage.setItem('current_chat_id', chatId);
    loadChatMessages(chatId);
    
    // Update service to match chat session
    const session = chatSessions.find(s => s.id === chatId);
    if (session) {
      setCurrentService(session.service);
    }
  };
  
  const deleteChat = (chatId: string) => {
    const updatedSessions = chatSessions.filter(s => s.id !== chatId);
    saveChatSessions(updatedSessions);
    
    // Remove messages from localStorage
    localStorage.removeItem(`chat_messages_${chatId}`);
    
    // If deleting current chat, switch to another or create new
    if (currentChatId === chatId) {
      if (updatedSessions?.length > 0) {
        switchToChat(updatedSessions[0].id);
      } else {
        setCurrentChatId(null);
        setMessages([]);
        localStorage.removeItem('current_chat_id');
      }
    }
  };
  
  const renameChat = (chatId: string, newTitle: string) => {
    const updatedSessions = chatSessions.map(s => 
      s.id === chatId ? { ...s, title: newTitle } : s
    );
    saveChatSessions(updatedSessions);
    setEditingChatId(null);
  };
  
  const updateCurrentSession = (messages: ChatMessage[]) => {
    if (!currentChatId) return;
    
    const session = chatSessions.find(s => s.id === currentChatId);
    if (!session) return;
    
    const updatedSession = {
      ...session,
      lastMessage: new Date(),
      messageCount: messages?.length || 0,
      title: session.title === 'New Chat' && (messages?.length || 0) > 0 ? 
        messages[0].content.slice(0, 30) + (messages[0].content.length > 30 ? '...' : '') : 
        session.title
    };
    
    const updatedSessions = chatSessions.map(s => 
      s.id === currentChatId ? updatedSession : s
    );
    saveChatSessions(updatedSessions);
  };
  
  const handleServiceToggle = (service: ServiceType) => {
    setCurrentService(service);
    localStorage.setItem('preferred_service', service);
    // Don't clear messages automatically - let user decide
    
    // Reload suggestions when service changes
    setTimeout(loadSuggestions, 100);
  };

  // Intelligent service detection function
  const detectAppropriateService = (query: string): ServiceType => {
    const lowerQuery = query.toLowerCase().trim();
    
    // Greeting patterns - should use AI service
    const greetingPatterns = [
      /^(hi|hello|hey|greetings|good\s+(morning|afternoon|evening)|what's\s+up|howdy)\b/i,
      /^(hi\s+there|hello\s+there|hey\s+there)\b/i
    ];
    
    if (greetingPatterns.some(pattern => pattern.test(lowerQuery))) {
      return 'ai';
    }
    
    // LinkedIn search patterns removed - no longer supported
    
    // Academic/course patterns - should use AI service
    const academicPatterns = [
      /\b(cs\d{3,5}|course|prerequisite|credit|degree|track|semester|grade)\b/i,
      /\b(machine\s+intelligence|software\s+engineering|mi|se)\b/i,
      /\b(plan|schedule|graduation|requirement)\b/i
    ];
    
    if (academicPatterns.some(pattern => pattern.test(lowerQuery))) {
      return 'ai';
    }
    
    // Default to current service if no clear pattern
    return currentService;
  };

  const handleSendMessage = async () => {
    if (!input.trim() || isLoading) return;
    
    const trimmedInput = input.trim();
    setIsLoading(true);
    const messageId = Date.now().toString();
    
    // Add user message immediately
    const userMessage: ChatMessage = {
      id: messageId,
      content: trimmedInput,
      role: 'user',
      timestamp: new Date(),
      service: 'ai'
    };
    
    // Ensure we have a current chat
    let chatId = currentChatId;
    if (!chatId) {
      createNewChat();
      chatId = Date.now().toString(); // This will be the new chat ID
      setCurrentChatId(chatId);
    }
    
    const updatedMessages = [...messages, userMessage];
    console.log("🔵 Adding user message:", userMessage.content);
    console.log("🔵 Updated messages array:", updatedMessages?.length || 0);
    setMessages(updatedMessages);
    
    // Clear input immediately
    setInput('');

    try {
      // Use CLI server for all AI processing
      console.log("🔵 Sending message to CLI server:", trimmedInput);
      
      const response = await backendService.sendQueryToCLI(trimmedInput);
      
      console.log("🔵 CLI server response:", response);
      
      let assistantMessage: ChatMessage;
      
      if (response && response.success) {
        assistantMessage = {
          id: `${messageId}_response`,
          content: response.response || 'No response received',
          role: 'assistant',
          timestamp: new Date(),
          service: 'ai',
          provider: 'CLI AI Assistant',
          reasoning: response.thinking ? {
            thinking_steps: [response.thinking],
            confidence: response.confidence || 0.8,
            sources: response.sources || []
          } : undefined
        };
      } else {
        throw new Error(response?.error || 'No response from CLI server');
      }
      
      const finalMessages = [...updatedMessages, assistantMessage];
      console.log("🔵 Final messages array:", finalMessages?.length || 0);
      setMessages(finalMessages);
      
      // Update current session and save
      if (currentChatId) {
        updateCurrentSession(finalMessages);
        saveChatMessages(currentChatId, finalMessages);
      }
      
    } catch (error) {
      console.error('Chat error:', error);
      
      // Add error message
      const errorMessage: ChatMessage = {
        id: `${messageId}_error`,
        content: `Sorry, I'm having trouble connecting to the AI system. Please make sure the CLI server is running in Terminal 1. Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        role: 'assistant',
        timestamp: new Date(),
        service: 'ai',
        provider: 'Error Handler'
      };
      
      const finalMessages = [...updatedMessages, errorMessage];
      console.log("🔴 Error path - Final messages:", finalMessages?.length || 0);
      setMessages(finalMessages);
      
      // Update current session and save
      if (currentChatId) {
        updateCurrentSession(finalMessages);
        saveChatMessages(currentChatId, finalMessages);
      }
      
      // Clear input after a brief delay so user can see their message was sent
      setTimeout(() => setInput(""), 500);
    } finally {
      setIsLoading(false);
    }
  };
  
  const getSuggestions = async () => {
    // Simple suggestions for AI assistant
    return [
      "What courses should I take for CS 18000?",
      "Help me plan my CS degree"
    ];
  };

  // Simplified AI Assistant - no service switching

  return (
    <main className="h-[calc(100vh-var(--header-h,64px))] bg-purdue-black text-purdue-text overflow-hidden">
      <section className="flex h-full">
        {/* Sidebar - Compact Purdue-themed */}
        <motion.div 
          className={`${isSidebarOpen ? 'w-56' : 'w-0'} transition-all duration-300 ease-in-out overflow-hidden bg-purdue-ink border-r border-purdue-line/60 flex-shrink-0 relative`}
          initial={{ x: -100, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.5 }}
        >
          {isSidebarOpen && (
            <div className="sidebar-content flex flex-col h-full p-3 transition-all duration-300 ease-in-out opacity-100">
              {/* Sidebar Header */}
              <div className="flex flex-col mb-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-purdue-text">Chat History</h2>
                  <Button
                    onClick={createNewChat}
                    size="sm"
                    className="bg-purdue-gold hover:opacity-90 text-purdue-black transition-all duration-200 hover:scale-105 px-2 py-1 rounded-xl font-medium shadow"
                  >
                    <MessageSquare size={12} className="mr-1" />
                    <span className="text-xs">New</span>
                  </Button>
                </div>
                <div className="text-xs text-purdue-muted mt-1">
                  💡 Each visit starts fresh - Previous chats saved below
                </div>
              </div>
              
              {/* Chat Sessions List */}
              <div className="flex-1 overflow-y-auto space-y-1.5 custom-scrollbar pr-1">
                {chatSessions.map((session) => (
                  <div
                    key={session.id}
                    className={`chat-session-item p-2.5 rounded-xl cursor-pointer transition-all duration-200 ${
                      currentChatId === session.id
                        ? 'bg-[#1A1B1E] border border-purdue-line/80 shadow-sm'
                        : 'bg-[#151617] border border-purdue-line/60 hover:bg-[#1A1B1E] hover:border-purdue-line/80'
                    }`}
                    onClick={() => switchToChat(session.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        {editingChatId === session.id ? (
                          <input
                            value={editingTitle}
                            onChange={(e) => setEditingTitle(e.target.value)}
                            onKeyPress={(e) => {
                              if (e.key === 'Enter') {
                                renameChat(session.id, editingTitle);
                              }
                            }}
                            onBlur={() => renameChat(session.id, editingTitle)}
                            className="bg-[#151617] text-purdue-text text-xs rounded px-1.5 py-0.5 w-full border border-purdue-line/60"
                            autoFocus
                          />
                        ) : (
                          <h3 className="text-xs font-medium text-purdue-text truncate">
                            {session.title}
                          </h3>
                        )}
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[10px] text-purdue-muted">
                            {session.messageCount} msgs
                          </span>
                          <span className="text-[10px] text-purdue-muted">-</span>
                          <span className="text-[10px] text-purdue-muted">
                            {session.lastMessage.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          </span>
                          {currentChatId !== session.id && (
                            <span className="text-[9px] text-purdue-gold bg-purdue-gold/20 px-1.5 py-0.5 rounded-md">
                              Saved
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5 ml-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-5 w-5 p-0 hover:bg-[#1A1B1E]"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingChatId(session.id);
                            setEditingTitle(session.title);
                          }}
                        >
                          <Search size={10} className="text-purdue-muted" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-5 w-5 p-0 hover:bg-red-900/30 text-red-400 hover:text-red-300"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteChat(session.id);
                          }}
                        >
                          <span className="text-xs">×</span>
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
                
                {chatSessions?.length === 0 && (
                  <div className="text-center text-purdue-muted text-sm py-8">
                    <MessageSquare size={24} className="mx-auto mb-2 opacity-50" />
                    <div>No chat history yet.</div>
                    <div className="text-xs mt-1">Your conversations will appear here</div>
                  </div>
                )}
              </div>
            </div>
          )}
        </motion.div>
        
        {/* Main Chat Area - Grid Layout */}
        <div className="flex-1 grid grid-rows-[auto,1fr,auto] h-full">
          {/* Header - Sticky by virtue of grid */}
          <motion.div 
            className="flex items-center justify-between px-6 py-3 border-b border-purdue-line/60 bg-purdue-ink"
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <div className="flex items-center gap-4">
              {/* Sidebar Toggle */}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                className="text-purdue-muted hover:text-purdue-text hover:bg-[#1A1B1E] transition-all duration-200 rounded-xl"
                title={isSidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
              >
                {isSidebarOpen ? (
                  <PanelLeftClose size={16} />
                ) : (
                  <PanelLeftOpen size={16} />
                )}
              </Button>
              
              <div className="flex flex-col">
                <div className="text-lg font-medium text-purdue-text">
                  {personalizedGreeting || (() => {
                    const firstName = getFirstName(user);
                    if (firstName) {
                      return `Welcome ${firstName}!`;
                    }
                    return "AI Assistant";
                  })()}
                </div>
                <div className="text-xs text-purdue-muted flex items-center gap-1">
                  {(() => {
                    const currentSession = chatSessions.find(s => s.id === currentChatId);
                    const isNewSession = !currentSession || currentSession.messageCount === 0;
                    
                    if (isNewSession) {
                      return (
                        <>
                          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                          New Chat Session
                        </>
                      );
                    } else {
                      return (
                        <>
                          <div className="w-2 h-2 bg-purdue-gold rounded-full"></div>
                          Viewing Saved Chat - {currentSession.lastMessage.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        </>
                      );
                    }
                  })()} 
                </div>
              </div>
              
              {/* Service Toggle */}
              <div className="flex items-center gap-1 p-1 bg-[#151617] border border-purdue-line/60 rounded-xl">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleServiceToggle('ai')}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl transition-all ${
                    currentService === 'ai' 
                      ? 'bg-[#1A1B1E] text-purdue-text border border-purdue-line/80' 
                      : 'text-purdue-muted hover:text-purdue-text hover:bg-[#151617]'
                  }`}
                >
                  <Brain size={14} />
                  AI Assistant
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleServiceToggle('transcript')}
                  disabled={!hasTranscriptData}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl transition-all ${
                    currentService === 'transcript' 
                      ? 'bg-[#1A1B1E] text-purdue-text border border-purdue-line/80' 
                      : hasTranscriptData
                        ? 'text-purdue-muted hover:text-purdue-text hover:bg-[#151617]'
                        : 'text-purdue-muted/50 cursor-not-allowed'
                  }`}
                  title={hasTranscriptData ? 'Personalized advice based on your transcript' : 'Upload a transcript first'}
                >
                  <BookOpen size={14} />
                  Transcript
                  {!hasTranscriptData && <span className="text-xs text-purdue-muted">(!)</span>}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleServiceToggle('llm_centric')}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl transition-all ${
                    currentService === 'llm_centric' 
                      ? 'bg-[#1A1B1E] text-purdue-text border border-purdue-line/80' 
                      : 'text-purdue-muted hover:text-purdue-text hover:bg-[#151617]'
                  }`}
                >
                  <Brain size={14} />
                  LLM-Centric
                </Button>
              </div>
                
              
              {/* Status Indicator */}
              {(currentService === 'ai' || (currentService === 'transcript' && hasTranscriptData)) && (
                <div className={`flex items-center gap-1 px-2 py-1 rounded-xl ${
                  currentService === 'transcript' 
                    ? 'bg-purdue-gold/20 border border-purdue-gold/50' 
                    : 'bg-purdue-gold/20 border border-purdue-gold/50'
                }`}>
                  <div className="w-2 h-2 rounded-full bg-purdue-gold"></div>
                  <span className="text-xs font-medium text-purdue-gold">
                    {currentService === 'transcript' ? 
                      `📊 Personalized - ${transcriptSummary?.studentName?.split(' ')[0] || 'Student'}` :
                      `AI Assistant`}
                  </span>
                </div>
              )}
            </div>
            
            <div className="flex items-center gap-2">
              <Link to="/settings">
                <Button variant="ghost" size="sm" className="text-purdue-muted hover:text-purdue-text hover:bg-[#1A1B1E] rounded-xl">
                  <Settings size={16} />
                </Button>
              </Link>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  if (currentChatId) {
                    const updatedMessages: ChatMessage[] = [];
                    setMessages(updatedMessages);
                    saveChatMessages(currentChatId, updatedMessages);
                    updateCurrentSession(updatedMessages);
                  }
                }}
                disabled={messages?.length === 0}
                className="text-purdue-muted hover:text-purdue-text hover:bg-[#1A1B1E] rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Clear Chat
              </Button>
            </div>
          </motion.div>
            
          {/* Messages Area - Takes 1fr height, scrolls internally */}
          <div className="overflow-y-auto pr-1 px-6 py-4">
            <div className="space-y-2">
              {messages?.length === 0 ? (
                <div></div>
              ) : (
                <div className="space-y-2">
                  {/* DeepThink is always enabled - no demo needed */}
                  
                  {messages.map((message) => {
                    // Show thinking process for AI messages with reasoning
                    if (message.role === 'assistant' && message.reasoning && !message.isThinking) {
                      const enhancedMessage = {
                        id: message.id,
                        role: message.role,
                        content: message.content,
                        timestamp: message.timestamp,
                        isThinking: false,
                        reasoning: {
                          steps: message.reasoning.thinking_steps,
                          isComplete: true,
                          currentStep: message.reasoning?.thinking_steps?.length || 0
                        },
                        metadata: {
                          confidence_score: message.reasoning.confidence_score,
                          reasoning_time: message.reasoning.reasoning_time,
                          model_used: message.reasoning.model_used,
                          thinkingSummary: message.reasoning.thinkingSummary
                        }
                      };
                      
                      return (
                        <div key={message.id} className="space-y-2">
                          {/* Thinking Process */}
                          {showThinkingProcess && (
                            <div className="mt-2 p-3 bg-gray-100 rounded-lg">
                              <div className="text-sm text-gray-700">
                                {message.reasoning.thinking_steps?.map((step: string, index: number) => (
                                  <div key={index} className="mb-1">• {step}</div>
                                ))}
                              </div>
                            </div>
                          )}
                          
                          {/* Final Response */}
                          <div className="flex justify-start">
                            <div className="max-w-[65%] bg-purdue-ink border border-purdue-line/60 text-purdue-text rounded-xl px-3 py-2 shadow-sm">
                              <div className="whitespace-pre-wrap break-words text-sm">
                                {message.content}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    }
                    
                    // Handle thinking messages (loading state)
                    if (message.isThinking) {
                      return (
                        <div key={message.id} className="flex justify-start">
                          <div className="bg-purdue-ink/50 border border-purdue-line/30 rounded-xl p-3 shadow-sm max-w-[65%]">
                            <div className="flex items-center gap-3">
                              <div className="p-2 rounded-xl bg-purdue-gold/20">
                                <Brain size={16} className="text-purdue-gold animate-pulse" />
                              </div>
                              <div>
                                <div className="text-sm font-medium text-purdue-text">
                                  DeepThink in progress...
                                </div>
                                <div className="text-xs text-purdue-muted">
                                  Analyzing your question with AI reasoning
                                </div>
                              </div>
                            </div>
                            <div className="mt-3 flex items-center gap-2">
                              <div className="flex gap-1">
                                <div className="w-2 h-2 bg-purdue-gold rounded-full animate-bounce" style={{animationDelay: '0ms'}}></div>
                                <div className="w-2 h-2 bg-purdue-gold rounded-full animate-bounce" style={{animationDelay: '150ms'}}></div>
                                <div className="w-2 h-2 bg-purdue-gold rounded-full animate-bounce" style={{animationDelay: '300ms'}}></div>
                              </div>
                              <span className="text-xs text-purdue-muted">Processing contextual factors...</span>
                            </div>
                          </div>
                        </div>
                      );
                    }
                    
                    // Standard message rendering
                    return (
                      <div
                        key={message.id}
                        className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div className={`max-w-[65%] rounded-xl px-3 py-2 shadow-sm ${
                          message.role === 'user' 
                            ? 'self-end bg-purdue-gold text-purdue-black' 
                            : 'self-start bg-purdue-ink border border-purdue-line/60 text-purdue-text'
                        }`}>
                          <div className="whitespace-pre-wrap break-words text-sm">
                            {message.content}
                          </div>
                          {message.role === 'assistant' && (message.provider || message.service) && (
                            <div className="mt-2 text-[10px] opacity-70 flex items-center gap-1.5">
                              {message.service === 'ai' && (
                                <span className="bg-purdue-gold/20 text-purdue-gold px-2 py-1 rounded-lg flex items-center gap-1">
                                  <Brain size={10} />
                                  AI Assistant
                                </span>
                              )}
                              {message.provider && message.service === 'ai' && (
                                <span className="bg-purdue-gold/20 text-purdue-gold px-2 py-1 rounded-lg text-[9px]">
                                  {message.provider}
                                </span>
                              )}
                              {message.structured && message.mode && (
                                <span className="bg-purdue-gold/20 text-purdue-gold px-2 py-1 rounded-lg flex items-center gap-1">
                                  <Brain size={10} />
                                  {`Reasoning: ${message.mode}`}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                {/* Scroll anchor */}
                <div ref={messagesEndRef} />
              </div>
            )}
            </div>
          </div>
            
          {/* Input Area - Sticky at bottom */}
          <motion.div 
            className="border-t border-purdue-line/60 bg-purdue-ink px-4 py-3"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.4 }}
          >
            {/* DeepThink control */}
            {currentService === 'ai' && (
              <div className="mb-2.5 flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-[10px] text-purdue-muted">
                  <input
                    type="checkbox"
                    checked={showThinkingProcess}
                    onChange={(e) => setShowThinkingProcess(e.target.checked)}
                    className="rounded accent-purdue-gold"
                  />
                  Advanced Analysis
                </label>
                <div className="text-xs text-purdue-muted">
                  AI-powered academic assistance
                </div>
              </div>
            )}
            
            <div className="flex items-end gap-2">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                rows={1}
                placeholder="Ask about CS tracks, courses, or requirements..."
                className="w-full resize-none rounded-xl bg-[#151617] text-purdue-text placeholder-purdue-muted border border-purdue-line/60 focus:outline-none focus:ring-2 focus:ring-purdue-gold/40 focus:border-purdue-gold/40 px-4 py-3 max-h-48 disabled:opacity-50"
                onKeyPress={(e) => e.key === "Enter" && !e.shiftKey && !isLoading && (e.preventDefault(), handleSendMessage())}
                disabled={isLoading}
              />
              <button
                onClick={handleSendMessage}
                disabled={!input.trim() || isLoading}
                className="rounded-xl px-4 py-3 bg-purdue-gold text-purdue-black font-medium shadow hover:opacity-90 active:opacity-80 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                {isLoading ? (
                  <motion.div 
                    className="w-5 h-5 border-2 border-current border-t-transparent rounded-full"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                  />
                ) : (
                  <Send size={18} />
                )}
              </button>
            </div>
              
            
            {currentService === 'ai' && (
              <div className="mt-3 text-xs text-purdue-muted text-center">
                🧠 <span className="text-purdue-gold">AI Assistant</span> powered by advanced reasoning - Multi-level intelligence - Personalized CS guidance
              </div>
            )}
            {currentService === 'transcript' && (
              <div className="mt-3 text-xs text-purdue-muted text-center">
                {hasTranscriptData ? (
                  <span>
                    📊 <span className="text-purdue-gold">Personalized Academic Advisor</span> - Based on {transcriptSummary?.studentName}'s transcript - 
                    <Link to="/transcript-management" className="text-purdue-gold hover:underline ml-1">Update transcript</Link>
                  </span>
                ) : (
                  <span>
                    📋 <span className="text-purdue-muted">Transcript mode</span> - 
                    <Link to="/transcript-management" className="text-purdue-gold hover:underline ml-1">Upload your transcript</Link> for personalized advice
                  </span>
                )}
              </div>
            )}
          </motion.div>
        </div>
      </section>
    </main>
  );
}