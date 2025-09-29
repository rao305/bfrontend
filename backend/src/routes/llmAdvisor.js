/**
 * LLM-Centric Advisor API Routes
 * Enhanced academic advising with personalization and conversation memory
 */

const express = require('express');
const router = express.Router();
const { logger } = require('../utils/logger');
const { authenticateToken } = require('../middleware/auth');
const { extractLLMConfig, getLLMOptions } = require('../middleware/llmConfig');
const llmCentricAdvisor = require('../services/llmCentricAdvisor');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;

// Configure multer for file uploads
const upload = multer({
  dest: 'uploads/',
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'), false);
    }
  }
});

/**
 * POST /api/llm-advisor/chat
 * Main chat endpoint with LLM-Centric intelligence
 */
router.post('/chat', extractLLMConfig, async (req, res) => {
  const startTime = Date.now();
  
  try {
    const {
      message,
      userId = 'anonymous',
      sessionId = 'default',
      transcriptData = null,
      chatHistory = [],
      includeReasoning = false
    } = req.body;

    // Validate required fields
    if (!message) {
      return res.status(400).json({
        success: false,
        error: 'Message is required'
      });
    }

    logger.info('LLM-Centric advisor chat request', {
      userId,
      sessionId,
      messageLength: message.length,
      hasTranscript: !!transcriptData,
      chatHistoryLength: chatHistory.length
    });

    // Get LLM configuration
    const llmConfig = getLLMOptions(req);
    
    // Process with LLM-Centric advisor
    const result = await llmCentricAdvisor.processQuery(message, {
      userId,
      sessionId,
      transcriptData,
      chatHistory,
      provider: llmConfig.provider,
      apiKey: llmConfig.apiKey,
      includeReasoning
    });

    const responseTime = Date.now() - startTime;
    
    // Log successful processing
    logger.info('LLM-Centric advisor response generated', {
      userId,
      sessionId,
      responseTime,
      success: result.success,
      hasFollowUps: result.data?.followUpQuestions?.length > 0,
      hasActionItems: result.data?.actionItems?.length > 0
    });

    return res.json(result);

  } catch (error) {
    logger.error('LLM-Centric advisor chat error:', error);
    
    return res.status(500).json({
      success: false,
      error: 'Failed to process chat message',
      fallback: true
    });
  }
});

/**
 * POST /api/llm-advisor/transcript/upload
 * Upload and parse student transcript
 */
router.post('/transcript/upload', authenticateToken, upload.single('transcript'), async (req, res) => {
  const startTime = Date.now();
  
  try {
    const { sessionId = 'default' } = req.body;
    const userId = req.user.id;
    
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'Transcript file is required'
      });
    }

    logger.info('Transcript upload request', {
      userId,
      sessionId,
      filename: req.file.originalname,
      size: req.file.size
    });

    // Parse transcript (integrate with your existing transcript parser)
    const transcriptData = await llmCentricAdvisor.parseTranscript(req.file.path);
    
    // Clean up uploaded file
    await fs.unlink(req.file.path);
    
    const responseTime = Date.now() - startTime;
    
    logger.info('Transcript processed successfully', {
      userId,
      sessionId,
      responseTime,
      coursesFound: transcriptData.completedCourses?.length || 0
    });

    return res.json({
      success: true,
      data: {
        transcriptData,
        message: 'Transcript processed successfully',
        analysis: transcriptData.analysis,
        recommendations: transcriptData.analysis?.recommendations || []
      }
    });

  } catch (error) {
    logger.error('Transcript upload error:', error);
    
    // Clean up file on error
    if (req.file) {
      try {
        await fs.unlink(req.file.path);
      } catch (cleanupError) {
        logger.error('Failed to clean up uploaded file:', cleanupError);
      }
    }
    
    return res.status(500).json({
      success: false,
      error: 'Failed to process transcript'
    });
  }
});

/**
 * GET /api/llm-advisor/session/:sessionId/context
 * Get session context and student profile
 */
router.get('/session/:sessionId/context', authenticateToken, async (req, res) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user.id;
    
    logger.info('Session context request', { userId, sessionId });
    
    // Get session from advisor
    const session = await llmCentricAdvisor.getOrCreateSession(sessionId, userId);
    
    return res.json({
      success: true,
      data: {
        sessionId,
        userId,
        studentProfile: session.studentProfile,
        conversationLength: session.conversationHistory.length,
        lastActive: session.lastActive,
        hasTranscript: session.studentProfile.transcriptParsed,
        completedCourses: session.studentProfile.completedCourses?.length || 0,
        track: session.studentProfile.track || 'undecided'
      }
    });

  } catch (error) {
    logger.error('Session context error:', error);
    
    return res.status(500).json({
      success: false,
      error: 'Failed to get session context'
    });
  }
});

/**
 * GET /api/llm-advisor/session/:sessionId/history
 * Get conversation history for a session
 */
router.get('/session/:sessionId/history', authenticateToken, async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { limit = 10 } = req.query;
    const userId = req.user.id;
    
    logger.info('Conversation history request', { userId, sessionId, limit });
    
    const session = await llmCentricAdvisor.getOrCreateSession(sessionId, userId);
    const history = session.conversationHistory.slice(-parseInt(limit));
    
    return res.json({
      success: true,
      data: {
        sessionId,
        history,
        totalMessages: session.conversationHistory.length
      }
    });

  } catch (error) {
    logger.error('Conversation history error:', error);
    
    return res.status(500).json({
      success: false,
      error: 'Failed to get conversation history'
    });
  }
});

/**
 * DELETE /api/llm-advisor/session/:sessionId
 * Clear session data
 */
router.delete('/session/:sessionId', authenticateToken, async (req, res) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user.id;
    
    logger.info('Session clear request', { userId, sessionId });
    
    // Clear session from advisor
    llmCentricAdvisor.sessions.delete(sessionId);
    
    return res.json({
      success: true,
      message: 'Session cleared successfully'
    });

  } catch (error) {
    logger.error('Session clear error:', error);
    
    return res.status(500).json({
      success: false,
      error: 'Failed to clear session'
    });
  }
});

/**
 * POST /api/llm-advisor/feedback
 * Submit user feedback
 */
router.post('/feedback', authenticateToken, async (req, res) => {
  try {
    const { sessionId, messageId, helpful, feedback, rating } = req.body;
    const userId = req.user.id;
    
    logger.info('Feedback submission', { userId, sessionId, helpful, rating });
    
    // Store feedback (integrate with your feedback system)
    const feedbackData = {
      userId,
      sessionId,
      messageId,
      helpful,
      feedback,
      rating,
      timestamp: new Date().toISOString()
    };
    
    // TODO: Store in database
    console.log('Feedback received:', feedbackData);
    
    return res.json({
      success: true,
      message: 'Thank you for your feedback!'
    });

  } catch (error) {
    logger.error('Feedback submission error:', error);
    
    return res.status(500).json({
      success: false,
      error: 'Failed to submit feedback'
    });
  }
});

/**
 * GET /api/llm-advisor/health
 * Health check endpoint
 */
router.get('/health', async (req, res) => {
  try {
    const health = {
      status: 'healthy',
      service: 'LLM-Centric Advisor',
      version: '2.0.0',
      timestamp: new Date().toISOString(),
      components: {
        advisor: true,
        knowledgeBase: !!llmCentricAdvisor.knowledgeBase,
        sessions: llmCentricAdvisor.sessions.size
      }
    };
    
    return res.json(health);

  } catch (error) {
    logger.error('Health check error:', error);
    
    return res.status(500).json({
      status: 'unhealthy',
      error: error.message
    });
  }
});

module.exports = router;

