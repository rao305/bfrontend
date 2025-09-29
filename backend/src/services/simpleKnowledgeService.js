const fs = require('fs');
const path = require('path');
const { logger } = require('../utils/logger');
const performanceMonitor = require('./performanceMonitor');

/**
 * Simple Knowledge Base Service
 * 
 * A streamlined approach using direct NLP query processing and knowledge retrieval
 * without complex vector embeddings or RAG systems.
 */
class SimpleKnowledgeService {
  constructor() {
    this.dataDir = path.join(__dirname, '../../../packs/CS');
    this.knowledgeBase = null;
    this.advisorIdentity = {
      name: 'BoilerAI',
      title: 'AI Academic Assistant',
      department: 'Computer Science',
      institution: 'Purdue University'
    };
    
    this.initializeKnowledgeBase();
  }

  /**
   * Initialize knowledge base from structured data files
   */
  initializeKnowledgeBase() {
    try {
      logger.info('Initializing Simple Knowledge Base...');
      
      this.knowledgeBase = {
        courses: this.loadCourseData(),
        tracks: this.loadTrackData(),
        requirements: this.loadRequirements(),
        progression: this.loadProgressionData(),
        metadata: {
          lastUpdated: new Date().toISOString(),
          institution: 'Purdue University',
          department: 'Computer Science',
          catalog_year: '2024-2025'
        }
      };
      
      logger.info('Simple Knowledge Base initialized successfully', {
        courses: Object.keys(this.knowledgeBase.courses).length,
        tracks: this.knowledgeBase.tracks.length,
        requirements: Object.keys(this.knowledgeBase.requirements).length
      });
      
    } catch (error) {
      logger.error('Failed to initialize Simple Knowledge Base:', error);
      this.knowledgeBase = null;
    }
  }

  /**
   * Load course data from knowledge base files
   */
  loadCourseData() {
    try {
      const courses = {};
      const coursePagesDir = path.join(this.dataDir, 'docs/course_pages');
      
      if (fs.existsSync(coursePagesDir)) {
        const courseFiles = fs.readdirSync(coursePagesDir)
          .filter(file => file.endsWith('.md') && !file.startsWith('_'));
        
        courseFiles.forEach(file => {
          const courseId = file.replace('.md', '').toUpperCase();
          const content = fs.readFileSync(path.join(coursePagesDir, file), 'utf8');
          
          courses[courseId] = this.parseCourseContent(content, courseId);
        });
      }
      
      return courses;
    } catch (error) {
      logger.error('Failed to load course data:', error);
      return {};
    }
  }

  /**
   * Parse course content from markdown files (with YAML frontmatter support)
   */
  parseCourseContent(content, courseId) {
    const lines = content.split('\n');
    let title = '';
    let description = '';
    let credits = '';
    let prerequisites = [];
    let inFrontmatter = false;
    let frontmatterData = {};
    
    // Parse YAML frontmatter if present
    if (lines[0] && lines[0].trim() === '---') {
      inFrontmatter = true;
      let frontmatterEnd = -1;
      
      for (let i = 1; i < lines.length; i++) {
        if (lines[i].trim() === '---') {
          frontmatterEnd = i;
          break;
        }
        
        const line = lines[i].trim();
        if (line.includes(':')) {
          const [key, ...valueParts] = line.split(':');
          const value = valueParts.join(':').trim();
          frontmatterData[key.trim()] = value;
        }
      }
      
      // Extract data from frontmatter
      if (frontmatterData.title) title = frontmatterData.title;
      if (frontmatterData.credits) credits = frontmatterData.credits;
      
      // Continue parsing from after frontmatter
      if (frontmatterEnd > 0) {
        for (let i = frontmatterEnd + 1; i < lines.length; i++) {
          const line = lines[i].trim();
          
          // Look for prerequisites section
          if (line.toLowerCase().includes('prerequisite') && line.startsWith('##')) {
            // Found prerequisites header, look in next lines for content
            for (let j = i + 1; j < Math.min(i + 5, lines.length); j++) {
              const nextLine = lines[j];
              if (nextLine && nextLine.trim()) {
                // Stop if we hit the next section
                if (nextLine.startsWith('##') || nextLine.startsWith('---')) break;
                
                // Extract course codes from this line
                const prereqMatch = nextLine.match(/[A-Z]{2,4}\s?\d{3,5}/gi);
                if (prereqMatch && prerequisites.length === 0) {
                  prerequisites = prereqMatch.map(p => p.replace(/\s/g, '').toUpperCase());
                  break;
                }
              }
            }
          }
          
          // Collect description from content (skip headers)
          if (line.length > 20 && !line.startsWith('#') && !line.startsWith('##') && !line.startsWith('-')) {
            description += line + ' ';
            if (description.length > 300) break;
          }
        }
      }
    } else {
      // Fallback to original parsing for non-frontmatter files
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        
        if (line.startsWith('# ') && !title) {
          title = line.substring(2).trim();
        } else if (line.toLowerCase().includes('credit') && !credits) {
          const creditMatch = line.match(/(\d+)\s*credit/i);
          if (creditMatch) credits = creditMatch[1];
        } else if (line.toLowerCase().includes('prerequisite') && prerequisites.length === 0) {
          const prereqMatch = line.match(/CS\s?\d{3,5}/gi);
          if (prereqMatch) prerequisites = prereqMatch.map(p => p.replace(/\s/g, ''));
        }
        
        // Collect description from content
        if (line.length > 50 && !line.startsWith('#') && !line.startsWith('##')) {
          description += line + ' ';
          if (description.length > 200) break;
        }
      }
    }
    
    return {
      course_id: courseId,
      title: title || `${courseId} Course`,
      description: description.trim().substring(0, 300) + (description.length > 0 ? '...' : 'Course description available.'),
      credits: credits || '3',
      prerequisites: prerequisites,
      level: this.determineCourseLevel(courseId)
    };
  }

  /**
   * Determine course level from course ID
   */
  determineCourseLevel(courseId) {
    const number = parseInt(courseId.substring(2));
    if (number < 200) return 'Introductory';
    if (number < 300) return 'Foundational';
    if (number < 400) return 'Intermediate';
    if (number < 500) return 'Advanced';
    return 'Graduate';
  }

  /**
   * Normalize course codes to handle different formats (e.g., CS 252 -> CS25200)
   */
  normalizeCourseCode(courseCode) {
    // Remove spaces and convert to uppercase
    const normalized = courseCode.replace(/\s/g, '').toUpperCase();
    
    // Handle common course code patterns
    if (normalized.match(/^CS\d{3}$/)) {
      // Convert CS252 to CS25200 (3-digit to 5-digit format)
      const courseNumber = normalized.substring(2);
      return `CS${courseNumber}00`;
    }
    
    // Return as-is for already normalized codes or other formats
    return normalized;
  }

  /**
   * Load track data
   */
  loadTrackData() {
    try {
      const tracksPath = path.join(this.dataDir, 'tracks.json');
      if (fs.existsSync(tracksPath)) {
        const data = JSON.parse(fs.readFileSync(tracksPath, 'utf8'));
        return data.tracks || [];
      }
      return [];
    } catch (error) {
      logger.error('Failed to load track data:', error);
      return [];
    }
  }

  /**
   * Load degree requirements
   */
  loadRequirements() {
    try {
      const requirements = {};
      const progressionPath = path.join(this.dataDir, 'cs_degree_progression.json');
      
      if (fs.existsSync(progressionPath)) {
        const data = JSON.parse(fs.readFileSync(progressionPath, 'utf8'));
        requirements.core = data.core_requirements || {};
        requirements.tracks = data.track_definitions || {};
        requirements.general = data.degree_info || {};
      }
      
      return requirements;
    } catch (error) {
      logger.error('Failed to load requirements:', error);
      return {};
    }
  }

  /**
   * Load academic progression data
   */
  loadProgressionData() {
    try {
      const progressionPath = path.join(this.dataDir, 'cs_degree_progression.json');
      if (fs.existsSync(progressionPath)) {
        const data = JSON.parse(fs.readFileSync(progressionPath, 'utf8'));
        return data.academic_progression || {};
      }
      return {};
    } catch (error) {
      logger.error('Failed to load progression data:', error);
      return {};
    }
  }

  /**
   * Enhanced NLP Query Processing Pipeline
   * 
   * 1. Tokenization: Break query into meaningful tokens
   * 2. Intent Recognition: Classify what the user is asking
   * 3. Entity Extraction: Identify key terms (courses, tracks, etc.)
   * 4. Context Understanding: Understand the scope and requirements
   * 5. Response Generation: Generate contextually appropriate responses
   */
  async processQuery(query, userProfile = null) {
    const startTime = Date.now();
    let success = false;
    let intent = null;
    let entities = null;
    let normalizedCourses = [];
    let errorType = null;

    try {
      if (!this.knowledgeBase) {
        errorType = 'knowledge_base_unavailable';
        return this.createErrorResponse('Knowledge base not available');
      }

      logger.info('Processing query with Simple Knowledge Service', {
        queryLength: query.length,
        hasProfile: !!userProfile
      });

      // Step 1: Tokenization and Preprocessing
      const tokens = this.tokenizeQuery(query);
      
      // Step 2: Intent Recognition
      const intentResult = this.recognizeIntent(query, tokens);
      intent = intentResult.intent;
      
      // Step 3: Entity Extraction
      entities = this.extractEntities(query, tokens);
      normalizedCourses = entities.courses || [];
      
      // Step 4: Context Understanding
      const context = this.buildQueryContext(intentResult, entities, userProfile, query);
      
      // Step 5: Response Generation
      const response = this.generateResponse(context);
      
      success = response.success || true;
      return response;
      
    } catch (error) {
      logger.error('Simple Knowledge Service query processing error:', error);
      errorType = 'processing_error';
      success = false;
      return this.createErrorResponse(error.message);
    } finally {
      // Track performance metrics
      const responseTime = Date.now() - startTime;
      
      performanceMonitor.trackQuery({
        query,
        intent,
        responseTime,
        success,
        source: 'simple_knowledge_service',
        courseCodesFound: entities?.courses || [],
        normalizedCourses,
        intentConfidence: intent ? this.recognizeIntent(query, this.tokenizeQuery(query)).confidence : null,
        fallbackToRag: false,
        errorType
      });
    }
  }

  /**
   * Tokenization: Break query into meaningful tokens
   */
  tokenizeQuery(query) {
    // Simple tokenization with preprocessing
    const normalized = query.toLowerCase()
      .replace(/[^\w\s]/g, ' ')  // Remove punctuation
      .replace(/\s+/g, ' ')      // Normalize spaces
      .trim();
    
    const tokens = normalized.split(' ').filter(token => token.length > 0);
    
    // Extract course codes separately
    const courseCodes = query.match(/CS\s?\d{3,5}/gi) || [];
    
    return {
      words: tokens,
      courseCodes: courseCodes.map(code => code.replace(/\s/g, '').toUpperCase()),
      original: query,
      normalized: normalized
    };
  }

  /**
   * Intent Recognition: Classify what the user is asking
   */
  recognizeIntent(query, tokens) {
    const queryLower = query.toLowerCase();
    
    // Define intent patterns
    const intentPatterns = {
      course_info: ['what is', 'describe', 'tell me about', 'course', 'class'],
      prerequisites: ['prerequisite', 'prereq', 'requirement', 'need before', 'before taking'],
      scheduling: ['when', 'semester', 'year', 'schedule', 'take', 'timing'],
      credits: ['credit', 'hours', 'how many credits'],
      track_comparison: ['track', 'compare', 'difference', 'vs', 'versus', 'better'],
      requirements: ['requirement', 'need', 'must take', 'required', 'graduation'],
      recommendations: ['recommend', 'suggest', 'should take', 'advice', 'best'],
      planning: ['plan', 'timeline', 'graduation', 'path', 'sequence'],
      greeting: ['hi', 'hello', 'hey', 'good morning', 'good afternoon'],
      general: ['help', 'question', 'information', 'know']
    };
    
    let bestIntent = 'general';
    let maxScore = 0;
    
    for (const [intent, keywords] of Object.entries(intentPatterns)) {
      const score = keywords.reduce((sum, keyword) => {
        return sum + (queryLower.includes(keyword) ? 1 : 0);
      }, 0);
      
      if (score > maxScore) {
        maxScore = score;
        bestIntent = intent;
      }
    }
    
    return {
      intent: bestIntent,
      confidence: maxScore > 0 ? maxScore / intentPatterns[bestIntent].length : 0.1,
      patterns_matched: maxScore
    };
  }

  /**
   * Entity Extraction: Identify key terms (courses, tracks, etc.)
   */
  extractEntities(query, tokens) {
    const entities = {
      courses: [],
      tracks: [],
      semesters: [],
      years: [],
      general_terms: []
    };
    
    // Extract course codes with normalization
    entities.courses = tokens.courseCodes
      .map(code => this.normalizeCourseCode(code))
      .filter(code => this.knowledgeBase.courses.hasOwnProperty(code));
    
    // Extract track mentions
    const trackNames = this.knowledgeBase.tracks.map(t => t.name?.toLowerCase() || '');
    tokens.words.forEach(word => {
      trackNames.forEach((trackName, index) => {
        if (trackName.includes(word) && !entities.tracks.includes(this.knowledgeBase.tracks[index].id)) {
          entities.tracks.push(this.knowledgeBase.tracks[index].id);
        }
      });
    });
    
    // Extract semesters and years
    const semesters = ['fall', 'spring', 'summer'];
    const currentYear = new Date().getFullYear();
    const years = [currentYear, currentYear + 1, currentYear + 2, currentYear + 3];
    
    tokens.words.forEach(word => {
      if (semesters.includes(word)) entities.semesters.push(word);
      const yearNum = parseInt(word);
      if (years.includes(yearNum)) entities.years.push(yearNum);
    });
    
    // Extract general academic terms
    const academicTerms = ['credit', 'gpa', 'grade', 'major', 'minor', 'degree', 'graduation', 'prerequisite'];
    entities.general_terms = tokens.words.filter(word => academicTerms.includes(word));
    
    return entities;
  }

  /**
   * Context Understanding: Build comprehensive query context
   */
  buildQueryContext(intent, entities, userProfile, originalQuery = '') {
    return {
      intent: intent.intent,
      confidence: intent.confidence,
      entities: entities,
      userProfile: userProfile,
      originalQuery: originalQuery,
      scope: this.determineScope(intent, entities),
      complexity: this.assessComplexity(intent, entities),
      knowledgeAvailable: this.checkKnowledgeAvailability(entities)
    };
  }

  /**
   * Determine query scope
   */
  determineScope(intent, entities) {
    if (entities.courses.length > 0) return 'course_specific';
    if (entities.tracks.length > 0) return 'track_specific';
    if (intent.intent === 'requirements') return 'program_requirements';
    if (intent.intent === 'planning') return 'academic_planning';
    return 'general_information';
  }

  /**
   * Assess query complexity
   */
  assessComplexity(intent, entities) {
    let complexity = 0;
    
    complexity += entities.courses.length * 0.2;
    complexity += entities.tracks.length * 0.3;
    complexity += intent.confidence * 0.3;
    
    if (intent.intent === 'planning' || intent.intent === 'track_comparison') complexity += 0.3;
    if (entities.general_terms.length > 2) complexity += 0.2;
    
    return Math.min(complexity, 1.0);
  }

  /**
   * Check knowledge availability for query
   */
  checkKnowledgeAvailability(entities) {
    const availability = {
      courses: entities.courses.every(code => this.knowledgeBase.courses.hasOwnProperty(code)),
      tracks: entities.tracks.every(id => this.knowledgeBase.tracks.some(t => t.id === id)),
      overall: true
    };
    
    availability.overall = availability.courses && availability.tracks;
    return availability;
  }

  /**
   * Generate Response: Create contextually appropriate responses
   */
  generateResponse(context) {
    const { intent, entities, userProfile, knowledgeAvailable } = context;
    
    // Handle greetings
    if (intent === 'greeting') {
      return this.generateGreetingResponse();
    }
    
    // Handle knowledge unavailability
    if (!knowledgeAvailable.overall) {
      return this.generateUnavailableResponse(entities);
    }
    
    // Route to specific response generators
    switch (intent) {
      case 'course_info':
        return this.generateCourseInfoResponse(entities.courses);
      case 'prerequisites':
        return this.generatePrerequisiteResponse(entities.courses);
      case 'scheduling':
        return this.generateSchedulingResponse(entities, userProfile);
      case 'credits':
        return this.generateCreditsResponse(entities.courses);
      case 'track_comparison':
        return this.generateTrackComparisonResponse(entities.tracks);
      case 'requirements':
        return this.generateRequirementsResponse(entities.tracks);
      case 'recommendations':
        return this.generateRecommendationsResponse(userProfile, entities);
      case 'planning':
        return this.generatePlanningResponse(userProfile, entities);
      default:
        return this.generateGeneralResponse(entities, context.originalQuery);
    }
  }

  /**
   * Generate greeting response
   */
  generateGreetingResponse() {
    const greetings = [
      `Hi! I'm ${this.advisorIdentity.name}, your CS Academic Advisor at Purdue. How can I help you today?`,
      `Hello! I'm here to help with Computer Science questions. What would you like to know?`,
      `Greetings! I'm your CS academic advisor. Ask me about courses, tracks, or degree requirements.`,
      `Hi there! I'm BoilerAI, your CS assistant. What CS questions do you have for me?`
    ];
    
    const greeting = greetings[Math.floor(Math.random() * greetings.length)];
    
    return {
      success: true,
      data: {
        content: greeting,
        type: 'greeting',
        source: 'simple_knowledge_service',
        advisorNote: 'Conversational greeting from CS Academic Advisor'
      }
    };
  }

  /**
   * Generate course information response
   */
  generateCourseInfoResponse(courses) {
    if (courses.length === 0) {
      return this.generateGeneralResponse({});
    }
    
    let response = `Here's information about the CS course${courses.length > 1 ? 's' : ''} you asked about:\n\n`;
    
    courses.forEach(courseId => {
      const course = this.knowledgeBase.courses[courseId];
      if (course) {
        response += `**${courseId}: ${course.title}**\n`;
        response += `• Credits: ${course.credits}\n`;
        response += `• Level: ${course.level}\n`;
        if (course.prerequisites.length > 0) {
          response += `• Prerequisites: ${course.prerequisites.join(', ')}\n`;
        }
        response += `• Description: ${course.description}\n\n`;
      }
    });
    
    response += `Need more specific information about any of these courses? Just ask!`;
    
    return {
      success: true,
      data: {
        content: response,
        type: 'course_information',
        source: 'simple_knowledge_service',
        courses: courses,
        advisorNote: `Course information provided by ${this.advisorIdentity.name}`
      }
    };
  }

  /**
   * Generate prerequisite response
   */
  generatePrerequisiteResponse(courses) {
    if (courses.length === 0) {
      return this.generateGeneralResponse({});
    }
    
    let response = `Here are the prerequisites for the course${courses.length > 1 ? 's' : ''} you asked about:\n\n`;
    
    courses.forEach(courseId => {
      const course = this.knowledgeBase.courses[courseId];
      if (course) {
        // Course data loaded
        response += `**${courseId}: ${course.title}**\n`;
        if (course.prerequisites && course.prerequisites.length > 0) {
          response += `Prerequisites: ${course.prerequisites.join(', ')}\n`;
          // Add additional context about prerequisites
          response += `Make sure to complete these courses before enrolling in ${courseId}.\n\n`;
        } else {
          response += `No specific prerequisites listed for this course.\n\n`;
        }
      }
    });
    
    response += `Always check with your academic advisor before enrolling to ensure you meet all requirements!`;
    
    return {
      success: true,
      data: {
        content: response,
        type: 'prerequisite_information',
        source: 'simple_knowledge_service',
        courses: courses,
        advisorNote: `Prerequisite information from ${this.advisorIdentity.name}`
      }
    };
  }

  /**
   * Generate credits response for course credit inquiries
   */
  generateCreditsResponse(courses) {
    if (courses.length === 0) {
      return {
        success: true,
        data: {
          content: "I need a specific course code to tell you about credits. Try asking something like 'How many credits is CS 180?' or 'What are the credits for CS 252?'",
          type: 'credits_inquiry_help',
          source: 'simple_knowledge_service',
          advisorNote: 'Credits inquiry requires course specification'
        }
      };
    }
    
    let response = `Here are the credit hours for the course${courses.length > 1 ? 's' : ''} you asked about:\n\n`;
    
    courses.forEach(courseId => {
      const course = this.knowledgeBase.courses[courseId];
      if (course) {
        response += `**${courseId}: ${course.title}**\n`;
        response += `Credits: ${course.credits} credit hours\n`;
        response += `Level: ${course.level}\n\n`;
      }
    });
    
    if (courses.length === 1) {
      response += `This course is worth ${this.knowledgeBase.courses[courses[0]].credits} credits towards your CS degree.`;
    } else {
      const totalCredits = courses.reduce((sum, courseId) => {
        const course = this.knowledgeBase.courses[courseId];
        return sum + (course ? parseInt(course.credits) || 0 : 0);
      }, 0);
      response += `Total credits for these courses: ${totalCredits} credit hours.`;
    }
    
    return {
      success: true,
      data: {
        content: response,
        type: 'credits_information',
        source: 'simple_knowledge_service',
        courses: courses,
        advisorNote: `Credit information provided by ${this.advisorIdentity.name}`
      }
    };
  }

  /**
   * Generate contextual response based on query analysis
   */
  generateGeneralResponse(entities, originalQuery = '') {
    const queryLower = originalQuery.toLowerCase();
    
    // Check if user is asking about the program itself
    if (queryLower.includes('computer science program') || queryLower.includes('cs program') || 
        queryLower.includes('purdue university') || queryLower.includes('purdue cs')) {
      return this.generateProgramOverviewResponse();
    }
    
    // Check if user is asking about capabilities
    if (queryLower.includes('what can you do') || queryLower.includes('what are you') || 
        queryLower.includes('so wat are you') || queryLower.includes('help me')) {
      return this.generateCapabilitiesResponse();
    }
    
    // Check if user is asking about tracks/specializations
    if (queryLower.includes('track') || queryLower.includes('specialization') || 
        queryLower.includes('machine intelligence') || queryLower.includes('software engineering')) {
      return this.generateTrackOverviewResponse();
    }
    
    // Default fallback with better context
    return this.generateDefaultHelpResponse(entities);
  }
  
  /**
   * Generate response about the CS program at Purdue
   */
  generateProgramOverviewResponse() {
    let response = `The **Computer Science program at Purdue University** is highly regarded! Here's what I know about it:\n\n`;
    
    response += `**Program Structure:**\n`;
    response += `• Bachelor of Science in Computer Science\n`;
    response += `• Located in the College of Science\n`;
    response += `• ${Object.keys(this.knowledgeBase.courses).length} CS courses available\n`;
    response += `• Two specialized tracks to choose from\n\n`;
    
    response += `**Available Tracks:**\n`;
    this.knowledgeBase.tracks.forEach(track => {
      response += `• **${track.name}**: ${track.description || 'Specialized curriculum'}\n`;
    });
    response += `\n`;
    
    response += `**Program Highlights:**\n`;
    response += `• Strong foundational courses (CS 18000, CS 18200, CS 25000)\n`;
    response += `• Flexible elective options\n`;
    response += `• Research opportunities\n`;
    response += `• Industry connections\n\n`;
    
    response += `Want to know more about specific courses, track requirements, or have other questions about the program?`;
    
    return {
      success: true,
      data: {
        content: response,
        type: 'program_overview',
        source: 'simple_knowledge_service',
        advisorNote: 'CS program overview from BoilerAI'
      }
    };
  }
  
  /**
   * Generate response about advisor capabilities
   */
  generateCapabilitiesResponse() {
    let response = `I'm **${this.advisorIdentity.name}**, your Computer Science Academic Advisor at Purdue University!\n\n`;
    
    response += `**I can help you with:**\n`;
    response += `• Course information and descriptions\n`;
    response += `• Prerequisites and course sequencing\n`;
    response += `• Track requirements (Machine Intelligence vs Software Engineering)\n`;
    response += `• Academic planning and graduation requirements\n`;
    response += `• Course recommendations based on your interests\n\n`;
    
    response += `**Available Information:**\n`;
    response += `• ${Object.keys(this.knowledgeBase.courses).length} CS courses with detailed information\n`;
    response += `• ${this.knowledgeBase.tracks.length} available tracks\n`;
    response += `• Current degree requirements for ${this.knowledgeBase.metadata.catalog_year}\n\n`;
    
    response += `**Try asking me something like:**\n`;
    response += `• "What is CS 180?"\n`;
    response += `• "What are the prerequisites for CS 251?"\n`;
    response += `• "Compare Machine Intelligence and Software Engineering tracks"\n`;
    response += `• "What courses should I take next semester?"\n\n`;
    
    response += `What specific CS question can I help you with?`;
    
    return {
      success: true,
      data: {
        content: response,
        type: 'advisor_capabilities',
        source: 'simple_knowledge_service',
        advisorNote: 'Capabilities overview from BoilerAI'
      }
    };
  }
  
  /**
   * Generate response about available tracks
   */
  generateTrackOverviewResponse() {
    let response = `Here are the **CS tracks available** at Purdue:\n\n`;
    
    this.knowledgeBase.tracks.forEach((track, index) => {
      response += `**${index + 1}. ${track.name}**\n`;
      if (track.description) {
        response += `${track.description}\n`;
      }
      if (track.focus_areas && track.focus_areas.length > 0) {
        response += `Focus areas: ${track.focus_areas.join(', ')}\n`;
      }
      response += `\n`;
    });
    
    response += `Each track has specific course requirements and electives. Would you like to know more about a particular track or compare them?`;
    
    return {
      success: true,
      data: {
        content: response,
        type: 'track_overview',
        source: 'simple_knowledge_service',
        advisorNote: 'Track overview from BoilerAI'
      }
    };
  }
  
  /**
   * Generate default help response
   */
  generateDefaultHelpResponse(entities) {
    let response = `I'm ${this.advisorIdentity.name}, your Computer Science Academic Advisor at Purdue University.\n\n`;
    
    response += `**I can help you with:**\n`;
    response += `• Course information and descriptions\n`;
    response += `• Prerequisites and course sequencing\n`;
    response += `• Track requirements (Machine Intelligence vs Software Engineering)\n`;
    response += `• Academic planning and graduation requirements\n`;
    response += `• Course recommendations based on your interests\n\n`;
    
    response += `**Available Information:**\n`;
    response += `• ${Object.keys(this.knowledgeBase.courses).length} CS courses with detailed information\n`;
    response += `• ${this.knowledgeBase.tracks.length} available tracks\n`;
    response += `• Current degree requirements for ${this.knowledgeBase.metadata.catalog_year}\n\n`;
    
    response += `**Try asking me something like:**\n`;
    response += `• "What is CS 180?"\n`;
    response += `• "What are the prerequisites for CS 251?"\n`;
    response += `• "Compare Machine Intelligence and Software Engineering tracks"\n`;
    response += `• "What courses should I take next semester?"\n\n`;
    
    response += `What specific CS question can I help you with?`;
    
    return {
      success: true,
      data: {
        content: response,
        type: 'general_information',
        source: 'simple_knowledge_service',
        advisorNote: `General guidance from ${this.advisorIdentity.name}`
      }
    };
  }

  /**
   * Generate error response
   */
  createErrorResponse(message) {
    return {
      success: false,
      error: message,
      data: {
        content: `I encountered an issue: ${message}. Please try rephrasing your question or contact the CS department directly.`,
        type: 'error',
        source: 'simple_knowledge_service',
        advisorNote: 'Error occurred during processing'
      }
    };
  }

  /**
   * Get service capabilities
   */
  getCapabilities() {
    return {
      service: 'Simple Knowledge Service',
      approach: 'Direct NLP query processing with structured knowledge retrieval',
      features: [
        'Enhanced tokenization and intent recognition',
        'Entity extraction for courses, tracks, and academic terms',
        'Context-aware response generation',
        'Direct knowledge base access without vector embeddings',
        'Personalized academic advising'
      ],
      knowledge_base: {
        courses: Object.keys(this.knowledgeBase?.courses || {}).length,
        tracks: this.knowledgeBase?.tracks?.length || 0,
        institution: this.knowledgeBase?.metadata?.institution,
        catalog_year: this.knowledgeBase?.metadata?.catalog_year
      }
    };
  }

  /**
   * Health check
   */
  healthCheck() {
    return {
      status: this.knowledgeBase ? 'healthy' : 'degraded',
      knowledge_base_loaded: !!this.knowledgeBase,
      courses_available: Object.keys(this.knowledgeBase?.courses || {}).length,
      tracks_available: this.knowledgeBase?.tracks?.length || 0,
      last_updated: this.knowledgeBase?.metadata?.lastUpdated
    };
  }
}

module.exports = new SimpleKnowledgeService();