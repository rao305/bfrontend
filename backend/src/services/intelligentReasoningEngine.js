const { logger } = require('../utils/logger');
const unifiedAIService = require('./unifiedAIService');
const queryClassifier = require('./queryClassifier');

/**
 * Intelligent Reasoning Engine
 * Implements the Agent Heartbeat Loop: Input → Model → Tool → Result → Model → Output
 * 
 * This service adds intelligent thinking and reasoning to AI responses instead of
 * just doing simple knowledge base lookups. It implements multi-step reasoning,
 * contextual analysis, and smart tool usage.
 */
class IntelligentReasoningEngine {
  constructor() {
    this.reasoningHistory = [];
    this.contextMemory = new Map(); // Store conversation context
    this.toolRegistry = new Map(); // Available tools for the agent
    
    // Initialize available tools
    this.initializeTools();
    
    // Reasoning configuration
    this.config = {
      maxReasoningSteps: 5,
      maxContextLength: 10, // Keep last 10 interactions
      thinkingTimeoutMs: 15000,
      enableDeepThinking: true,
      enableToolChaining: true
    };
  }

  /**
   * Initialize available tools for the reasoning engine
   */
  initializeTools() {
    // Knowledge Base Tool
    this.toolRegistry.set('knowledge_lookup', {
      name: 'Knowledge Base Lookup',
      description: 'Search the CS program knowledge base for specific information',
      execute: async (query, context) => {
        // Call RAG service for vector-based retrieval
        const axios = require('axios');
        const RAG_SERVICE_URL = process.env.RAG_SERVICE_URL || 'http://127.0.0.1:8000';
        
        try {
          const response = await axios.post(`${RAG_SERVICE_URL}/ask`, {
            query: query,
            reasoning_level: "surface",
            include_recommendations: false,
            format: "concise"
          }, {
            timeout: 10000,
            headers: { 'Content-Type': 'application/json' }
          });
          
          if (response.data && response.data.answer) {
            return {
              success: true,
              results: [{
                text: response.data.answer,
                confidence: response.data.confidence || 0.8,
                reasoning_level: response.data.reasoning_level || 'surface'
              }],
              source: 'rag_service'
            };
          } else {
            // Fallback to simple knowledge service if RAG returns no results
            const knowledgeService = require('./simpleKnowledgeService');
            return await knowledgeService.processQuery(query, context);
          }
        } catch (error) {
          logger.error(`RAG service error: ${error.message}`);
          // Fallback to simple knowledge service on error
          const knowledgeService = require('./simpleKnowledgeService');
          return await knowledgeService.processQuery(query, context);
        }
      }
    });

    // Course Analysis Tool
    this.toolRegistry.set('course_analysis', {
      name: 'Course Analysis',
      description: 'Analyze course requirements, prerequisites, and recommendations',
      execute: async (courses, studentProfile) => {
        // Analyze courses based on student context
        return this.analyzeCourses(courses, studentProfile);
      }
    });

    // Academic Planning Tool
    this.toolRegistry.set('academic_planning', {
      name: 'Academic Planning',
      description: 'Generate personalized academic plans and recommendations',
      execute: async (goals, currentProgress, constraints) => {
        return this.generateAcademicPlan(goals, currentProgress, constraints);
      }
    });

    // Reasoning Synthesis Tool
    this.toolRegistry.set('synthesis', {
      name: 'Information Synthesis',
      description: 'Combine multiple pieces of information into coherent advice',
      execute: async (information, query, context) => {
        return this.synthesizeInformation(information, query, context);
      }
    });
  }

  /**
   * Main reasoning entry point - implements the agent heartbeat loop
   * Input → Model → Tool → Result → Model → Output
   */
  async reason(userQuery, options = {}) {
    const {
      userId = 'anonymous',
      sessionId = null,
      apiKey = null,
      provider = null,
      studentProfile = null,
      enableDeepThinking = this.config.enableDeepThinking,
      queryClassification = null
    } = options;

    // Start reasoning session
    const reasoningSession = {
      id: this.generateSessionId(),
      query: userQuery,
      userId,
      sessionId,
      timestamp: new Date(),
      steps: [],
      context: this.getContextMemory(userId, sessionId),
      finalResponse: null,
      queryClassification: queryClassification || queryClassifier.classify(userQuery)
    };

    try {
      logger.info('Starting intelligent reasoning session', {
        sessionId: reasoningSession.id,
        query: userQuery.substring(0, 100),
        userId,
        enableDeepThinking
      });

      // STEP 1: Initial Analysis (Model)
      const initialAnalysis = await this.performInitialAnalysis(userQuery, reasoningSession);
      reasoningSession.steps.push(initialAnalysis);

      // STEP 2: Tool Selection and Execution (Tool)
      const toolResults = await this.executeReasoningTools(initialAnalysis, reasoningSession);
      reasoningSession.steps.push(...toolResults);

      // STEP 3: Deep Thinking (Model) - if enabled
      let deepThinking = null;
      if (enableDeepThinking && this.requiresDeepThinking(initialAnalysis)) {
        deepThinking = await this.performDeepThinking(userQuery, toolResults, reasoningSession);
        reasoningSession.steps.push(deepThinking);
      }

      // STEP 4: Synthesis and Final Response (Model → Output)
      const finalResponse = await this.synthesizeFinalResponse(
        userQuery, 
        toolResults, 
        deepThinking, 
        reasoningSession,
        { apiKey, provider }
      );
      
      reasoningSession.finalResponse = finalResponse;
      reasoningSession.steps.push({
        type: 'final_synthesis',
        timestamp: new Date(),
        content: 'Generated final intelligent response',
        result: finalResponse
      });

      // Store session in memory and history
      this.storeReasoningSession(reasoningSession);
      this.updateContextMemory(userId, sessionId, userQuery, finalResponse);

      logger.info('Reasoning session completed', {
        sessionId: reasoningSession.id,
        stepsCompleted: reasoningSession.steps.length,
        responseLength: finalResponse.response.length,
        confidence: finalResponse.confidence
      });

      return {
        success: true,
        response: finalResponse.response,
        confidence: finalResponse.confidence,
        reasoning: {
          sessionId: reasoningSession.id,
          steps: reasoningSession.steps.map(step => ({
            type: step.type,
            timestamp: step.timestamp,
            summary: step.summary || step.content?.substring(0, 100)
          })),
          toolsUsed: toolResults.map(tr => tr.toolName),
          deepThinkingUsed: !!deepThinking,
          processingTimeMs: Date.now() - reasoningSession.timestamp.getTime()
        },
        metadata: {
          reasoningType: 'intelligent_agent_loop',
          personalizationLevel: studentProfile ? 'high' : 'medium',
          contextUsed: reasoningSession.context?.length || 0,
          complexityLevel: initialAnalysis.complexity?.level || 'medium'
        }
      };

    } catch (error) {
      logger.error('Reasoning session failed', {
        sessionId: reasoningSession.id,
        error: error.message,
        stepsCompleted: reasoningSession.steps.length
      });

      return {
        success: false,
        response: this.generateErrorResponse(userQuery, error),
        confidence: 0.3,
        reasoning: {
          sessionId: reasoningSession.id,
          error: error.message,
          stepsCompleted: reasoningSession.steps.length
        }
      };
    }
  }

  /**
   * STEP 1: Initial Analysis - Understand the query and plan approach
   */
  async performInitialAnalysis(userQuery, session) {
    const step = {
      type: 'initial_analysis',
      timestamp: new Date(),
      content: 'Analyzing query intent, complexity, and required tools'
    };

    try {
      // Analyze query characteristics
      const analysis = {
        queryType: this.classifyQueryType(userQuery),
        complexity: this.assessComplexity(userQuery),
        entities: this.extractEntities(userQuery),
        intent: this.determineIntent(userQuery),
        requiredTools: this.planToolUsage(userQuery),
        contextRelevance: this.assessContextRelevance(userQuery, session.context)
      };

      step.result = analysis;
      step.summary = `Query classified as ${analysis.queryType} with ${analysis.complexity.level} complexity`;
      
      logger.info('Initial analysis completed', {
        sessionId: session.id,
        queryType: analysis.queryType,
        complexity: analysis.complexity.level,
        toolsPlanned: analysis.requiredTools.length
      });

      return step;
    } catch (error) {
      step.error = error.message;
      step.summary = 'Initial analysis failed';
      return step;
    }
  }

  /**
   * STEP 2: Tool Execution - Use appropriate tools to gather information
   */
  async executeReasoningTools(initialAnalysis, session) {
    const toolSteps = [];
    const plannedTools = initialAnalysis.result?.requiredTools || [];

    for (const toolPlan of plannedTools) {
      const step = {
        type: 'tool_execution',
        toolName: toolPlan.name,
        timestamp: new Date(),
        content: `Executing ${toolPlan.name}: ${toolPlan.purpose}`
      };

      try {
        const tool = this.toolRegistry.get(toolPlan.id);
        if (!tool) {
          throw new Error(`Tool ${toolPlan.id} not found`);
        }

        const toolResult = await tool.execute(
          toolPlan.parameters.query || session.query,
          {
            ...toolPlan.parameters,
            session: session,
            context: session.context
          }
        );

        step.result = toolResult;
        step.summary = `${toolPlan.name} executed successfully`;

        logger.info('Tool executed', {
          sessionId: session.id,
          toolName: toolPlan.name,
          success: !!toolResult.success
        });

      } catch (error) {
        step.error = error.message;
        step.summary = `${toolPlan.name} execution failed: ${error.message}`;
        
        logger.warn('Tool execution failed', {
          sessionId: session.id,
          toolName: toolPlan.name,
          error: error.message
        });
      }

      toolSteps.push(step);
    }

    return toolSteps;
  }

  /**
   * STEP 3: Deep Thinking - Advanced reasoning for complex queries
   */
  async performDeepThinking(userQuery, toolResults, session) {
    const step = {
      type: 'deep_thinking',
      timestamp: new Date(),
      content: 'Performing deep analysis and multi-step reasoning'
    };

    try {
      // Combine all tool results
      const collectedData = toolResults
        .filter(tr => tr.result && tr.result.success)
        .map(tr => tr.result.data || tr.result)
        .flat();

      // Check if we have API key for external LLM
      let thinkingResponse;
      if (session.apiKey && session.apiKey !== 'undefined' && session.apiKey !== null) {
        // Create thinking prompt
        const thinkingPrompt = this.createDeepThinkingPrompt(userQuery, collectedData, session);
        
        // Use AI to perform deep thinking
        thinkingResponse = await unifiedAIService.generateResponse(
          thinkingPrompt,
          session.apiKey,
          {
            provider: session.provider,
            model: 'gpt-4o-mini', // Use a capable model for thinking
            systemPrompt: this.getDeepThinkingSystemPrompt(),
            maxTokens: 1000,
            temperature: 0.3
          }
        );
      } else {
        // Use internal reasoning when no API key is available
        thinkingResponse = this.generateInternalDeepThinking(userQuery, collectedData, session);
      }

      step.result = {
        analysis: thinkingResponse,
        dataPoints: collectedData.length,
        reasoning: session.apiKey ? 'AI-powered multi-step analysis completed' : 'Internal logic-based analysis completed'
      };
      step.summary = 'Deep thinking analysis completed';

      logger.info('Deep thinking completed', {
        sessionId: session.id,
        dataPoints: collectedData.length,
        responseLength: thinkingResponse.length,
        method: session.apiKey ? 'external_llm' : 'internal_logic'
      });

      return step;
    } catch (error) {
      // Fallback to internal reasoning if external LLM fails
      const collectedData = toolResults
        .filter(tr => tr.result && tr.result.success)
        .map(tr => tr.result.data || tr.result)
        .flat();

      const fallbackResponse = this.generateInternalDeepThinking(userQuery, collectedData, session);
      
      step.result = {
        analysis: fallbackResponse,
        dataPoints: collectedData.length,
        reasoning: 'Fallback internal analysis completed'
      };
      step.summary = 'Deep thinking completed with internal fallback';
      step.warning = `External LLM failed: ${error.message}`;
      
      logger.warn('Deep thinking fallback used', {
        sessionId: session.id,
        error: error.message,
        fallbackUsed: true
      });

      return step;
    }
  }

  /**
   * STEP 4: Final Synthesis - Generate intelligent response
   */
  async synthesizeFinalResponse(userQuery, toolResults, deepThinking, session, aiOptions = {}) {
    try {
      // Gather all available information
      const toolData = toolResults
        .filter(tr => tr.result && tr.result.success)
        .map(tr => tr.result.data || tr.result);

      const deepThinkingInsights = deepThinking?.result?.analysis || null;

      // Check if we have API key for external LLM
      let aiResponse;
      const availableApiKey = aiOptions.apiKey || session.apiKey;
      
      if (availableApiKey && availableApiKey !== 'undefined' && availableApiKey !== null) {
        // Create synthesis prompt
        const synthesisPrompt = this.createSynthesisPrompt(
          userQuery,
          toolData,
          deepThinkingInsights,
          session
        );

        // Generate final AI response
        aiResponse = await unifiedAIService.generateResponse(
          synthesisPrompt,
          availableApiKey,
          {
            provider: aiOptions.provider || session.provider,
            systemPrompt: this.getSynthesisSystemPrompt(session.queryClassification),
            maxTokens: 800,
            temperature: 0.4
          }
        );
      } else {
        // Use internal synthesis when no API key is available
        aiResponse = this.generateInternalSynthesis(userQuery, toolData, deepThinkingInsights, session);
      }

      // Calculate confidence based on data quality and completeness
      const confidence = this.calculateResponseConfidence(toolResults, deepThinking, session);

      return {
        response: aiResponse,
        confidence: confidence,
        dataSourcesUsed: toolResults.filter(tr => tr.result?.success).length,
        deepThinkingUsed: !!deepThinking,
        synthesisType: availableApiKey ? 'ai_powered_synthesis' : 'internal_logic_synthesis'
      };

    } catch (error) {
      logger.error('Final synthesis failed, using fallback', {
        sessionId: session.id,
        error: error.message
      });

      // Fallback to internal synthesis
      const toolData = toolResults
        .filter(tr => tr.result && tr.result.success)
        .map(tr => tr.result.data || tr.result);
      
      const deepThinkingInsights = deepThinking?.result?.analysis || null;
      const fallbackResponse = this.generateInternalSynthesis(userQuery, toolData, deepThinkingInsights, session);

      return {
        response: fallbackResponse,
        confidence: 0.6, // Reasonable confidence for internal synthesis
        dataSourcesUsed: toolResults.filter(tr => tr.result?.success).length,
        deepThinkingUsed: !!deepThinking,
        synthesisType: 'fallback_internal_synthesis',
        warning: `External LLM failed: ${error.message}`
      };
    }
  }

  /**
   * Classify the type of query
   */
  classifyQueryType(query) {
    const queryLower = query.toLowerCase();
    
    if (queryLower.includes('course') || queryLower.includes('class')) {
      return 'course_inquiry';
    } else if (queryLower.includes('prerequisite') || queryLower.includes('prereq')) {
      return 'prerequisite_question';
    } else if (queryLower.includes('track') || queryLower.includes('specialization')) {
      return 'track_question';
    } else if (queryLower.includes('when') || queryLower.includes('semester')) {
      return 'scheduling_question';
    } else if (queryLower.includes('what should') || queryLower.includes('recommend')) {
      return 'recommendation_request';
    } else if (queryLower.includes('hi') || queryLower.includes('hello')) {
      return 'greeting';
    } else {
      return 'general_question';
    }
  }

  /**
   * Assess query complexity
   */
  assessComplexity(query) {
    const factors = {
      length: query.length,
      questionWords: (query.match(/\b(what|when|where|why|how|which|who)\b/gi) || []).length,
      courseReferences: (query.match(/\bCS\s?\d{3,5}\b/gi) || []).length,
      complexTerms: (query.match(/\b(prerequisite|graduation|track|requirement|recommend)\b/gi) || []).length
    };

    let score = 0;
    score += Math.min(factors.length / 20, 3); // Length factor
    score += factors.questionWords * 1.5; // Question complexity
    score += factors.courseReferences * 2; // Course specificity
    score += factors.complexTerms * 2; // Academic complexity

    let level, reasoning;
    if (score <= 3) {
      level = 'simple';
      reasoning = 'Direct query with clear intent';
    } else if (score <= 7) {
      level = 'medium';
      reasoning = 'Multi-faceted query requiring analysis';
    } else {
      level = 'complex';
      reasoning = 'Complex query requiring deep reasoning';
    }

    return { level, score, reasoning, factors };
  }

  /**
   * Extract entities from query
   */
  extractEntities(query) {
    const entities = {
      courses: (query.match(/\bCS\s?\d{3,5}\b/gi) || []),
      tracks: [],
      semesters: (query.match(/\b(fall|spring|summer)\b/gi) || []),
      years: (query.match(/\b(freshman|sophomore|junior|senior|first|second|third|fourth)\b/gi) || [])
    };

    // Track detection
    if (query.toLowerCase().includes('machine intelligence') || query.toLowerCase().includes('mi')) {
      entities.tracks.push('Machine Intelligence');
    }
    if (query.toLowerCase().includes('software engineering') || query.toLowerCase().includes('se')) {
      entities.tracks.push('Software Engineering');
    }

    return entities;
  }

  /**
   * Determine user intent
   */
  determineIntent(query) {
    const queryLower = query.toLowerCase();
    
    const intents = {
      information_seeking: ['what is', 'tell me about', 'explain', 'describe'],
      planning: ['when should', 'what should', 'how to plan', 'recommend'],
      comparison: ['compare', 'difference', 'versus', 'vs', 'better'],
      troubleshooting: ['problem', 'issue', 'help', 'stuck', 'confused'],
      greeting: ['hi', 'hello', 'hey']
    };

    for (const [intent, keywords] of Object.entries(intents)) {
      if (keywords.some(keyword => queryLower.includes(keyword))) {
        return intent;
      }
    }

    return 'general_inquiry';
  }

  /**
   * Plan which tools to use
   */
  planToolUsage(query) {
    const tools = [];
    const queryLower = query.toLowerCase();

    // Always use knowledge lookup for factual queries
    if (!queryLower.includes('hi') && !queryLower.includes('hello')) {
      tools.push({
        id: 'knowledge_lookup',
        name: 'Knowledge Base Search',
        purpose: 'Find relevant information in CS program database',
        parameters: { query: query }
      });
    }

    // Use course analysis for course-specific queries
    if (queryLower.includes('course') || queryLower.includes('class') || /\bCS\s?\d{3,5}\b/gi.test(query)) {
      tools.push({
        id: 'course_analysis',
        name: 'Course Analysis',
        purpose: 'Analyze course requirements and relationships',
        parameters: { query: query, courses: this.extractEntities(query).courses }
      });
    }

    // Use academic planning for recommendation requests
    if (queryLower.includes('should') || queryLower.includes('recommend') || queryLower.includes('plan')) {
      tools.push({
        id: 'academic_planning',
        name: 'Academic Planning',
        purpose: 'Generate personalized academic recommendations',
        parameters: { query: query, planningContext: true }
      });
    }

    return tools;
  }

  /**
   * Assess context relevance
   */
  assessContextRelevance(query, context) {
    if (!context || context.length === 0) {
      return { relevant: false, reason: 'No conversation context available' };
    }

    // Simple relevance check based on topic similarity
    const queryWords = query.toLowerCase().split(/\s+/);
    const contextWords = context.map(c => c.query?.toLowerCase() || '').join(' ').split(/\s+/);
    
    const overlap = queryWords.filter(word => contextWords.includes(word)).length;
    const relevanceScore = overlap / queryWords.length;

    return {
      relevant: relevanceScore > 0.3,
      score: relevanceScore,
      reason: relevanceScore > 0.3 ? 'Context shows topic continuity' : 'New topic or unrelated to previous conversation'
    };
  }

  /**
   * Check if query requires deep thinking
   */
  requiresDeepThinking(analysis) {
    const result = analysis.result;
    return (
      result.complexity.level === 'complex' ||
      result.requiredTools.length > 2 ||
      result.intent === 'comparison' ||
      result.intent === 'planning'
    );
  }

  /**
   * Create deep thinking prompt
   */
  createDeepThinkingPrompt(query, collectedData, session) {
    return `Brief analysis for CS question: "${query}"

Data: ${JSON.stringify(collectedData).substring(0, 500)}

Provide 2-3 sentences of practical academic guidance only. No formatting. Focus on what the student should do next.`;
  }

  /**
   * Create synthesis prompt
   */
  createSynthesisPrompt(query, toolData, deepThinking, session) {
    const classification = session.queryClassification;
    const queryType = classification?.type || 'knowledge_base';
    
    let prompt = `I'm BoilerAI, Computer Science Academic Advisor at Purdue University. `;
    
    if (queryType === 'identity') {
      prompt += `The user is asking about my identity or capabilities.

QUERY: "${query}"

RESPOND WITH: My role as BoilerAI CS advisor, what I can help with (CS courses, Machine Intelligence/Software Engineering tracks, academic planning), and invite follow-up questions about the CS program.`;
    } else {
      prompt += `Answer this CS question using the available information.

QUERY: "${query}"
QUERY TYPE: ${queryType}
CONFIDENCE: ${classification?.confidence || 0.5}

KNOWLEDGE BASE DATA: ${toolData.length > 0 ? toolData.map(data => typeof data === 'string' ? data : JSON.stringify(data)).join('; ') : 'No specific data retrieved'}

${deepThinking ? `ANALYSIS: ${deepThinking}` : 'No deep analysis performed'}

CONTEXT: ${session.context?.length > 0 ? 'Previous conversation available' : 'New conversation'}`;
    }

    prompt += `

REQUIREMENTS:
- Be conversational and helpful
- NO bold formatting or ** symbols
- Focus on CS program only (Machine Intelligence, Software Engineering tracks)
- If no specific data found, explain my capabilities and ask what CS topic they want to know about
- For identity questions, be welcoming and explain my role
- Keep responses practical and actionable
- Under 250 words`;

    return prompt;
  }

  /**
   * Calculate response confidence
   */
  calculateResponseConfidence(toolResults, deepThinking, session) {
    let confidence = 0.5; // Base confidence

    // Successful tool executions increase confidence
    const successfulTools = toolResults.filter(tr => tr.result?.success);
    confidence += (successfulTools.length / toolResults.length) * 0.3;

    // Deep thinking adds confidence
    if (deepThinking && !deepThinking.error) {
      confidence += 0.15;
    }

    // Context continuity adds confidence
    if (session.context && session.context.length > 0) {
      confidence += 0.05;
    }

    return Math.min(0.95, Math.max(0.1, confidence));
  }

  /**
   * Analyze courses (tool implementation)
   */
  async analyzeCourses(courses, studentProfile) {
    // This would implement course analysis logic
    return {
      success: true,
      data: {
        courses: courses,
        analysis: 'Course analysis completed',
        recommendations: ['Consider prerequisites', 'Check scheduling']
      }
    };
  }

  /**
   * Generate academic plan (tool implementation)
   */
  async generateAcademicPlan(goals, currentProgress, constraints) {
    // This would implement academic planning logic
    return {
      success: true,
      data: {
        plan: 'Personalized academic plan generated',
        nextSteps: ['Enroll in prerequisite courses', 'Meet with advisor'],
        considerations: ['Track requirements', 'Graduation timeline']
      }
    };
  }

  /**
   * Synthesize information (tool implementation)
   */
  async synthesizeInformation(information, query, context) {
    return {
      success: true,
      data: {
        synthesis: 'Information successfully synthesized',
        keyPoints: information.slice(0, 3),
        relevance: 'High relevance to query'
      }
    };
  }

  /**
   * System prompts
   */
  getDeepThinkingSystemPrompt() {
    return `You are BoilerAI, CS Academic Advisor at Purdue University. Analyze CS program questions intelligently. Provide brief, practical academic guidance. Keep analysis under 100 words and avoid ** formatting.

If the query is about your identity or capabilities, respond directly about being BoilerAI, a CS advisor who helps with courses, tracks, and academic planning.`;
  }

  getSynthesisSystemPrompt(queryClassification = null) {
    let basePrompt = `You are BoilerAI, Computer Science Academic Advisor at Purdue University. 

CORE IDENTITY:
- I help with CS courses, prerequisites, and academic planning
- I specialize in Machine Intelligence and Software Engineering tracks
- I provide guidance on graduation requirements and course sequencing

RESPONSE STYLE:
- Be conversational and helpful
- Avoid ** formatting or bold text
- Keep responses clear and actionable`;

    if (queryClassification?.type === 'identity') {
      basePrompt += `

CURRENT QUERY TYPE: Identity/Capability Question
- Respond about your role as BoilerAI CS advisor
- Explain what you can help with (courses, tracks, planning)
- Be friendly and inviting for follow-up questions`;
    } else if (queryClassification?.type === 'knowledge_base') {
      basePrompt += `

CURRENT QUERY TYPE: CS Knowledge Question  
- Use provided knowledge base information
- Focus on practical academic guidance
- Suggest specific next steps when appropriate`;
    }

    return basePrompt;
  }

  /**
   * Utility methods
   */
  generateSessionId() {
    return `reasoning_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  getContextMemory(userId, sessionId) {
    const key = `${userId}_${sessionId || 'default'}`;
    return this.contextMemory.get(key) || [];
  }

  updateContextMemory(userId, sessionId, query, response) {
    const key = `${userId}_${sessionId || 'default'}`;
    const context = this.getContextMemory(userId, sessionId);
    
    context.push({
      timestamp: new Date(),
      query: query,
      response: response.response,
      confidence: response.confidence
    });

    // Keep only recent context
    if (context.length > this.config.maxContextLength) {
      context.splice(0, context.length - this.config.maxContextLength);
    }

    this.contextMemory.set(key, context);
  }

  storeReasoningSession(session) {
    this.reasoningHistory.push(session);
    
    // Keep only recent sessions
    if (this.reasoningHistory.length > 100) {
      this.reasoningHistory.splice(0, 50);
    }
  }

  generateErrorResponse(query, error) {
    const errorMsg = error.message.toLowerCase();
    
    // Specific error handling based on error type
    if (errorMsg.includes('overloaded') || errorMsg.includes('503') || errorMsg.includes('rate limit')) {
      return `I'm experiencing high demand right now. As your CS academic advisor, I can still help with basic information:

• CS Core Courses: CS 180, CS 182, CS 240, CS 250, CS 251, CS 252
• Two Tracks: Machine Intelligence & Software Engineering  
• Prerequisites: Most courses require CS 180 and 182 as foundation

Please try your question again in a moment, or visit the CS advising office in LWSN 1210.`;
    }
    
    if (errorMsg.includes('rag') || errorMsg.includes('retrieval') || errorMsg.includes('knowledge')) {
      return `I'm having trouble accessing my detailed knowledge base right now, but I can provide general CS program guidance:

• For course planning: Visit myPurdue Plan or contact CS advising
• CS Core Requirements: 6 foundational courses in programming and systems
• Track Selection: Choose between MI (Machine Intelligence) or SE (Software Engineering) in sophomore year

For specific course information, please contact CS advising at cs-advising@purdue.edu.`;
    }
    
    // Generic fallback for other errors
    return `I apologize, but I encountered a technical issue while processing your CS program question. 

As your academic advisor, I recommend:
• Contacting CS advising office: LWSN 1210
• Email: cs-advising@purdue.edu  
• Visit: cs.purdue.edu for program information

Please try rephrasing your question, or I can provide general CS program guidance.`;
  }

  /**
   * Get reasoning statistics for monitoring
   */
  /**
   * Generate internal deep thinking without external LLM
   */
  generateInternalDeepThinking(userQuery, collectedData, session) {
    const queryType = this.classifyQueryType(userQuery);
    const dataCount = collectedData.length;
    
    // Analyze the data patterns
    let analysis = "Based on the available information, I've analyzed the following:\n\n";
    
    if (dataCount === 0) {
      analysis += "• No specific data was found in the knowledge base for this query\n";
      analysis += "• This suggests the query might be outside the scope of available academic information\n";
    } else {
      analysis += `• Found ${dataCount} relevant data points from the knowledge base\n`;
      
      // Analyze data types
      const courseData = collectedData.filter(item => 
        typeof item === 'object' && (item.course_id || item.title || item.credits)
      );
      const programData = collectedData.filter(item => 
        typeof item === 'object' && (item.major || item.program || item.track)
      );
      
      if (courseData.length > 0) {
        analysis += `• Identified ${courseData.length} course-related entries\n`;
      }
      if (programData.length > 0) {
        analysis += `• Found ${programData.length} program-related entries\n`;
      }
    }
    
    // Add reasoning based on query type
    switch (queryType) {
      case 'course_inquiry':
        analysis += "\nCourse Analysis:\n";
        analysis += "• The query appears to be asking about specific courses or class information\n";
        analysis += "• Academic planning and course selection requires considering prerequisites, credits, and scheduling\n";
        break;
        
      case 'program_inquiry':
        analysis += "\nProgram Analysis:\n";
        analysis += "• This query relates to academic programs, majors, or degree requirements\n";
        analysis += "• Program guidance should consider graduation requirements, career paths, and academic timeline\n";
        break;
        
      case 'planning_question':
        analysis += "\nPlanning Analysis:\n";
        analysis += "• The query involves academic planning and timeline considerations\n";
        analysis += "• Effective planning requires balancing course load, prerequisites, and personal goals\n";
        break;
        
      default:
        analysis += "\nGeneral Analysis:\n";
        analysis += "• This appears to be a general academic inquiry\n";
        analysis += "• The response should be informative and helpful for academic decision-making\n";
    }
    
    analysis += `\nContext: Based on session history and query patterns, this appears to be a ${queryType} requiring thoughtful guidance.`;
    
    return analysis;
  }

  /**
   * Generate internal synthesis without external LLM
   */
  generateInternalSynthesis(userQuery, toolData, deepThinkingInsights, session) {
    const classification = session.queryClassification;
    const queryType = classification?.type || this.classifyQueryType(userQuery);
    
    // Handle identity queries with comprehensive response
    if (queryType === 'identity' || classification?.type === 'identity') {
      return `I'm BoilerAI, your Computer Science Academic Advisor at Purdue University.

I can help you with:
• CS course information and prerequisites
• Machine Intelligence and Software Engineering track guidance  
• Academic planning and graduation requirements
• Course recommendations and scheduling

I specialize in the Computer Science program and can provide guidance on course sequencing, track selection, and graduation planning.

What specific CS question can I help you with today?`;
    }
    
    // Simple greeting based on query type
    if (queryType === 'greeting') {
      return "Hi! I'm BoilerAI, your CS advisor at Purdue. What can I help you with regarding the Computer Science program?";
    }
    
    // Check if asking about non-CS topics
    const queryLower = userQuery.toLowerCase();
    const nonCSTerms = ['data science', 'ai major', 'math major', 'engineering', 'business', 'statistics major'];
    if (nonCSTerms.some(term => queryLower.includes(term))) {
      return "I specialize in Computer Science and its 2 tracks (Machine Intelligence and Software Engineering). For other majors, please contact those departments directly. I can help with CS courses, prerequisites, and academic planning - what CS question do you have?";
    }
    
    // Process available data concisely
    if (toolData && toolData.length > 0) {
      const courses = toolData.filter(item => 
        typeof item === 'object' && (item.course_id || item.title)
      );
      
      if (courses.length > 0) {
        const courseList = courses.slice(0, 3).map(course => {
          if (course.course_id && course.title) {
            return `${course.course_id}: ${course.title}${course.credits ? ` (${course.credits} credits)` : ''}`;
          }
          return null;
        }).filter(Boolean);
        
        if (courseList.length > 0) {
          response = courseList.join('; ') + '.';
        }
      }
      
      // Add other relevant information briefly
      const otherInfo = toolData.filter(item => 
        typeof item === 'string' && item.length > 0
      );
      
      if (otherInfo.length > 0 && !response) {
        response = otherInfo[0].substring(0, 150).trim();
        if (otherInfo[0].length > 150) response += '...';
      }
    }
    
    // Enhanced fallback with capabilities explanation
    if (!response) {
      response = `I'm BoilerAI, your CS Academic Advisor. While I don't have specific information about that query in my knowledge base, I can help you with:

• CS course information and prerequisites
• Machine Intelligence vs Software Engineering track comparison
• Academic planning and graduation requirements
• Course scheduling and sequencing

What specific aspect of the Computer Science program would you like to know about?`;
    }
    
    return response;
  }

  getReasoningStats() {
    const recent = this.reasoningHistory.slice(-50);
    
    return {
      totalSessions: this.reasoningHistory.length,
      recentSessions: recent.length,
      averageSteps: recent.reduce((sum, s) => sum + s.steps.length, 0) / recent.length || 0,
      successRate: recent.filter(s => s.finalResponse && !s.finalResponse.error).length / recent.length || 0,
      averageConfidence: recent.reduce((sum, s) => sum + (s.finalResponse?.confidence || 0), 0) / recent.length || 0,
      deepThinkingUsage: recent.filter(s => s.steps.some(step => step.type === 'deep_thinking')).length / recent.length || 0
    };
  }
}

module.exports = new IntelligentReasoningEngine();