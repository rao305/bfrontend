const express = require('express');
const router = express.Router();
const axios = require('axios');
const { logger } = require('../utils/logger');
const { redactHeaders } = require('../utils/redact');
const { authenticateToken } = require('../middleware/auth');
const { extractLLMConfig, requireLLMConfig, getLLMOptions } = require('../middleware/llmConfig');
const pureKnowledgeService = require('../services/pureKnowledgeService');
const knowledgeBaseAcademicAdvisor = require('../services/knowledgeBaseAcademicAdvisor');
const productionMonitor = require('../services/productionMonitor');

const API_GATEWAY_URL = process.env.API_GATEWAY_URL || 'http://127.0.0.1:8001';
const DISABLE_UNIFIED_AI_SERVICE = String(process.env.DISABLE_UNIFIED_AI_SERVICE || '0') === '1';
const FORCE_STRUCTURED_QA = String(process.env.FORCE_STRUCTURED_QA || '1') === '1';

function pickLLMHeaders(req) {
  // Pass-through BYO key/model; NEVER log these.
  const h = {};
  const p = req.get('X-LLM-Provider');
  const k = req.get('X-LLM-Api-Key');
  const m = req.get('X-LLM-Model');
  if (p) h['X-LLM-Provider'] = p;
  if (k) h['X-LLM-Api-Key'] = k;
  if (m) h['X-LLM-Model'] = m;
  return h;
}

// Pure AI chat endpoint with streaming CoT support
router.post('/chat', extractLLMConfig, async (req, res) => {
  const startTime = Date.now();
  let querySuccess = false;
  let queryType = 'ai_generated';
  
  try {
    const question = 
      (typeof req.body?.question === 'string' && req.body.question.trim()) ||
      (Array.isArray(req.body?.messages) && req.body.messages.at(-1)?.content?.trim()) ||
      (typeof req.body?.message === 'string' && req.body.message.trim()) || '';
    
    const { userId, sessionId, profile_json, chatHistory, enableCoT = true } = req.body;
    
    // Let AI classify query type dynamically
    queryType = 'pure_ai_generation';

    // Validate required fields
    if (!question) {
      return res.status(400).json({
        success: false,
        error: 'Missing question'
      });
    }

    // Use pure knowledge service (RAG + AI without hardcoding)
    logger.info('Using Pure Knowledge Service', {
      questionLength: question.length,
      userId: userId || 'anonymous',
      hasProfile: !!profile_json,
      enableCoT
    });

    const llmConfig = getLLMOptions(req);
    
    let knowledgeResponse;
    try {
      logger.info('Processing with pure knowledge service');
      knowledgeResponse = await pureKnowledgeService.processAcademicQuery(question, {
        studentProfile: profile_json,
        chatHistory: chatHistory || [],
        apiKey: llmConfig.apiKey,
        provider: llmConfig.provider,
        enableCoT,
        userId: userId || 'anonymous'
      });
      logger.info('Pure knowledge response generated successfully');
    } catch (knowledgeError) {
      logger.error('Pure knowledge generation failed', {
        error: knowledgeError.message,
        stack: knowledgeError.stack
      });
      throw knowledgeError;
    }

    querySuccess = true;
    const responseTime = Date.now() - startTime;
    
    // Track successful query
    productionMonitor.trackQuery({
      query: question,
      success: true,
      responseTime,
      queryType,
      service: 'pure_knowledge_service'
    });

    return res.json({
      success: true,
      data: {
        content: knowledgeResponse.content,
        thinking_process: knowledgeResponse.thinking_process,
        full_generation: knowledgeResponse.full_generation,
        type: knowledgeResponse.type,
        mode: knowledgeResponse.mode,
        sources: knowledgeResponse.sources,
        confidence: knowledgeResponse.confidence,
        ai_generated: knowledgeResponse.ai_generated,
        context_used: knowledgeResponse.context_used,
        retrieval_method: knowledgeResponse.retrieval_method,
        withinScope: knowledgeResponse.withinScope,
        timestamp: knowledgeResponse.timestamp,
        routing: {
          service: 'pure_knowledge_service',
          mode: 'context_aware_generation'
        }
      }
    });
    
  } catch (error) {
    logger.error('Pure knowledge service failed, trying fallback', { error: error.message });
    
    // Fallback to pure AI generation without knowledge base
    try {
      const llmConfig = getLLMOptions(req);
      const fallbackResponse = await axios.post(`${API_GATEWAY_URL}/qa`, {
        question,
        profile_json,
        chat_history: chatHistory,
        enable_cot: enableCoT,
        api_key: llmConfig.apiKey,
        provider: llmConfig.provider
      }, {
        headers: {
          'Content-Type': 'application/json',
          ...pickLLMHeaders(req)
        },
        timeout: 30000
      });
      
      return res.json({
        success: true,
        data: {
          ...fallbackResponse.data,
          timestamp: new Date().toISOString(),
          routing: {
            service: 'pure_ai_gateway_fallback',
            mode: 'fallback_generation'
          }
        }
      });
    } catch (fallbackError) {
      // Log fallback error and try context fallback
      logger.error('Fallback also failed, trying context fallback', { fallbackError: fallbackError.message });
      
      // Try to get context for fallback response
      try {
        const contextResult = await pureKnowledgeService.getContext(question, { studentProfile: profile_json });
        
        if (contextResult.context && contextResult.confidence > 0.5) {
          const courseMatches = contextResult.context.match(/CS\d{5}/g) || [];
          const uniqueCourses = [...new Set(courseMatches)];
          
          if (uniqueCourses.length > 0) {
            return res.json({
              success: true,
              data: {
                content: `Based on the CS curriculum, here are the foundation courses: ${uniqueCourses.slice(0, 6).join(', ')}. These are the core CS courses that build the foundation for advanced study. Would you like specific information about any of these courses?`,
                thinking_process: "LLM failed but good context available - providing course information from knowledge base",
                full_generation: `Based on the CS curriculum, here are the foundation courses: ${uniqueCourses.slice(0, 6).join(', ')}. These are the core CS courses that build the foundation for advanced study. Would you like specific information about any of these courses?`,
                type: 'context_fallback',
                mode: 'context_fallback',
                sources: contextResult.sources || [],
                confidence: contextResult.confidence,
                ai_generated: true,
                context_used: true,
                retrieval_method: contextResult.retrieval_method || 'context_fallback',
                withinScope: true,
                routing: {
                  service: 'context_fallback',
                  mode: 'context_fallback'
                }
              }
            });
          }
        }
      } catch (contextError) {
        logger.error('Context fallback also failed', { error: contextError.message });
      }
      
      // Track failed query
      const responseTime = Date.now() - startTime;
      productionMonitor.trackQuery({
        query: req.body?.question || req.body?.message || 'unknown',
        success: false,
        responseTime,
        queryType,
        error: error
      });
      
      res.status(500).json({
        success: false,
        error: 'Failed to process chat message: ' + (error.message || 'Unknown error')
      });
    }
  }
});

// Streaming AI endpoint with visible Chain of Thought
router.post('/chat/stream', extractLLMConfig, async (req, res) => {
  try {
    const question = 
      (typeof req.body?.question === 'string' && req.body.question.trim()) ||
      (typeof req.body?.message === 'string' && req.body.message.trim()) || '';
    
    const { userId, chatHistory, profile_json } = req.body;

    if (!question) {
      return res.status(400).json({
        success: false,
        error: 'Missing question'
      });
    }

    const llmConfig = getLLMOptions(req);
    
    // Set up Server-Sent Events
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Cache-Control'
    });

    // Build context from profile if available
    let context = '';
    if (profile_json) {
      try {
        const profileContextPrompt = `Extract relevant academic context from this student profile for the query '${question}': ${JSON.stringify(profile_json)}`;
        context = await pureAIService.generateResponse(profileContextPrompt, llmConfig.apiKey, {
          provider: llmConfig.provider,
          temperature: 0.5
        });
      } catch (e) {
        logger.warn('Failed to extract profile context for streaming', { error: e.message });
      }
    }

    try {
      // Use the streaming generator from pureAIService
      const streamGenerator = pureAIService.streamResponse(question, {
        chatHistory: chatHistory || [],
        context,
        apiKey: llmConfig.apiKey,
        provider: llmConfig.provider,
        enableCoT: true,
        userId: userId || 'anonymous'
      });

      for await (const chunk of streamGenerator) {
        if (chunk) {
          res.write(`data: ${JSON.stringify({ content: chunk })}\n\n`);
        }
      }

      res.write('data: [DONE]\n\n');
      res.end();

    } catch (error) {
      logger.error('Streaming AI generation failed', { error: error.message });
      res.write(`data: ${JSON.stringify({ error: 'Generation failed' })}\n\n`);
      res.end();
    }

  } catch (error) {
    logger.error('Stream endpoint error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to start stream: ' + (error.message || 'Unknown error')
    });
  }
});

// SmartCourse contextual advising endpoint with explicit context mode control
router.post('/smartcourse', requireLLMConfig, async (req, res) => {
  try {
    const { question, userId, sessionId, profile_json, contextMode } = req.body;

    // Validate required fields
    if (!question) {
      return res.status(400).json({
        success: false,
        error: 'Question is required'
      });
    }

    // Validate context mode
    const validModes = ['full_context', 'no_transcript', 'no_plan', 'question_only', 'legacy'];
    const smartCourseMode = contextMode && validModes.includes(contextMode) ? contextMode : 'full_context';

    logger.info('SmartCourse contextual advising request', {
      questionLength: question.length,
      userId: userId || 'anonymous',
      hasProfile: !!profile_json,
      contextMode: smartCourseMode
    });

    const llmConfig = getLLMOptions(req);
    const advisorResponse = await knowledgeBaseAcademicAdvisor.advise(
      question,
      profile_json,
      llmConfig,
      smartCourseMode
    );

    return res.json({
      success: true,
      data: {
        content: advisorResponse.content,
        type: advisorResponse.type,
        mode: advisorResponse.mode || 'smartcourse_contextual',
        contextMode: advisorResponse.contextMode || smartCourseMode,
        metrics: advisorResponse.metrics,
        withinScope: advisorResponse.withinScope !== false,
        advisorNote: advisorResponse.advisorNote,
        timestamp: new Date().toISOString(),
        routing: {
          service: 'smartcourse_advisor',
          contextMode: smartCourseMode,
          methodology: 'SmartCourse Contextual Prompting'
        }
      }
    });

  } catch (error) {
    logger.error('SmartCourse endpoint error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process SmartCourse request: ' + (error.message || 'Unknown error'),
      contextMode: req.body?.contextMode
    });
  }
});

// Legacy chat endpoint (backwards compatibility)
router.post('/chat-legacy', async (req, res) => {
  try {
    const { message, apiKey, userId, sessionId } = req.body;

    // Validate required fields
    if (!message || !apiKey) {
      return res.status(400).json({
        success: false,
        error: 'Message and API key are required'
      });
    }

    // Legacy AI chat - auto-detect provider from API key
    const response = await unifiedAIService.sendMessage({
      message: message,
      apiKey: apiKey,
      userId: userId || 'anonymous',
      sessionId: sessionId || 'default'
    });

    logger.info(`Legacy chat message processed for user: ${userId}`);

    res.json({
      success: true,
      data: {
        response: response,
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    logger.error('Legacy chat endpoint error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process chat message: ' + (error.message || 'Unknown error')
    });
  }
});

// Optional planner proxy endpoint
router.post('/plan', async (req, res) => {
  try {
    const response = await axios.post(`${API_GATEWAY_URL}/plan/compute`, req.body, {
      headers: { 'Content-Type': 'application/json' },
      timeout: 30000
    });
    
    logger.info('Planner request processed', {
      userId: req.body?.profile_json?.student_id || 'anonymous',
      hasPlan: !!response.data
    });
    
    return res.json({
      success: true,
      data: {
        ...response.data,
        service: 'planner',
        timestamp: new Date().toISOString()
      }
    });
  } catch (e) {
    logger.error('Planner proxy error', { error: e.message });
    return res.status(502).json({ 
      success: false,
      error: 'Planner service temporarily unavailable', 
      detail: e.message 
    });
  }
});

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'AI Assistant service is running',
    config: {
      apiGatewayUrl: API_GATEWAY_URL,
      unifiedAIDisabled: DISABLE_UNIFIED_AI_SERVICE,
      mode: DISABLE_UNIFIED_AI_SERVICE ? 'structured_proxy' : 'legacy_chat'
    },
    timestamp: new Date().toISOString()
  });
});

module.exports = router;