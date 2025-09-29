/**
 * BoilerAI Backend Service
 * 
 * Simple service for communicating with the BoilerAI backend.
 * Handles both REST and WebSocket connections.
 * NO AI logic - just sends queries and receives responses.
 */

import { logger } from '@/utils/logger';

export interface QueryRequest {
  query: string;
  session_id: string;
  mode?: 'hybrid' | 'n8n_only' | 'langchain_only' | 'fallback';
}

export interface QueryResponse {
  success: boolean;
  query: string;
  response: string;
  pipeline_used: string;
  execution_time: number;
  intent: string;
  entities: Record<string, any>;
  confidence: number;
  session_id: string;
  timestamp: string;
  metadata?: Record<string, any>;
  error_message?: string;
}

export interface WebSocketMessage {
  query: string;
  mode?: 'hybrid' | 'n8n_only' | 'langchain_only' | 'fallback';
}

export interface WebSocketEvent {
  type: 'status' | 'response' | 'error' | 'token';
  data: any;
}

class BackendService {
  private baseUrl: string;
  private wsUrl: string;
  private ws: WebSocket | null = null;
  private wsListeners: Map<string, (event: WebSocketEvent) => void> = new Map();

  constructor() {
    // Use website backend (with auth, rate limiting, logging) that proxies to localhost:8000
    this.baseUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5001/api';
    this.wsUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:5001';
  }

  /**
   * Get or generate session ID
   */
  getSessionId(): string {
    let sessionId = localStorage.getItem('advisor_session_id');
    if (!sessionId) {
      sessionId = crypto.randomUUID();
      localStorage.setItem('advisor_session_id', sessionId);
    }
    return sessionId;
  }

  /**
   * Send query via REST API (uses website backend /advisor/chat endpoint)
   */
  async sendQuery(
    query: string, 
    mode?: 'hybrid' | 'n8n_only' | 'langchain_only' | 'fallback'
  ): Promise<QueryResponse> {
    const sessionId = this.getSessionId();
    
    try {
      logger.info('Sending query to website backend', { query: query.substring(0, 50) + '...' });
      
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout
      
      const response = await fetch(`${this.baseUrl}/advisor/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: query,
          userId: 'anonymous',
          sessionId: sessionId,
          enableCoT: true
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`Backend error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      logger.info('Received response from website backend');
      
      // Transform the backend response to match our expected format
      return {
        success: data.success || true,
        query,
        response: data.data?.content || data.response || 'No response received',
        pipeline_used: data.data?.pipeline || 'website_backend',
        execution_time: data.data?.responseTime || 0,
        intent: 'academic_query',
        entities: {},
        confidence: data.data?.confidence || 0.8,
        session_id: sessionId,
        timestamp: new Date().toISOString(),
        metadata: data.data || {}
      };
      
    } catch (error) {
      logger.error('Website backend query failed', error);
      throw error;
    }
  }

  /**
   * Connect to WebSocket for real-time communication
   */
  connectWebSocket(): Promise<void> {
    return new Promise((resolve, reject) => {
      const sessionId = this.getSessionId();
      
      try {
        this.ws = new WebSocket(`${this.wsUrl}/ws/${sessionId}`);
        
        this.ws.onopen = () => {
          logger.info('WebSocket connected');
          resolve();
        };
        
        this.ws.onmessage = (event) => {
          try {
            const wsEvent: WebSocketEvent = JSON.parse(event.data);
            this.notifyListeners(wsEvent);
          } catch (error) {
            logger.error('Failed to parse WebSocket message', error);
          }
        };
        
        this.ws.onerror = (error) => {
          logger.error('WebSocket error', error);
          reject(error);
        };
        
        this.ws.onclose = () => {
          logger.info('WebSocket disconnected');
          this.ws = null;
        };
        
      } catch (error) {
        logger.error('Failed to create WebSocket connection', error);
        reject(error);
      }
    });
  }

  /**
   * Send query directly to CLI server (localhost:8001)
   */
  async sendQueryToCLI(query: string): Promise<QueryResponse> {
    const sessionId = this.getSessionId();
    
    try {
      logger.info('Sending query to CLI server', { query: query.substring(0, 50) + '...' });
      
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 60000); // 60s timeout for CLI
      
      const response = await fetch('http://localhost:8001/query', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: query,
          session_id: sessionId
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`CLI Server error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      logger.info('Received response from CLI server');
      
      // Transform CLI response to match expected format
      return {
        success: true,
        query,
        response: data.response || 'No response received from CLI',
        pipeline_used: 'cli_server',
        execution_time: data.execution_time || 0,
        intent: 'cli_query',
        entities: {},
        confidence: data.confidence || 0.8,
        session_id: sessionId,
        timestamp: new Date().toISOString(),
        metadata: {
          thinking: data.thinking,
          sources: data.sources,
          cli_provider: 'gemini'
        }
      };

    } catch (error) {
      logger.error('CLI server query failed:', error);
      
      // Return error response in expected format
      return {
        success: false,
        query,
        response: `CLI Server Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        pipeline_used: 'cli_server_error',
        execution_time: 0,
        intent: 'error',
        entities: {},
        confidence: 0,
        session_id: sessionId,
        timestamp: new Date().toISOString(),
        error_message: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Send query via WebSocket
   */
  sendWebSocketQuery(
    query: string, 
    mode?: 'hybrid' | 'n8n_only' | 'langchain_only' | 'fallback'
  ): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      throw new Error('WebSocket not connected');
    }
    
    const message: WebSocketMessage = { query, mode };
    this.ws.send(JSON.stringify(message));
    logger.info('Sent query via WebSocket', { query: query.substring(0, 50) + '...' });
  }

  /**
   * Add listener for WebSocket events
   */
  addWebSocketListener(id: string, callback: (event: WebSocketEvent) => void): void {
    this.wsListeners.set(id, callback);
  }

  /**
   * Remove WebSocket listener
   */
  removeWebSocketListener(id: string): void {
    this.wsListeners.delete(id);
  }

  /**
   * Notify all listeners of WebSocket events
   */
  private notifyListeners(event: WebSocketEvent): void {
    this.wsListeners.forEach((callback) => {
      callback(event);
    });
  }

  /**
   * Generic GET request
   */
  async get(endpoint: string): Promise<any> {
    const response = await fetch(`${this.baseUrl}${endpoint}`);
    if (!response.ok) {
      throw new Error(`GET ${endpoint} failed: ${response.statusText}`);
    }
    return response.json();
  }

  /**
   * Generic POST request  
   */
  async post(endpoint: string, data: any): Promise<any> {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!response.ok) {
      throw new Error(`POST ${endpoint} failed: ${response.statusText}`);
    }
    return response.json();
  }

  /**
   * Generic DELETE request
   */
  async delete(endpoint: string): Promise<any> {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method: 'DELETE'
    });
    if (!response.ok) {
      throw new Error(`DELETE ${endpoint} failed: ${response.statusText}`);
    }
    return response.json();
  }

  /**
   * Send query to CLI Server (running with API key)
   */
  async sendQueryToCLI(query: string, userId: string = 'anonymous'): Promise<any> {
    try {
      logger.info('Sending query to CLI Server:', query);
      
      // Connect to CLI server (port 8001)
      const response = await fetch('http://localhost:8001/query', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query,
          user_id: userId
        })
      });

      if (!response.ok) {
        throw new Error(`CLI server error: ${response.statusText}`);
      }

      const result = await response.json();
      logger.info('CLI server response received:', result);
      
      return result;
      
    } catch (error) {
      logger.error('CLI server error:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const backendService = new BackendService();
export default backendService;
