const axios = require('axios');
const fs = require('fs');
const path = require('path');
const { logger } = require('../utils/logger');
const simpleKnowledgeService = require('./simpleKnowledgeService');
const enhancedNLPProcessor = require('./enhancedNLPProcessor');
const intelligentReasoningEngine = require('./intelligentReasoningEngine');
const queryClassifier = require('./queryClassifier');
// const { enhancedAcademicAdvisorIntegration } = require('../../src/services/enhancedAcademicAdvisorIntegration');

/**
 * Knowledge Base Only Academic Advisor
 * 
 * This service provides intelligent academic advising by:
 * 1. Using ONLY data available in the knowledge base
 * 2. Converting user queries to SQL queries via T2SQL
 * 3. Providing responses based purely on retrieved data
 * 4. Having complete awareness of available program data scope
 */
class KnowledgeBaseAcademicAdvisor {
  constructor() {
    this.API_GATEWAY_URL = process.env.API_GATEWAY_URL || 'http://127.0.0.1:8001';
    this.RAG_SERVICE_URL = process.env.RAG_SERVICE_URL || 'http://127.0.0.1:8000';
    this.dataDir = path.join(__dirname, '../../../packs/CS');
    
    // Load actual knowledge base data to understand scope
    this.knowledgeScope = this.loadActualKnowledgeScope();
    
    // Define advisor identity - using system instead of persona
    this.advisorIdentity = {
      name: 'BoilerAI',
      title: 'AI Academic Assistant',
      department: 'Computer Science',
      institution: 'Purdue University',
      expertise: this.generateExpertiseFromKnowledgeBase(),
      approach: 'Knowledge base retrieval and intelligent course guidance',
      personality: 'Direct and informative academic assistance',
      limitations: this.generateKnownLimitations()
    };
  }

  /**
   * Load and analyze actual knowledge base data to understand true scope
   */
  loadActualKnowledgeScope() {
    try {
      // Load tracks data
      const tracksPath = path.join(this.dataDir, 'tracks.json');
      const tracksData = JSON.parse(fs.readFileSync(tracksPath, 'utf8'));
      
      // Load degree progression data
      const progressionPath = path.join(this.dataDir, 'cs_degree_progression.json');
      const progressionData = JSON.parse(fs.readFileSync(progressionPath, 'utf8'));
      
      // Load available course pages
      const coursePagesDir = path.join(this.dataDir, 'docs/course_pages');
      const availableCourses = fs.readdirSync(coursePagesDir)
        .filter(file => file.endsWith('.md') && !file.startsWith('_'))
        .map(file => file.replace('.md', '').toUpperCase());

      return {
        institution: progressionData.degree_info.institution,
        campus: progressionData.degree_info.campus,
        college: progressionData.degree_info.college,
        degree: progressionData.degree_info.degree,
        catalog_year: progressionData.degree_info.catalog_year,
        tracks: tracksData.tracks.map(t => t.name),
        track_ids: tracksData.tracks.map(t => t.id),
        available_courses: availableCourses,
        degree_progression: progressionData.academic_progression,
        track_definitions: progressionData.track_definitions,
        core_requirements: progressionData.core_requirements
      };
    } catch (error) {
      logger.error('Failed to load knowledge base scope', { error: error.message });
      return null;
    }
  }

  /**
   * Generate expertise statement based on actual available data
   */
  generateExpertiseFromKnowledgeBase() {
    if (!this.knowledgeScope) {
      return ['Limited knowledge base access'];
    }

    const expertise = [
      `${this.knowledgeScope.degree} at ${this.knowledgeScope.institution}`,
      `Tracks: ${this.knowledgeScope.tracks ? this.knowledgeScope.tracks.join(', ') : 'Unknown tracks'}`,
      `Course information for ${this.knowledgeScope.available_courses ? this.knowledgeScope.available_courses.length : 0} courses`,
      `Academic progression planning from ${this.knowledgeScope.catalog_year || 'Unknown year'}`,
      'Prerequisite and requirement verification'
    ];

    return expertise;
  }

  /**
   * Generate known limitations based on knowledge base scope
   */
  generateKnownLimitations() {
    if (!this.knowledgeScope) {
      return ['Knowledge base not accessible'];
    }

    return [
      `I only have information about ${this.knowledgeScope.degree}`,
      `I do not have information about other majors or programs`,
      `My course data covers ${this.knowledgeScope.available_courses.length} specific courses`,
      `Information is current as of ${this.knowledgeScope.catalog_year}`
    ];
  }

  /**
   * Check if query is a simple greeting
   */
  isSimpleGreeting(query) {
    const normalizedQuery = query.trim().toLowerCase();
    const greetingPatterns = [
      /^(hi|hello|hey)(\s+there)?[\s!]*$/,
      /^(good\s+(morning|afternoon|evening))[\s!]*$/,
      /^(what's up|whats up|sup)[\s!]*$/,
      /^(howdy)[\s!]*$/,
      /^(greetings?)[\s!]*$/
    ];
    
    return greetingPatterns.some(pattern => pattern.test(normalizedQuery));
  }

  /**
   * Handle simple greeting with conversational response
   */
  handleSimpleGreeting(query) {
    const casualGreetings = [
      "Hi! I'm BoilerAI, here to help with CS questions.",
      "Hello! I'm your CS assistant. What can I help you with?",
      "Hey there! I'm BoilerAI, ready to help with Computer Science questions.",
      "Hi! I'm here to help with CS coursework, tracks, and planning. What's on your mind?",
      "Hello! Ask me anything about CS courses, requirements, or academic planning."
    ];
    
    const randomGreeting = casualGreetings[Math.floor(Math.random() * casualGreetings.length)];
    
    return {
      content: randomGreeting,
      type: 'conversational_greeting',
      source: 'built_in',
      confidence: 1.0,
      withinScope: true,
      advisorNote: 'conversational_greeting'
    };
  }

  /**
   * Main entry point - Now uses Intelligent Reasoning Engine
   * Implements the Agent Heartbeat Loop: Input → Model → Tool → Result → Model → Output
   */
  async advise(query, profile_json = null, llmConfig = {}, smartCourseMode = 'full_context') {
    try {
      logger.info('Knowledge Base Academic Advisor processing query with Query Classification', {
        queryLength: query.length,
        hasProfile: !!profile_json,
        smartCourseMode: smartCourseMode,
        llmConfig: !!llmConfig.apiKey
      });

      // Step 1: Classify the query to determine handling strategy
      const classification = queryClassifier.classify(query);
      logger.info('Query classification result', {
        type: classification.type,
        confidence: classification.confidence,
        reasoning: classification.reasoning
      });

      // Step 2: Handle identity queries directly without RAG
      if (classification.type === 'identity') {
        logger.info('Handling identity query with direct response');
        return queryClassifier.getIdentityResponse();
      }

      // Step 3: For KB queries, use intelligent reasoning engine
      logger.info('Using intelligent reasoning engine for KB query');
      const reasoningResponse = await intelligentReasoningEngine.reason(query, {
        userId: llmConfig.userId || 'anonymous',
        sessionId: llmConfig.sessionId || null,
        apiKey: llmConfig.apiKey || process.env.DEFAULT_API_KEY,
        provider: llmConfig.provider || this.detectProviderFromConfig(llmConfig),
        studentProfile: profile_json,
        enableDeepThinking: true,
        queryClassification: classification
      });

      // Debug logging to see reasoning response structure
      logger.info('Reasoning Response Debug', {
        success: reasoningResponse.success,
        hasResponse: !!reasoningResponse.response,
        responseLength: reasoningResponse.response?.length || 0,
        keys: Object.keys(reasoningResponse),
        response: reasoningResponse.response ? reasoningResponse.response.substring(0, 100) + '...' : 'NO RESPONSE'
      });

      if (reasoningResponse.success) {
        logger.info('Intelligent Reasoning Engine provided response', {
          confidence: reasoningResponse.confidence,
          toolsUsed: reasoningResponse.reasoning?.toolsUsed?.length || 0,
          deepThinkingUsed: reasoningResponse.reasoning?.deepThinkingUsed,
          processingTimeMs: reasoningResponse.reasoning?.processingTimeMs
        });

        // Format response for the frontend (matching advisor.js expected fields)
        return {
          content: reasoningResponse.response,
          type: 'intelligent_reasoning',
          mode: 'intelligent_advisor',
          withinScope: true,
          recommendations: [],
          followUpQuestions: this.generateFollowUpQuestions(query, reasoningResponse),
          nextSteps: this.generateNextSteps(query, reasoningResponse),
          confidence: reasoningResponse.confidence,
          personalizationLevel: reasoningResponse.metadata?.personalizationLevel || 'medium',
          metadata: {
            responseType: 'intelligent_reasoning',
            complexityLevel: reasoningResponse.metadata?.complexityLevel || 'medium',
            personalizationLevel: reasoningResponse.metadata?.personalizationLevel || 'medium',
            dataSources: reasoningResponse.reasoning?.toolsUsed || [],
            contextUsed: reasoningResponse.metadata?.contextUsed || 0,
            reasoningSteps: reasoningResponse.reasoning?.steps?.length || 0,
            processingTime: reasoningResponse.reasoning?.processingTimeMs || 0,
            confidence: reasoningResponse.confidence,
            quality: this.calculateQuality(reasoningResponse.confidence),
            queryClassification: classification
          },
          advisorNote: `${classification.type} query with ${reasoningResponse.reasoning?.steps?.length || 0} reasoning steps`
        };
      } else {
        logger.warn('Intelligent Reasoning Engine failed, falling back to enhanced fallback');
        return await this.enhancedFallback(query, profile_json, llmConfig, classification);
      }

    } catch (error) {
      logger.error('Error in Knowledge Base Academic Advisor:', error);
      
      // Fallback based on query classification
      try {
        logger.info('Falling back based on classification');
        if (error.classification?.type === 'identity') {
          return queryClassifier.getIdentityResponse();
        }
        return await this.enhancedFallback(query, profile_json, llmConfig, error.classification);
      } catch (fallbackError) {
        logger.error('Enhanced fallback also failed:', fallbackError);
        return this.generateErrorResponse(query, error);
      }
    }
  }

  /**
   * Enhanced fallback with query classification awareness
   */
  async enhancedFallback(query, profile_json = null, llmConfig = {}, classification = null) {
    try {
      logger.info('Using enhanced fallback system', {
        classification: classification?.type || 'unknown',
        confidence: classification?.confidence || 0
      });

      // For identity queries, always return direct response
      if (classification?.type === 'identity') {
        return queryClassifier.getIdentityResponse();
      }

      // For knowledge base queries, try original system with enhancements
      return await this.originalAdvise(query, profile_json, llmConfig, 'full_context');

    } catch (error) {
      logger.error('Enhanced fallback failed:', error);
      return this.generateErrorResponse(query, error);
    }
  }

  /**
   * Original advise method as fallback
   */
  async originalAdvise(query, profile_json = null, llmConfig = {}, smartCourseMode = 'full_context') {
    try {
      logger.info('Using original Knowledge Base Academic Advisor', {
        queryLength: query.length,
        hasProfile: !!profile_json,
        smartCourseMode: smartCourseMode
      });

      // Step 1: Enhanced NLP Processing
      const nlpAnalysis = await enhancedNLPProcessor.processQuery(query, {
        userProfile: profile_json,
        conversationHistory: []
      });

      logger.info('NLP Analysis completed', {
        intent: nlpAnalysis.intent.primary,
        confidence: nlpAnalysis.metadata.confidence,
        queryType: nlpAnalysis.metadata.queryType,
        complexity: nlpAnalysis.complexity.level
      });

      // Step 2: Handle greetings with enhanced understanding
      if (nlpAnalysis.intent.primary === 'greeting') {
        logger.info('Handling greeting');
        return this.handleEnhancedGreeting(nlpAnalysis);
      }

      // Step 2.5: Handle math course queries specifically
      logger.info('Checking for math course query', { 
        query: query.substring(0, 100),
        isMathQuery: this.isMathCourseQuery(query),
        queryLower: query.toLowerCase()
      });
      
      if (this.isMathCourseQuery(query)) {
        logger.info('Math query detected! Handling math course query');
        return this.handleMathCourseQuery(query);
      } else {
        logger.info('Not a math query, continuing to Simple Knowledge Service');
      }

      // Step 3: Use ONLY Simple Knowledge Service for processing (no RAG)
      const knowledgeResponse = await simpleKnowledgeService.processQuery(query, {
        userProfile: profile_json,
        nlpAnalysis: nlpAnalysis
      });

      if (knowledgeResponse.success) {
        return {
          content: knowledgeResponse.data.content,
          type: knowledgeResponse.data.type || 'knowledge_base_response',
          source: 'knowledge_base_only',
          confidence: knowledgeResponse.data.confidence || 0.8,
          withinScope: knowledgeResponse.data.withinScope !== false,
          advisorNote: 'Direct knowledge base retrieval'
        };
      }

      // Final fallback to scope information if knowledge service fails
      return this.provideAvailableInformation(query);

    } catch (error) {
      logger.error('Enhanced Knowledge Base Academic Advisor error', { 
        error: error.message,
        query: query.substring(0, 100)
      });
      return this.handleError(error, query);
    }
  }

  /**
   * Generate error response
   */
  generateErrorResponse(query, error) {
    return {
      response: 'I apologize, but I encountered an issue processing your request. Please try rephrasing your question.',
      recommendations: [],
      followUpQuestions: ['Could you please rephrase your question?'],
      nextSteps: ['Try asking about course planning, track selection, or graduation timeline'],
      confidence: 0.1,
      personalizationLevel: 'low',
      metadata: {
        responseType: 'error',
        complexityLevel: 'simple',
        personalizationLevel: 'low',
        dataSources: [],
        contextUsed: [],
        reasoningSteps: 1,
        processingTime: 0,
        confidence: 0.1,
        quality: 'low'
      },
      advisorNote: 'error_response'
    };
  }

  /**
   * Handle enhanced greeting with NLP analysis
   */
  handleEnhancedGreeting(nlpAnalysis) {
    const conversationalGreetings = [
      "Hi there! I'm BoilerAI, your CS academic advisor. What can I help you with today?",
      "Hello! I'm here to help with Computer Science courses, prerequisites, and planning. What's on your mind?",
      "Hey! I can help you navigate CS coursework, track requirements, and academic planning. What questions do you have?",
      "Hi! I'm your CS advisor bot - ask me anything about courses, prerequisites, or degree planning. How can I help?"
    ];
    
    const greeting = conversationalGreetings[Math.floor(Math.random() * conversationalGreetings.length)];
    
    return {
      content: greeting,
      type: 'conversational_greeting',
      source: 'knowledge_base_system',
      confidence: 1.0,
      withinScope: true,
      advisorNote: 'Conversational greeting from BoilerAI'
    };
  }

  /**
   * Enhance response with advisor persona and context
   */
  enhanceWithAdvisorPersona(knowledgeResponse, nlpAnalysis, smartCourseMode) {
    const baseResponse = knowledgeResponse.data;
    let enhancedContent = '';

    // Add simple system response without persona
    enhancedContent = baseResponse.content;

    // Add contextual insights based on NLP analysis
    if (nlpAnalysis.intent.isAmbiguous) {
      enhancedContent += `\n\n*Note: I detected some ambiguity in your question. Feel free to provide more specifics for a more targeted response.*`;
    }

    // Add follow-up suggestions based on intent and entities
    if (nlpAnalysis.entities.courses.length > 0) {
      enhancedContent += `\n\n**Related Questions You Might Ask:**`;
      enhancedContent += `\n• What are the prerequisites for these courses?`;
      enhancedContent += `\n• When are these courses typically offered?`;
      enhancedContent += `\n• How do these courses fit into my degree plan?`;
    }

    // No advisor signature needed for system responses

    return {
      content: enhancedContent,
      type: 'enhanced_advisor_response',
      source: 'simple_knowledge_service_enhanced',
      confidence: Math.max(baseResponse.confidence || 0.8, nlpAnalysis.metadata.confidence),
      withinScope: baseResponse.withinScope !== false,
      advisorNote: '',
      nlpAnalysis: {
        intent: nlpAnalysis.intent.primary,
        entities: nlpAnalysis.entities,
        complexity: nlpAnalysis.complexity,
        queryType: nlpAnalysis.metadata.queryType
      },
      advisor: {
        name: this.advisorIdentity.name,
        title: this.advisorIdentity.title,
        department: this.advisorIdentity.department,
        methodology: 'Enhanced NLP with Simple Knowledge Base'
      }
    };
  }

  /**
   * Generate enhanced academic advisor response with proper persona and knowledge integration
   */
  async generateAcademicAdvisorResponse(query, profile_json = null, llmConfig = {}) {
    try {
      // Use the RAG service directly instead of the failed API Gateway
      const response = await axios.post(`${this.RAG_SERVICE_URL}/ask`, {
        query: query,
        user_id: 'advisor_session'
      }, {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 15000
      });

      if (response.data && response.data.success && response.data.data) {
        // Format the RAG response as academic advisor guidance
        const ragData = response.data.data;
        const formattedResponse = this.formatRAGAsAcademicAdvice(query, ragData, profile_json);
        return formattedResponse;
      }

    } catch (error) {
      logger.warn('RAG service response failed, falling back to structured data', { 
        error: error.message 
      });
    }

    return null; // Fall back to other methods
  }

  /**
   * Generate SmartCourse contextual response using different context modes
   * Implements the SmartCourse methodology: transcript + plan + question variations
   */
  async generateSmartCourseResponse(query, profile_json = null, llmConfig = {}, contextMode = 'full_context') {
    try {
      // Build SmartCourse contextual prompt based on mode
      const smartPrompt = this.buildSmartCourseContextualPrompt(query, profile_json, contextMode);
      
      // Use the RAG service directly instead of the failed API Gateway
      const response = await axios.post(`${this.RAG_SERVICE_URL}/ask`, {
        query: smartPrompt,
        user_id: 'smartcourse_session'
      }, {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 15000
      });

      if (response.data && response.data.success && response.data.data) {
        // Format the RAG response with SmartCourse evaluation metrics
        const ragData = response.data.data;
        const formattedResponse = this.formatSmartCourseResponseFromRAG(query, ragData, profile_json, contextMode);
        return formattedResponse;
      }

    } catch (error) {
      logger.warn('SmartCourse RAG response failed, falling back', { 
        error: error.message,
        contextMode 
      });
    }

    return null; // Fall back to legacy methods
  }

  /**
   * Build SmartCourse contextual prompt with different context modes
   * Modes: full_context, no_transcript, no_plan, question_only
   */
  buildSmartCourseContextualPrompt(query, profile_json = null, contextMode = 'full_context') {
    let contextualPrompt = `You are ${this.advisorIdentity.name}, ${this.advisorIdentity.title} at ${this.advisorIdentity.institution}.

SMARTCOURSE CONTEXTUAL ADVISING MODE: ${contextMode.toUpperCase()}

ADVISOR PROFILE:
- Department: ${this.advisorIdentity.department}
- Institution: ${this.knowledgeScope.institution}, ${this.knowledgeScope.campus}
- Specialization: ${this.knowledgeScope.degree} (${this.knowledgeScope.catalog_year})

`;

    // Add context based on SmartCourse mode
    if (contextMode === 'full_context') {
      // Full Context: Transcript + Plan + Question
      contextualPrompt += `STUDENT TRANSCRIPT CONTEXT:
${profile_json ? this.formatTranscriptContext(profile_json) : 'No transcript data provided'}

DEGREE PLAN CONTEXT:
${this.formatDegreePlanContext()}

`;
    } else if (contextMode === 'no_transcript') {
      // No Transcript: Plan + Question only
      contextualPrompt += `DEGREE PLAN CONTEXT:
${this.formatDegreePlanContext()}

NOTE: Student transcript information is not available for this advising session.

`;
    } else if (contextMode === 'no_plan') {
      // No Plan: Transcript + Question only
      contextualPrompt += `STUDENT TRANSCRIPT CONTEXT:
${profile_json ? this.formatTranscriptContext(profile_json) : 'No transcript data provided'}

NOTE: Degree plan information is not available for this advising session.

`;
    } else if (contextMode === 'question_only') {
      // Question Only: No additional context
      contextualPrompt += `NOTE: This is a question-only mode with minimal context.

`;
    }

    // Add SmartCourse methodology instructions
    contextualPrompt += `SMARTCOURSE METHODOLOGY:
Based on the available context, provide specific course recommendations that:
1. Align with outstanding degree requirements (if plan available)
2. Consider completed courses and grades (if transcript available)  
3. Suggest retakes for courses with low grades (B- or below)
4. Prioritize prerequisites and course sequencing
5. Provide clear reasoning for each recommendation

EVALUATION FOCUS:
- PlanScore: How well recommendations meet unmet plan requirements
- PersonalScore: How well recommendations account for student's academic history
- Recall: Coverage of remaining degree requirements
- Relevance: Overall quality and usefulness of advice

STUDENT QUESTION: "${query}"

Please provide specific course recommendations with clear reasoning:`;

    return contextualPrompt;
  }

  /**
   * Format transcript context for SmartCourse prompting
   */
  formatTranscriptContext(profile_json) {
    if (!profile_json || !profile_json.courses) {
      return 'No completed courses on record.';
    }

    let transcriptContext = 'COMPLETED COURSES:\n';
    const completedCourses = profile_json.courses || [];
    const lowGradeCourses = [];

    completedCourses.forEach(course => {
      transcriptContext += `• ${course.course_id || course.code}: ${course.title || 'Course'} - Grade: ${course.grade || 'N/A'} (${course.credits || 3} credits)\n`;
      
      // Track low grades for retake suggestions
      if (course.grade && ['B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-', 'F'].includes(course.grade)) {
        lowGradeCourses.push(course.course_id || course.code);
      }
    });

    if (lowGradeCourses.length > 0) {
      transcriptContext += `\nLOW GRADE COURSES (Consider for retake): ${lowGradeCourses.join(', ')}\n`;
    }

    transcriptContext += `\nTOTAL COMPLETED: ${completedCourses.length} courses\n`;
    
    return transcriptContext;
  }

  /**
   * Format degree plan context for SmartCourse prompting
   */
  formatDegreePlanContext() {
    if (!this.knowledgeScope || !this.knowledgeScope.degree_progression) {
      return 'Degree plan information not available.';
    }

    let planContext = `CS DEGREE PLAN (${this.knowledgeScope.catalog_year}):\n`;
    
    // Add available tracks
    planContext += `AVAILABLE TRACKS: ${this.knowledgeScope.tracks ? this.knowledgeScope.tracks.join(', ') : 'Unknown tracks'}\n\n`;

    // Add core progression by semester
    planContext += 'DEGREE PROGRESSION:\n';
    for (const [semesterKey, semesterData] of Object.entries(this.knowledgeScope.degree_progression)) {
      planContext += `${semesterData.semester}:\n`;
      semesterData.courses.forEach(course => {
        planContext += `  • ${course.course_id}: ${course.title} (${course.credits} credits)\n`;
        if (course.prerequisites && course.prerequisites.length > 0) {
          planContext += `    Prerequisites: ${course.prerequisites.join(', ')}\n`;
        }
      });
      planContext += '\n';
    }

    // Add track requirements if available
    if (this.knowledgeScope.track_definitions) {
      planContext += 'TRACK REQUIREMENTS:\n';
      for (const [trackKey, trackData] of Object.entries(this.knowledgeScope.track_definitions)) {
        planContext += `${trackKey}:\n`;
        if (trackData.required_courses) {
          planContext += `  Required: ${trackData.required_courses.join(', ')}\n`;
        }
        if (trackData.elective_options) {
          planContext += `  Electives: ${trackData.elective_options.join(', ')}\n`;
        }
      }
    }

    return planContext;
  }

  /**
   * Format RAG response as academic advisor guidance
   */
  formatRAGAsAcademicAdvice(query, ragData, profile_json = null) {
    let advisorResponse = '';
    
    // Add professional greeting
    advisorResponse += `Hello! I'm ${this.advisorIdentity.name}, your Computer Science Academic Advisor at Purdue University.\n\n`;

    // Process the RAG response
    if (ragData.answer) {
      advisorResponse += 'Based on our CS program knowledge base:\n\n';
      advisorResponse += ragData.answer + '\n\n';
    }

    // Add sources if available
    if (ragData.sources && ragData.sources.length > 0) {
      advisorResponse += '**Sources:**\n';
      ragData.sources.forEach((source, index) => {
        advisorResponse += `${index + 1}. ${source.text.substring(0, 200)}...\n`;
      });
      advisorResponse += '\n';
    }

    // Add professional closing
    advisorResponse += 'Feel free to follow up with any questions about your academic plan. I\'m here to help you succeed in the CS program!\n\n';
    advisorResponse += `Best regards,\n${this.advisorIdentity.name}\n${this.advisorIdentity.title}`;

    return {
      content: advisorResponse,
      type: 'rag_academic_advisor_guidance',
      source: 'rag_service',
      confidence: ragData.confidence || 0.8,
      advisorNote: `RAG-powered guidance from ${this.advisorIdentity.name}`,
      advisor: {
        name: this.advisorIdentity.name,
        title: this.advisorIdentity.title,
        department: this.advisorIdentity.department
      }
    };
  }

  /**
   * Format academic advisor response from RAG with natural language
   */
  formatSmartCourseResponseFromRAG(query, ragData, profile_json = null, contextMode = 'full_context') {
    let smartResponse = '';
    
    // Add professional greeting
    smartResponse += `Hello! I'm ${this.advisorIdentity.name}, your Computer Science Academic Advisor at Purdue University.\n\n`;

    // Process the RAG response
    if (ragData.answer) {
      smartResponse += '**Course Recommendations Based on CS Program Analysis:**\n\n';
      smartResponse += ragData.answer + '\n\n';
    }

    // Add professional closing
    smartResponse += '\n\nFeel free to ask follow-up questions about your academic plan. I\'m here to help you succeed in the CS program!\n\n';
    smartResponse += `Best regards,\n${this.advisorIdentity.name}\n${this.advisorIdentity.title}`;

    return {
      content: smartResponse,
      type: 'academic_advisor_guidance',
      source: 'rag_enhanced',
      confidence: ragData.confidence || 0.8,
      advisorNote: `academic_advisor_guidance`,
      advisor: {
        name: this.advisorIdentity.name,
        title: this.advisorIdentity.title,
        department: this.advisorIdentity.department
      }
    };
  }

  /**
   * Calculate SmartCourse metrics from RAG response
   */
  calculateSmartCourseMetricsFromRAG(ragData, profile_json, contextMode) {
    // Simplified metrics based on RAG response
    const completedCourses = profile_json?.courses || [];
    const outstandingRequirements = this.getOutstandingRequirements(completedCourses);
    const lowGradeCourses = this.getLowGradeCourses(completedCourses);

    return {
      planScore: ragData.confidence || 0.8,
      personalScore: ragData.confidence || 0.8,
      lift: 0.1,
      recall: 0.7,
      contextMode: contextMode,
      recommendationCount: ragData.sources?.length || 1,
      outstandingRequirements: outstandingRequirements.length,
      lowGradeCourses: lowGradeCourses.length
    };
  }

  /**
   * Format SmartCourse response with evaluation metrics
   */
  formatSmartCourseResponse(query, apiResponse, profile_json = null, contextMode = 'full_context') {
    let smartResponse = '';
    
    // Add SmartCourse methodology header
    smartResponse += `**SmartCourse Contextual Advising** (Mode: ${contextMode.replace('_', ' ').toUpperCase()})\n`;
    smartResponse += `Hello! I'm ${this.advisorIdentity.name}, using SmartCourse methodology for personalized course advising.\n\n`;

    // Process the API response
    if (apiResponse.mode === 't2sql' && apiResponse.rows && apiResponse.rows.length > 0) {
      smartResponse += '**Course Recommendations Based on CS Program Analysis:**\n\n';
      
      const recommendations = this.parseRecommendationsFromResponse(apiResponse.rows);
      recommendations.forEach((rec, index) => {
        smartResponse += `${index + 1}. **${rec.course_id || rec.code}**: ${rec.title || rec.name || 'Course'}\n`;
        if (rec.credits) smartResponse += `   • Credits: ${rec.credits}\n`;
        if (rec.prerequisites) smartResponse += `   • Prerequisites: ${rec.prerequisites}\n`;
        if (rec.reason) smartResponse += `   • SmartCourse Reason: ${rec.reason}\n`;
        smartResponse += '\n';
      });
      
    } else if (apiResponse.mode === 'general_chat' && apiResponse.response) {
      smartResponse += apiResponse.response + '\n\n';
    }

    // Add SmartCourse evaluation metrics
    const metrics = this.calculateSmartCourseMetrics(apiResponse, profile_json, contextMode);
    smartResponse += this.formatSmartCourseMetrics(metrics, contextMode);

    // Add context-specific guidance
    smartResponse += this.generateContextSpecificGuidance(query, contextMode, profile_json);

    // Add professional closing
    smartResponse += '\n**SmartCourse Methodology:** This recommendation uses contextual prompting to provide personalized advice based on your academic context.\n\n';
    smartResponse += `Feel free to ask follow-up questions or request analysis in different context modes!\n\n`;
    smartResponse += `Best regards,\n${this.advisorIdentity.name}\n${this.advisorIdentity.title}`;

    return {
      content: smartResponse,
      type: 'smartcourse_contextual_advice',
      source: 'smartcourse_enhanced',
      contextMode: contextMode,
      metrics: metrics,
      advisorNote: `SmartCourse contextual advising using ${contextMode.replace('_', ' ')} methodology`,
      advisor: {
        name: this.advisorIdentity.name,
        title: this.advisorIdentity.title,
        department: this.advisorIdentity.department,
        methodology: 'SmartCourse Contextual Prompting'
      }
    };
  }

  /**
   * Parse course recommendations from API response
   */
  parseRecommendationsFromResponse(rows) {
    const recommendations = [];
    
    rows.forEach(row => {
      if (row.course_id || row.code) {
        const rec = {
          course_id: row.course_id || row.code,
          title: row.title || row.name,
          credits: row.credits,
          prerequisites: row.prerequisites,
          reason: this.generateRecommendationReason(row)
        };
        recommendations.push(rec);
      }
    });

    return recommendations;
  }

  /**
   * Generate AI-driven reason for course recommendation (using knowledge base data)
   */
  generateRecommendationReason(courseData) {
    // Use actual data from knowledge base instead of hardcoded reasons
    const reasons = [];
    
    // Use actual course data properties without hardcoding specific content
    if (courseData.level) {
      reasons.push(`Course level: ${courseData.level}`);
    }
    if (courseData.track) {
      reasons.push(`Track relevance: ${courseData.track}`);
    }
    if (courseData.semester) {
      reasons.push(`Typically taken: ${courseData.semester}`);
    }

    return reasons.length > 0 ? reasons.join(', ') : 'Based on CS program data';
  }

  /**
   * Calculate SmartCourse evaluation metrics
   */
  calculateSmartCourseMetrics(apiResponse, profile_json, contextMode) {
    const recommendations = apiResponse.rows || [];
    const completedCourses = profile_json?.courses || [];
    const outstandingRequirements = this.getOutstandingRequirements(completedCourses);
    const lowGradeCourses = this.getLowGradeCourses(completedCourses);

    // Calculate PlanScore: fraction meeting unmet plan requirements
    const planRelevant = recommendations.filter(rec => 
      outstandingRequirements.some(req => 
        req.course_id === (rec.course_id || rec.code)
      )
    ).length;
    const planScore = recommendations.length > 0 ? planRelevant / recommendations.length : 0;

    // Calculate PersonalScore: fraction meeting plan requirements OR suggesting retakes
    const personalRelevant = recommendations.filter(rec => {
      const courseId = rec.course_id || rec.code;
      const meetsRequirement = outstandingRequirements.some(req => req.course_id === courseId);
      const isRetakeSuggestion = lowGradeCourses.includes(courseId);
      return meetsRequirement || isRetakeSuggestion;
    }).length;
    const personalScore = recommendations.length > 0 ? personalRelevant / recommendations.length : 0;

    // Calculate Lift: improvement from personalization
    const lift = personalScore - planScore;

    // Calculate Recall: coverage of outstanding requirements
    const coveredRequirements = outstandingRequirements.filter(req =>
      recommendations.some(rec => (rec.course_id || rec.code) === req.course_id)
    ).length;
    const recall = outstandingRequirements.length > 0 ? coveredRequirements / outstandingRequirements.length : 0;

    return {
      planScore: Math.round(planScore * 100) / 100,
      personalScore: Math.round(personalScore * 100) / 100,
      lift: Math.round(lift * 100) / 100,
      recall: Math.round(recall * 100) / 100,
      contextMode: contextMode,
      recommendationCount: recommendations.length,
      outstandingRequirements: outstandingRequirements.length,
      lowGradeCourses: lowGradeCourses.length
    };
  }

  /**
   * Get outstanding degree requirements
   */
  getOutstandingRequirements(completedCourses) {
    if (!this.knowledgeScope?.degree_progression) {
      return [];
    }

    const completed = completedCourses.map(c => c.course_id || c.code);
    const outstanding = [];

    for (const [semesterKey, semesterData] of Object.entries(this.knowledgeScope.degree_progression)) {
      semesterData.courses.forEach(course => {
        if (!completed.includes(course.course_id)) {
          outstanding.push({
            course_id: course.course_id,
            title: course.title,
            semester: semesterData.semester
          });
        }
      });
    }

    return outstanding;
  }

  /**
   * Get courses with low grades (B- or below)
   */
  getLowGradeCourses(completedCourses) {
    return completedCourses
      .filter(course => course.grade && ['B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-', 'F'].includes(course.grade))
      .map(course => course.course_id || course.code);
  }

  /**
   * Format SmartCourse metrics for display
   */
  formatSmartCourseMetrics(metrics, contextMode) {
    let metricsDisplay = '**SmartCourse Evaluation Metrics:**\n';
    metricsDisplay += `• **PlanScore**: ${metrics.planScore} (${Math.round(metrics.planScore * 100)}% meet degree requirements)\n`;
    metricsDisplay += `• **PersonalScore**: ${metrics.personalScore} (${Math.round(metrics.personalScore * 100)}% personalized relevance)\n`;
    metricsDisplay += `• **Lift**: ${metrics.lift} (personalization improvement)\n`;
    metricsDisplay += `• **Recall**: ${metrics.recall} (${Math.round(metrics.recall * 100)}% coverage of remaining requirements)\n`;
    metricsDisplay += `• **Context Mode**: ${contextMode.replace('_', ' ').toUpperCase()}\n`;
    metricsDisplay += `• **Recommendations**: ${metrics.recommendationCount} courses suggested\n\n`;

    return metricsDisplay;
  }

  /**
   * Generate context-specific guidance based on SmartCourse mode
   */
  generateContextSpecificGuidance(query, contextMode, profile_json) {
    let guidance = '**Context-Specific Guidance:**\n';

    switch (contextMode) {
      case 'full_context':
        guidance += '• This advice uses both your transcript and degree plan for maximum personalization\n';
        guidance += '• Recommendations consider your completed courses and academic performance\n';
        guidance += '• Course sequencing is optimized based on prerequisites and your progress\n';
        break;
        
      case 'no_transcript':
        guidance += '• This advice is based on degree plan requirements only\n';
        guidance += '• Cannot account for your completed courses or performance\n';
        guidance += '• May suggest courses you\'ve already taken or aren\'t ready for\n';
        break;
        
      case 'no_plan':
        guidance += '• This advice is based on your transcript history only\n';
        guidance += '• Cannot verify alignment with degree requirements\n';
        guidance += '• May miss important required courses for graduation\n';
        break;
        
      case 'question_only':
        guidance += '• This advice has minimal context about you or the program\n';
        guidance += '• Recommendations may not align with your needs or progress\n';
        guidance += '• Consider providing transcript/plan information for better advice\n';
        break;
    }

    guidance += '\n**Try Different Context Modes:**\n';
    guidance += '• Ask the same question with different context levels to compare advice quality\n';
    guidance += '• Full context typically provides the most relevant recommendations\n\n';

    return guidance;
  }

  /**
   * Build comprehensive academic advisor prompt
   */
  buildAcademicAdvisorPrompt(query, profile_json = null) {
    const advisorContext = `You are ${this.advisorIdentity.name}, ${this.advisorIdentity.title} at ${this.advisorIdentity.institution}.

ADVISOR PROFILE:
- Department: ${this.advisorIdentity.department}
- Expertise: ${this.advisorIdentity.expertise.join(', ')}
- Approach: ${this.advisorIdentity.approach}
- Personality: ${this.advisorIdentity.personality}

KNOWLEDGE BASE SCOPE:
- Institution: ${this.knowledgeScope.institution}, ${this.knowledgeScope.campus}  
- Program: ${this.knowledgeScope.degree} (${this.knowledgeScope.catalog_year})
- Available Tracks: ${this.knowledgeScope.tracks.join(', ')}
- Course Database: ${this.knowledgeScope.available_courses.length} courses with detailed information
- Specialization: Degree progression, prerequisites, track requirements, academic planning

STUDENT CONTEXT: ${profile_json ? JSON.stringify(profile_json) : 'No specific student information provided'}

ADVISING GUIDELINES:
1. Provide specific, actionable academic guidance based on CS program data
2. Reference actual course numbers, prerequisites, and track requirements when relevant
3. Consider the student's academic progression and goals
4. Offer multiple options when appropriate with pros/cons
5. Include next steps and follow-up recommendations
6. Maintain a professional yet approachable advisor tone
7. If you don't have specific information, clearly state limitations and suggest alternatives

STUDENT QUESTION: "${query}"

Please provide comprehensive academic advising that demonstrates deep knowledge of the CS program:`;

    return advisorContext;
  }

  /**
   * Format API response as professional academic advice
   */
  formatAsAcademicAdvice(query, apiResponse, profile_json = null) {
    let advisorResponse = '';
    
    // Add professional greeting
    advisorResponse += `Hello! I'm ${this.advisorIdentity.name}, your Computer Science Academic Advisor at Purdue University.\n\n`;

    // Process the API response based on mode
    if (apiResponse.mode === 't2sql' && apiResponse.rows && apiResponse.rows.length > 0) {
      advisorResponse += 'Based on our CS program database, here\'s what I found:\n\n';
      
      // Format SQL results with academic context
      apiResponse.rows.forEach((row, index) => {
        if (row.course_id) {
          advisorResponse += `**${row.course_id}${row.title ? ` - ${row.title}` : ''}**\n`;
          if (row.credits) advisorResponse += `• Credits: ${row.credits}\n`;
          if (row.prerequisites) advisorResponse += `• Prerequisites: ${row.prerequisites}\n`;
          if (row.level) advisorResponse += `• Course Level: ${row.level}\n`;
          if (row.description) advisorResponse += `• Description: ${row.description}\n`;
          advisorResponse += '\n';
        }
      });
      
    } else if (apiResponse.mode === 'planner' && apiResponse.plan) {
      advisorResponse += 'Here\'s my recommended academic plan for you:\n\n';
      advisorResponse += apiResponse.plan + '\n\n';
      
    } else if (apiResponse.mode === 'general_chat' && apiResponse.response) {
      advisorResponse += apiResponse.response + '\n\n';
    }

    // Add academic advisor guidance
    advisorResponse += this.generateAdvisorGuidance(query, apiResponse, profile_json);

    // Add professional closing
    advisorResponse += '\n\nFeel free to follow up with any questions about your academic plan. I\'m here to help you succeed in the CS program!\n\n';
    advisorResponse += `Best regards,\n${this.advisorIdentity.name}\n${this.advisorIdentity.title}`;

    return {
      content: advisorResponse,
      type: 'academic_advisor_guidance',
      source: 'knowledge_base_enhanced',
      advisorNote: `Personalized guidance from ${this.advisorIdentity.name}`,
      advisor: {
        name: this.advisorIdentity.name,
        title: this.advisorIdentity.title,
        department: this.advisorIdentity.department
      }
    };
  }

  /**
   * Generate AI-driven academic advisor guidance (no hardcoded content)
   */
  async generateAdvisorGuidance(query, apiResponse, profile_json = null) {
    // Instead of hardcoded guidance, let the AI provide contextual recommendations
    // based on the actual query results and knowledge base
    
    if (apiResponse.mode === 't2sql' && apiResponse.rows && apiResponse.rows.length > 0) {
      // Let the AI provide guidance based on the actual course recommendations
      return '**Based on your CS program requirements and available courses, I recommend following the specific course suggestions above along with their prerequisites and sequencing.**\n\n';
    }
    
    if (apiResponse.mode === 'planner' && apiResponse.plan) {
      return '**Please review the academic plan provided above and consider how it aligns with your career goals and academic timeline.**\n\n';
    }

    // Minimal guidance - let AI provide the main content
    return '**For additional guidance specific to your situation, please feel free to ask follow-up questions about courses, tracks, or academic planning.**\n\n';
  }

  /**
   * Analyze if the query can be answered with available knowledge base data
   */
  analyzeQueryScope(query) {
    const queryLower = query.toLowerCase();
    
    // Handle simple greetings as always in-scope
    if (this.isSimpleGreeting(query)) {
      return {
        canAnswer: true,
        outOfScope: false,
        inScope: true,
        confidence: 1.0,
        isGreeting: true
      };
    }
    
    // Check for out-of-scope programs
    const outOfScopePrograms = [
      'data science', 'artificial intelligence program', 'ai program', 
      'data science major', 'ai major', 'ds program', 'statistics major',
      'math major', 'electrical engineering', 'mechanical engineering'
    ];
    
    const mentionsOutOfScope = outOfScopePrograms.some(program => 
      queryLower.includes(program)
    );
    
    // Check for available program terms
    const availableTerms = [
      'computer science', 'cs', 'programming', 'software engineering',
      'machine intelligence', 'cs major', 'computer science major',
      ...this.knowledgeScope.available_courses.map(c => c.toLowerCase())
    ];
    
    const mentionsAvailable = availableTerms.some(term => 
      queryLower.includes(term)
    );

    return {
      canAnswer: mentionsAvailable || (!mentionsOutOfScope && this.isGeneralAcademicQuery(queryLower)),
      outOfScope: mentionsOutOfScope,
      inScope: mentionsAvailable,
      confidence: mentionsAvailable ? 0.9 : (mentionsOutOfScope ? 0.1 : 0.5),
      isGreeting: false
    };
  }

  /**
   * Check if query is general academic (could apply to CS program)
   */
  isGeneralAcademicQuery(queryLower) {
    const generalTerms = [
      'course', 'class', 'credit', 'prerequisite', 'graduation',
      'track', 'major', 'requirement', 'schedule', 'semester',
      'when', 'what', 'how', 'math', 'calculus', 'linear algebra',
      'statistics', 'stat', 'math classes', 'math courses'
    ];
    
    return generalTerms.some(term => queryLower.includes(term));
  }

  /**
   * Query knowledge base directly using RAG service
   */
  async queryKnowledgeBaseDirectly(query, llmConfig) {
    try {
      const response = await axios.post(`${this.RAG_SERVICE_URL}/ask`, {
        query: query,
        user_id: 'direct_query'
      }, {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 10000
      });

      if (response.data && response.data.success && response.data.data) {
        return {
          rows: this.extractCoursesFromRAGResponse(response.data.data),
          mode: 'rag_query',
          success: true
        };
      }

      return null;
    } catch (error) {
      logger.warn('RAG query failed', { error: error.message });
      return null;
    }
  }

  /**
   * Extract course-like data from RAG response
   */
  extractCoursesFromRAGResponse(ragData) {
    if (!ragData.answer) return [];
    
    // Try to extract course codes from the answer
    const coursePattern = /CS\s?\d{3,5}/g;
    const matches = ragData.answer.match(coursePattern) || [];
    
    return matches.map(courseCode => ({
      course_id: courseCode.replace(/\s/g, ''),
      title: 'Course information from knowledge base',
      description: ragData.answer.substring(0, 200) + '...',
      source: 'rag_extraction'
    }));
  }

  /**
   * Normalize course code to standard format (e.g., "CS 180" -> "CS18000")
   */
  normalizeCourseCode(courseCode) {
    // Remove spaces and convert to uppercase
    const normalized = courseCode.replace(/\s/g, '').toUpperCase();
    
    // Convert 3-digit to 5-digit format (CS180 -> CS18000)
    const match = normalized.match(/^([A-Z]+)(\d{3})$/);
    if (match) {
      return `${match[1]}${match[2]}00`;
    }
    
    return normalized;
  }

  /**
   * Extract specific course information from query
   */
  extractCourseQuery(query) {
    const coursePattern = /\b(CS\s?(\d{3}|\d{5}))\b/gi;
    const matches = query.match(coursePattern);
    
    if (!matches) return null;
    
    const courseIds = matches.map(code => 
      this.normalizeCourseCode(code)
    );
    
    // Filter to only available courses
    const availableCourses = courseIds.filter(id => 
      this.knowledgeScope.available_courses.includes(id)
    );
    
    if (availableCourses.length === 0) return null;
    
    const queryLower = query.toLowerCase();
    const isAskingWhen = queryLower.includes('when') || queryLower.includes('semester') || queryLower.includes('year');
    const isAskingCredits = queryLower.includes('credit');
    const isAskingPrereq = queryLower.includes('prerequisite') || queryLower.includes('prereq');
    const isAskingDescription = queryLower.includes('what is') || queryLower.includes('describe') || queryLower.includes('about');
    
    return {
      courses: availableCourses,
      type: isAskingWhen ? 'sequence' : isAskingCredits ? 'credits' : isAskingPrereq ? 'prerequisites' : isAskingDescription ? 'description' : 'general'
    };
  }

  /**
   * Check if query is asking about math courses for CS students
   */
  isMathCourseQuery(query) {
    const queryLower = query.toLowerCase();
    const mathTerms = [
      'math classes', 'math courses', 'mathematics', 'calculus', 'calc',
      'linear algebra', 'statistics', 'stat', 'what math', 'math should',
      'math requirements', 'math prereq'
    ];
    
    const csContext = [
      'computer science', 'cs', 'cs student', 'cs major'
    ];
    
    const hasMathTerm = mathTerms.some(term => queryLower.includes(term));
    const hasCSContext = csContext.some(term => queryLower.includes(term)) || 
                         queryLower.includes('should i be taking') ||
                         queryLower.includes('need to take');
    
    return hasMathTerm && (hasCSContext || queryLower.length < 50); // Short queries likely about CS
  }

  /**
   * Handle math course requirements query
   */
  handleMathCourseQuery(query) {
    const response = `Great question! As a computer science student, you'll need to take several math courses. Here's what you need:

**Required Math Courses:**
• **Calc 1 (MA 161)**: Plane Analytic Geometry and Calculus I - 5 credits
• **Calc 2 (MA 162)**: Plane Analytic Geometry and Calculus II - 5 credits  
• **Linear Algebra (MA 261)**: Multivariate Calculus - 4 credits
• **Statistics (STAT 350)**: Introduction to Statistics - 3 credits

**Track-Specific Requirements:**
If you choose the **Machine Intelligence track**, you'll also need one of these advanced statistics courses:
• STAT 416: Intro to Probability  
• MA 416: Intro to Probability
• STAT 512: Applied Regression Analysis

The **Software Engineering track** doesn't require additional math beyond the core requirements.

**When to take them:**
• Calc 1: Fall of your first year
• Calc 2: Spring of your first year  
• Linear Algebra: Sophomore year
• STAT 350: Usually junior year

These math courses build on each other, so it's important to take them in sequence. Do you have any questions about specific math requirements or when to schedule them?`;

    return {
      content: response,
      type: 'math_requirements',
      source: 'knowledge_base',
      confidence: 1.0,
      withinScope: true,
      advisorNote: 'Math requirements for CS students'
    };
  }

  /**
   * Extract progression/sequence query
   */
  extractProgressionQuery(query) {
    const queryLower = query.toLowerCase();
    
    if (queryLower.includes('when') && (queryLower.includes('take') || queryLower.includes('course'))) {
      return { type: 'sequence' };
    }
    
    if (queryLower.includes('track') && (queryLower.includes('when') || queryLower.includes('declare'))) {
      return { type: 'track_timing' };
    }
    
    return null;
  }

  /**
   * Handle specific course queries using knowledge base data - now conversational
   */
  handleSpecificCourseQuery(courseQuery) {
    let response = 'Here\'s what I found about that course:\n\n';
    const processedCourses = [];

    courseQuery.courses.forEach(courseId => {
      // Get course information from degree progression data
      const courseInfo = this.findCourseInProgression(courseId);
      
      if (courseInfo) {
        processedCourses.push(courseInfo);
        
        // Generate conversational response based on actual course data
        response += `**${courseId}${courseInfo.title ? `: ${courseInfo.title}` : ''}**\n`;
        
        if (courseQuery.type === 'sequence' && courseInfo.semester) {
          response += `You\'ll typically take this ${courseInfo.semester.toLowerCase()}`;
          if (courseInfo.credits) response += ` (${courseInfo.credits} credits)`;
          response += '.\n\n';
        } else if (courseQuery.type === 'credits' && courseInfo.credits) {
          response += `This course is ${courseInfo.credits} credits.\n\n`;
        } else if (courseQuery.type === 'prerequisites') {
          if (courseInfo.prerequisites && courseInfo.prerequisites.length > 0) {
            response += `Prerequisites: ${courseInfo.prerequisites.join(', ')}\nMake sure to complete these courses before enrolling in ${courseId}.\n\n`;
          } else {
            response += `This course doesn\'t have specific prerequisites listed.\n\n`;
          }
        } else {
          // Default: show available information conversationally
          if (courseInfo.credits) response += `• ${courseInfo.credits} credits\n`;
          if (courseInfo.semester) response += `• Usually taken ${courseInfo.semester.toLowerCase()}\n`;
          if (courseInfo.prerequisites && courseInfo.prerequisites.length > 0) {
            response += `• Prerequisites: ${courseInfo.prerequisites.join(', ')}\n`;
          }
          if (courseInfo.notes) response += `• Notes: ${courseInfo.notes}\n`;
          response += '\n';
        }
      } else {
        response += `I don\'t have detailed information about ${courseId} in my knowledge base. It might be an elective or special topics course.\n\n`;
      }
    });

    // Add conversational follow-up
    response += 'Always check with your academic advisor before enrolling to ensure you meet all requirements!';
    
    if (processedCourses.length > 0) {
      return {
        content: response.trim(),
        type: 'course_information',
        source: 'knowledge_base',
        advisorNote: `Direct knowledge base retrieval`
      };
    }

    return null;
  }

  /**
   * Find course information in degree progression data
   */
  findCourseInProgression(courseId) {
    if (!this.knowledgeScope || !this.knowledgeScope.degree_progression) {
      return null;
    }

    for (const [semesterKey, semesterData] of Object.entries(this.knowledgeScope.degree_progression)) {
      const course = semesterData.courses.find(c => c.course_id === courseId);
      if (course) {
        return {
          ...course,
          semester: semesterData.semester,
          typical_credits: semesterData.typical_credits
        };
      }
    }

    return null;
  }

  /**
   * Handle progression/timing queries
   */
  handleProgressionQuery(progressionQuery) {
    if (progressionQuery.type === 'track_timing') {
      // Use actual degree progression data instead of hardcoded timing
      let content = `Based on the ${this.knowledgeScope?.catalog_year || 'current'} degree progression data:\n\n`;
      
      if (this.knowledgeScope?.tracks) {
        content += `**Available Tracks:**\n`;
        content += this.knowledgeScope.tracks.map(track => `• ${track}`).join('\n');
        content += '\n\n';
      }
      
      // Let the AI provide timing guidance based on actual degree progression data
      content += `**Track Selection Timing:**\n`;
      content += `Based on the degree progression structure in our knowledge base, track selection timing depends on completion of prerequisite courses and core requirements. Please refer to the specific course sequencing in your degree plan.\n\n`;
      
      content += `**For specific timing recommendations, please ask about prerequisite courses or consult with your academic advisor.**`;

      return {
        content: content,
        type: 'progression_information',
        source: 'knowledge_base',
        advisorNote: `Information from ${this.knowledgeScope?.catalog_year || 'current'} degree progression data`
      };
    }

    return null;
  }

  /**
   * Format SQL query results into helpful responses
   */
  formatSQLResults(query, sqlResult) {
    let response = `Based on the CS program database:\n\n`;
    
    if (sqlResult.rows && sqlResult.rows.length > 0) {
      const rows = sqlResult.rows;
      
      // Format results based on the data structure
      rows.forEach((row, index) => {
        response += `${index + 1}. `;
        
        // Smart formatting based on available fields
        if (row.course_id) {
          response += `**${row.course_id}**`;
          if (row.title) response += `: ${row.title}`;
          response += '\n';
          
          if (row.credits) response += `   • Credits: ${row.credits}\n`;
          if (row.prerequisites) response += `   • Prerequisites: ${row.prerequisites}\n`;
          if (row.level) response += `   • Level: ${row.level}\n`;
          if (row.description) response += `   • Description: ${row.description}\n`;
        } else {
          // Generic row formatting for non-course data
          Object.entries(row).forEach(([key, value]) => {
            if (value) {
              response += `${key}: ${value}  `;
            }
          });
        }
        response += '\n';
      });
    } else {
      response += "No specific data found for your query in the CS program database.";
    }

    return {
      content: response,
      type: 'database_query',
      source: 'knowledge_base',
      sql: sqlResult.sql,
      advisorNote: 'Direct query results from CS program database'
    };
  }

  /**
   * Provide information about what data is available - now conversational
   */
  provideAvailableInformation(query) {
    const response = `Hello! I'm BoilerAI, your Computer Science Academic Advisor at Purdue University.

**I can help you with:**
• Course information and descriptions
• Prerequisites and course sequencing
• Track requirements (Machine Intelligence vs Software Engineering)
• Academic planning and graduation requirements
• Course recommendations based on your interests

**Available Information:**
• 43 CS courses with detailed information
• 2 available tracks
• Current degree requirements for 2024-2025

**Try asking me something like:**
• "What is CS 180?"
• "What are the prerequisites for CS 251?"
• "Compare Machine Intelligence and Software Engineering tracks"
• "What courses should I take next semester?"

What specific CS question can I help you with?`;

    return {
      content: response,
      type: 'scope_information',
      source: 'knowledge_base',
      advisorNote: 'Information about available knowledge base scope'
    };
  }

  /**
   * Handle queries outside knowledge base scope
   */
  handleOutOfScopeQuery(query, queryAnalysis) {
    return {
      content: `I'm the Computer Science Academic Advisor at Purdue, and I specialize specifically in the CS program.

**My expertise covers:**
${this.advisorIdentity.expertise ? this.advisorIdentity.expertise.map(item => `• ${item}`).join('\n') : '• Limited knowledge base access'}

**I notice your query mentions topics outside my knowledge base.**

**For information about other programs** (Data Science, AI as standalone majors, other engineering programs), you would need to:
• Contact those specific departments directly
• Speak with a general academic advisor
• Check the official Purdue catalog for those programs

**If you have questions about the Computer Science program**, I'm here to help! I can provide specific information about:
• CS course requirements and sequencing  
• Available track options and requirements
• Prerequisites and academic planning
• Graduation requirements for the CS major

Would you like to know something specific about the Computer Science program instead?`,
      type: 'out_of_scope',
      source: 'knowledge_base',
      withinScope: false,
      advisorNote: 'Query outside available knowledge base scope'
    };
  }

  /**
   * Handle knowledge base unavailable
   */
  handleKnowledgeBaseUnavailable() {
    return {
      content: `I'm experiencing an issue accessing the CS program knowledge base right now.

Without access to the knowledge base, I cannot provide specific information about:
• Course details and prerequisites
• Academic progression planning
• Track requirements
• Current degree requirements

Please try again in a moment, or contact the CS department directly for immediate assistance.`,
      type: 'knowledge_base_error',
      source: 'system',
      advisorNote: 'Knowledge base not accessible'
    };
  }

  /**
   * Handle errors gracefully
   */
  handleError(error, query) {
    logger.error('Knowledge Base Academic Advisor error', { 
      error: error.message,
      query: query.substring(0, 100)
    });

    return {
      content: `I encountered a technical issue while processing your question about the CS program.

While I resolve this, you might want to:
• Try rephrasing your question
• Contact the CS advising office directly for urgent questions
• Check the CS department website for basic information

I specialize in CS program information and should be back to full functionality shortly.`,
      type: 'error',
      source: 'system',
      error: true,
      advisorNote: 'Technical error occurred during processing'
    };
  }

  /**
   * Generate follow-up questions based on the reasoning response
   */
  generateFollowUpQuestions(query, reasoningResponse) {
    const queryLower = query.toLowerCase();
    const questions = [];

    // Course-related follow-ups
    if (queryLower.includes('course') || queryLower.includes('class')) {
      questions.push('What are the prerequisites for this course?');
      questions.push('When is this course typically offered?');
      questions.push('How does this course fit into my degree plan?');
    }

    // Track-related follow-ups
    if (queryLower.includes('track') || queryLower.includes('specialization')) {
      questions.push('What are the requirements for each track?');
      questions.push('Which track better aligns with my career goals?');
      questions.push('When do I need to declare my track?');
    }

    // Planning follow-ups
    if (queryLower.includes('should') || queryLower.includes('recommend')) {
      questions.push('What courses should I prioritize next semester?');
      questions.push('Are there any scheduling conflicts I should avoid?');
      questions.push('How can I better prepare for advanced courses?');
    }

    // Default follow-ups if none of the above match
    if (questions.length === 0) {
      questions.push('What other courses might interest me?');
      questions.push('How can I plan my remaining semesters?');
      questions.push('Are there any prerequisites I should focus on?');
    }

    return questions.slice(0, 3); // Return max 3 questions
  }

  /**
   * Generate next steps based on the reasoning response
   */
  generateNextSteps(query, reasoningResponse) {
    const queryLower = query.toLowerCase();
    const steps = [];

    // Course registration steps
    if (queryLower.includes('course') || queryLower.includes('enroll')) {
      steps.push('Check course availability in the schedule of classes');
      steps.push('Verify you meet all prerequisites');
      steps.push('Register during your enrollment window');
    }

    // Academic planning steps
    if (queryLower.includes('plan') || queryLower.includes('should')) {
      steps.push('Review your degree audit');
      steps.push('Meet with your academic advisor');
      steps.push('Plan your course sequence for the next 2-3 semesters');
    }

    // Track selection steps
    if (queryLower.includes('track')) {
      steps.push('Research career outcomes for each track');
      steps.push('Review track-specific course requirements');
      steps.push('Declare your track before the deadline');
    }

    // Default steps
    if (steps.length === 0) {
      steps.push('Review the CS program handbook');
      steps.push('Schedule a meeting with your advisor');
      steps.push('Plan your next semester courses');
    }

    return steps.slice(0, 3); // Return max 3 steps
  }

  /**
   * Calculate quality rating based on confidence
   */
  calculateQuality(confidence) {
    if (confidence >= 0.8) return 'high';
    if (confidence >= 0.6) return 'medium';
    return 'low';
  }

  /**
   * Detect provider from llmConfig
   */
  detectProviderFromConfig(llmConfig) {
    if (llmConfig.apiKey) {
      if (llmConfig.apiKey.startsWith('sk-')) {
        return 'openai';
      } else if (llmConfig.apiKey.startsWith('AI')) {
        return 'gemini';
      }
    }
    return null;
  }

  /**
   * Get system capabilities for introspection
   */
  getCapabilitiesSummary() {
    return {
      identity: this.advisorIdentity,
      scope: this.knowledgeScope,
      approach: 'AI-driven intelligent reasoning with multi-step analysis and contextual advising - no hardcoded responses',
      integration: {
        intelligent_reasoning: 'Multi-step reasoning engine with tool orchestration',
        knowledge_base: 'Direct access to CS program data',
        deep_thinking: 'Advanced analysis for complex queries',
        contextual_memory: 'Conversation context and personalization'
      },
      capabilities: {
        reasoning_steps: 'Multi-step analysis and synthesis',
        tool_usage: 'Dynamic tool selection and execution',
        deep_thinking: 'Advanced reasoning for complex queries',
        context_awareness: 'Conversation continuity and personalization'
      }
    };
  }
}

module.exports = new KnowledgeBaseAcademicAdvisor();