const { logger } = require('../utils/logger');

/**
 * Enhanced NLP Processor for Academic Query Analysis
 * 
 * Provides sophisticated natural language processing for educational queries
 * with advanced intent recognition, entity extraction, and semantic analysis.
 */
class EnhancedNLPProcessor {
  constructor() {
    // Academic domain vocabulary
    this.academicVocabulary = {
      courses: ['course', 'class', 'subject', 'module', 'unit'],
      prerequisites: ['prerequisite', 'prereq', 'requirement', 'needed', 'required', 'before'],
      timing: ['when', 'semester', 'year', 'schedule', 'timing', 'offered'],
      difficulty: ['hard', 'easy', 'difficult', 'challenging', 'tough', 'simple'],
      planning: ['plan', 'path', 'timeline', 'sequence', 'progression', 'roadmap'],
      comparison: ['compare', 'vs', 'versus', 'difference', 'better', 'best'],
      recommendations: ['recommend', 'suggest', 'advise', 'should', 'best choice'],
      tracks: ['track', 'specialization', 'concentration', 'major', 'minor'],
      graduation: ['graduate', 'degree', 'diploma', 'finish', 'complete'],
      grading: ['grade', 'gpa', 'credit', 'hours', 'points', 'score']
    };

    // Intent classification patterns
    this.intentPatterns = {
      greeting: {
        patterns: [/^(hi|hello|hey|good\s+(morning|afternoon|evening))[\s!]*$/i],
        keywords: ['hi', 'hello', 'hey', 'greetings', 'good morning', 'good afternoon', 'good evening'],
        weight: 1.0
      },
      course_inquiry: {
        patterns: [/what\s+is\s+(cs\s?\d+)/i, /(tell\s+me\s+about|describe)\s+(cs\s?\d+)/i],
        keywords: ['what is', 'tell me about', 'describe', 'explain', 'course', 'class'],
        weight: 0.8
      },
      prerequisites: {
        patterns: [/prerequisite.*for/i, /need.*before.*taking/i, /required.*for/i],
        keywords: ['prerequisite', 'prereq', 'requirement', 'need before', 'required for'],
        weight: 0.9
      },
      scheduling: {
        patterns: [/when.*offered/i, /what\s+semester/i, /schedule.*for/i],
        keywords: ['when', 'semester', 'schedule', 'offered', 'available', 'timing'],
        weight: 0.7
      },
      track_comparison: {
        patterns: [/compare.*track/i, /(mi|machine.*intelligence)\s+(vs|versus)\s+(se|software.*engineering)/i],
        keywords: ['compare', 'track', 'vs', 'versus', 'difference', 'better', 'machine intelligence', 'software engineering'],
        weight: 0.8
      },
      planning: {
        patterns: [/graduation.*plan/i, /course.*sequence/i, /academic.*path/i],
        keywords: ['plan', 'timeline', 'path', 'sequence', 'graduation', 'roadmap'],
        weight: 0.7
      },
      recommendations: {
        patterns: [/what.*should.*take/i, /recommend.*course/i, /suggest.*class/i],
        keywords: ['recommend', 'suggest', 'should take', 'advice', 'best choice'],
        weight: 0.8
      },
      credits: {
        patterns: [/how\s+many\s+credits/i, /credit.*hours/i, /\d+.*credit/i],
        keywords: ['credits', 'hours', 'credit hours', 'how many'],
        weight: 0.9
      }
    };

    // Academic entities patterns
    this.entityPatterns = {
      course_codes: /\b(CS\s?\d{3,5})\b/gi,
      track_names: /(machine\s+intelligence|software\s+engineering|computer\s+graphics|systems\s+programming|mi\s+track|se\s+track)/gi,
      semesters: /(fall|spring|summer)\s+(\d{4}|\d{2})/gi,
      years: /\b(20\d{2}|freshman|sophomore|junior|senior)\b/gi,
      gpa_mentions: /\b(\d+\.\d+)\s+(gpa|grade)/gi,
      credit_hours: /\b(\d+)\s+(credit|hour)s?\b/gi
    };

    // Sentiment analysis patterns
    this.sentimentPatterns = {
      positive: ['good', 'great', 'excellent', 'best', 'love', 'like', 'enjoy', 'easy', 'helpful'],
      negative: ['bad', 'terrible', 'worst', 'hate', 'difficult', 'hard', 'challenging', 'confusing'],
      neutral: ['okay', 'fine', 'alright', 'average', 'normal', 'standard']
    };
  }

  /**
   * Main NLP processing pipeline
   */
  async processQuery(query, context = {}) {
    try {
      logger.info('Enhanced NLP processing started', { queryLength: query.length });

      const startTime = Date.now();
      
      // Step 1: Preprocessing and tokenization
      const tokens = this.tokenize(query);
      
      // Step 2: Advanced intent recognition
      const intent = await this.recognizeIntent(query, tokens);
      
      // Step 3: Comprehensive entity extraction
      const entities = this.extractEntities(query, tokens);
      
      // Step 4: Semantic analysis
      const semantics = this.analyzeSematics(query, tokens, intent);
      
      // Step 5: Context integration
      const contextualAnalysis = this.integrateContext(intent, entities, semantics, context);
      
      // Step 6: Query complexity assessment
      const complexity = this.assessComplexity(query, intent, entities, semantics);
      
      const processingTime = Date.now() - startTime;
      
      const result = {
        tokens,
        intent,
        entities,
        semantics,
        contextualAnalysis,
        complexity,
        metadata: {
          processingTime: `${processingTime}ms`,
          confidence: this.calculateOverallConfidence(intent, entities, semantics),
          queryType: this.classifyQueryType(intent, entities),
          responseStrategy: this.determineResponseStrategy(intent, entities, complexity)
        }
      };

      logger.info('Enhanced NLP processing completed', {
        processingTime,
        intent: intent.primary,
        confidence: result.metadata.confidence
      });

      return result;

    } catch (error) {
      logger.error('Enhanced NLP processing error:', error);
      return this.createFailsafeResult(query);
    }
  }

  /**
   * Advanced tokenization with academic context
   */
  tokenize(query) {
    // Normalize the query
    const normalized = query.toLowerCase()
      .replace(/[^\w\s]/g, ' ')  // Remove punctuation except hyphens in course codes
      .replace(/\s+/g, ' ')      // Normalize whitespace
      .trim();

    // Basic tokenization
    const words = normalized.split(' ').filter(word => word.length > 0);
    
    // Extract special tokens
    const courseMatches = query.match(this.entityPatterns.course_codes) || [];
    const courseCodes = courseMatches.map(code => code.replace(/\s/g, '').toUpperCase());
    
    // N-gram generation (bigrams and trigrams)
    const bigrams = [];
    const trigrams = [];
    
    for (let i = 0; i < words.length - 1; i++) {
      bigrams.push(`${words[i]} ${words[i + 1]}`);
      if (i < words.length - 2) {
        trigrams.push(`${words[i]} ${words[i + 1]} ${words[i + 2]}`);
      }
    }

    // Academic term identification
    const academicTerms = this.identifyAcademicTerms(words);
    
    return {
      original: query,
      normalized,
      words,
      courseCodes,
      bigrams,
      trigrams,
      academicTerms,
      wordCount: words.length,
      hasCourseCodes: courseCodes.length > 0,
      hasAcademicTerms: academicTerms.length > 0
    };
  }

  /**
   * Identify academic terms in tokens
   */
  identifyAcademicTerms(words) {
    const academicTerms = [];
    
    for (const [category, terms] of Object.entries(this.academicVocabulary)) {
      const matchedTerms = words.filter(word => terms.includes(word));
      if (matchedTerms.length > 0) {
        academicTerms.push({
          category,
          terms: matchedTerms,
          count: matchedTerms.length
        });
      }
    }
    
    return academicTerms;
  }

  /**
   * Advanced intent recognition with multiple techniques
   */
  async recognizeIntent(query, tokens) {
    const intents = {};
    
    // Pattern-based recognition
    for (const [intentName, config] of Object.entries(this.intentPatterns)) {
      let score = 0;
      
      // Check regex patterns
      for (const pattern of config.patterns) {
        if (pattern.test(query)) {
          score += config.weight;
        }
      }
      
      // Check keyword matches
      const keywordMatches = config.keywords.filter(keyword => 
        query.toLowerCase().includes(keyword)
      ).length;
      
      score += (keywordMatches / config.keywords.length) * config.weight * 0.5;
      
      if (score > 0) {
        intents[intentName] = {
          score,
          confidence: Math.min(score, 1.0),
          matchedPatterns: config.patterns.filter(p => p.test(query)).length,
          matchedKeywords: keywordMatches
        };
      }
    }

    // Multi-intent detection
    const sortedIntents = Object.entries(intents)
      .sort(([,a], [,b]) => b.score - a.score);
    
    const primary = sortedIntents.length > 0 ? sortedIntents[0][0] : 'general';
    const secondary = sortedIntents.length > 1 ? sortedIntents[1][0] : null;
    
    // Intent confidence scoring
    const primaryConfidence = sortedIntents.length > 0 ? sortedIntents[0][1].confidence : 0.1;
    const isAmbiguous = sortedIntents.length > 1 && 
      (sortedIntents[0][1].score - sortedIntents[1][1].score) < 0.2;

    return {
      primary,
      secondary,
      confidence: primaryConfidence,
      isAmbiguous,
      allIntents: intents,
      intentCount: Object.keys(intents).length
    };
  }

  /**
   * Comprehensive entity extraction
   */
  extractEntities(query, tokens) {
    const entities = {
      courses: [],
      tracks: [],
      semesters: [],
      years: [],
      credits: [],
      gpa: [],
      academic_terms: [],
      numbers: [],
      temporal_expressions: []
    };

    // Extract course codes
    entities.courses = tokens.courseCodes;

    // Extract track names
    const trackMatches = query.match(this.entityPatterns.track_names) || [];
    entities.tracks = trackMatches.map(track => track.toLowerCase().trim());

    // Extract semesters
    const semesterMatches = query.match(this.entityPatterns.semesters) || [];
    entities.semesters = semesterMatches.map(sem => sem.toLowerCase().trim());

    // Extract years
    const yearMatches = query.match(this.entityPatterns.years) || [];
    entities.years = yearMatches.map(year => year.trim());

    // Extract credit mentions
    const creditMatches = query.match(this.entityPatterns.credit_hours) || [];
    entities.credits = creditMatches.map(credit => {
      const match = credit.match(/(\d+)/);
      return match ? parseInt(match[1]) : null;
    }).filter(c => c !== null);

    // Extract GPA mentions
    const gpaMatches = query.match(this.entityPatterns.gpa_mentions) || [];
    entities.gpa = gpaMatches.map(gpa => {
      const match = gpa.match(/(\d+\.\d+)/);
      return match ? parseFloat(match[1]) : null;
    }).filter(g => g !== null);

    // Extract numbers
    const numberMatches = query.match(/\b\d+\b/g) || [];
    entities.numbers = numberMatches.map(n => parseInt(n));

    // Extract academic terms from tokenization
    entities.academic_terms = tokens.academicTerms;

    // Extract temporal expressions
    const temporalWords = ['next', 'this', 'current', 'upcoming', 'previous', 'last'];
    entities.temporal_expressions = tokens.words.filter(word => temporalWords.includes(word));

    return entities;
  }

  /**
   * Semantic analysis of query
   */
  analyzeSematics(query, tokens, intent) {
    // Sentiment analysis
    const sentiment = this.analyzeSentiment(tokens.words);
    
    // Question type detection
    const questionType = this.detectQuestionType(query);
    
    // Urgency detection
    const urgency = this.detectUrgency(query, tokens.words);
    
    // Specificity assessment
    const specificity = this.assessSpecificity(tokens, intent);
    
    // Domain relevance
    const domainRelevance = this.assessDomainRelevance(tokens);

    return {
      sentiment,
      questionType,
      urgency,
      specificity,
      domainRelevance,
      semanticComplexity: this.calculateSemanticComplexity(tokens, intent)
    };
  }

  /**
   * Sentiment analysis
   */
  analyzeSentiment(words) {
    let positiveScore = 0;
    let negativeScore = 0;
    let neutralScore = 0;

    words.forEach(word => {
      if (this.sentimentPatterns.positive.includes(word)) positiveScore++;
      if (this.sentimentPatterns.negative.includes(word)) negativeScore++;
      if (this.sentimentPatterns.neutral.includes(word)) neutralScore++;
    });

    const totalSentiment = positiveScore + negativeScore + neutralScore;
    
    if (totalSentiment === 0) return { type: 'neutral', confidence: 0.5 };
    
    if (positiveScore > negativeScore && positiveScore > neutralScore) {
      return { type: 'positive', confidence: positiveScore / totalSentiment };
    } else if (negativeScore > positiveScore && negativeScore > neutralScore) {
      return { type: 'negative', confidence: negativeScore / totalSentiment };
    } else {
      return { type: 'neutral', confidence: neutralScore / totalSentiment };
    }
  }

  /**
   * Detect question type
   */
  detectQuestionType(query) {
    const questionStarters = {
      what: /^what\s+/i,
      how: /^how\s+/i,
      when: /^when\s+/i,
      where: /^where\s+/i,
      why: /^why\s+/i,
      which: /^which\s+/i,
      who: /^who\s+/i,
      can: /^can\s+/i,
      should: /^should\s+/i,
      is: /^is\s+/i,
      are: /^are\s+/i
    };

    for (const [type, pattern] of Object.entries(questionStarters)) {
      if (pattern.test(query)) {
        return { type, confidence: 0.8 };
      }
    }

    return { type: 'statement', confidence: 0.6 };
  }

  /**
   * Detect urgency in query
   */
  detectUrgency(query, words) {
    const urgencyWords = ['urgent', 'asap', 'immediately', 'quickly', 'soon', 'deadline', 'due'];
    const urgentPhrases = ['need to know', 'have to', 'must take', 'deadline approaching'];
    
    let urgencyScore = 0;
    
    words.forEach(word => {
      if (urgencyWords.includes(word)) urgencyScore += 0.3;
    });
    
    urgentPhrases.forEach(phrase => {
      if (query.toLowerCase().includes(phrase)) urgencyScore += 0.5;
    });

    if (urgencyScore > 0.7) return { level: 'high', score: urgencyScore };
    if (urgencyScore > 0.3) return { level: 'medium', score: urgencyScore };
    return { level: 'low', score: urgencyScore };
  }

  /**
   * Assess query specificity
   */
  assessSpecificity(tokens, intent) {
    let specificityScore = 0;
    
    // Course codes increase specificity
    specificityScore += tokens.courseCodes.length * 0.3;
    
    // Specific academic terms increase specificity
    specificityScore += tokens.academicTerms.length * 0.1;
    
    // Intent clarity affects specificity
    specificityScore += intent.confidence * 0.3;
    
    // Word count (more specific queries tend to be longer)
    if (tokens.wordCount > 5) specificityScore += 0.2;
    if (tokens.wordCount > 10) specificityScore += 0.1;

    return Math.min(specificityScore, 1.0);
  }

  /**
   * Assess domain relevance to computer science
   */
  assessDomainRelevance(tokens) {
    const csTerms = ['computer', 'science', 'programming', 'coding', 'algorithm', 'data', 'structure', 'software', 'engineering'];
    let relevanceScore = 0;
    
    // Course codes are highly relevant
    if (tokens.courseCodes.length > 0) relevanceScore += 0.5;
    
    // CS-specific terms
    const csMatches = tokens.words.filter(word => csTerms.includes(word)).length;
    relevanceScore += (csMatches / tokens.words.length) * 0.4;
    
    // Academic terms are relevant
    if (tokens.academicTerms.length > 0) relevanceScore += 0.3;

    return Math.min(relevanceScore, 1.0);
  }

  /**
   * Calculate semantic complexity
   */
  calculateSemanticComplexity(tokens, intent) {
    let complexity = 0;
    
    complexity += tokens.wordCount * 0.02;  // Length factor
    complexity += tokens.bigrams.length * 0.01;  // Phrase complexity
    complexity += intent.intentCount * 0.1;  // Multi-intent complexity
    complexity += tokens.academicTerms.length * 0.05;  // Domain complexity
    
    return Math.min(complexity, 1.0);
  }

  /**
   * Integrate context with analysis
   */
  integrateContext(intent, entities, semantics, context) {
    const userProfile = context.userProfile || {};
    const conversationHistory = context.conversationHistory || [];
    
    return {
      userRelevance: this.assessUserRelevance(entities, userProfile),
      contextualHints: this.extractContextualHints(conversationHistory),
      personalizationOpportunities: this.identifyPersonalizationOpportunities(intent, entities, userProfile),
      followUpPotential: this.assessFollowUpPotential(intent, entities, semantics)
    };
  }

  /**
   * Assess user relevance based on profile
   */
  assessUserRelevance(entities, userProfile) {
    if (!userProfile.completedCourses && !userProfile.track) {
      return { score: 0.5, factors: ['no_profile_data'] };
    }
    
    const factors = [];
    let relevanceScore = 0;
    
    // Course relevance
    if (entities.courses.length > 0 && userProfile.completedCourses) {
      const alreadyTaken = entities.courses.some(course => 
        userProfile.completedCourses.includes(course)
      );
      if (alreadyTaken) {
        factors.push('already_completed_courses');
        relevanceScore += 0.3;
      } else {
        factors.push('new_courses_of_interest');
        relevanceScore += 0.5;
      }
    }
    
    // Track relevance
    if (entities.tracks.length > 0 && userProfile.track) {
      const trackMatch = entities.tracks.includes(userProfile.track);
      if (trackMatch) {
        factors.push('matches_user_track');
        relevanceScore += 0.4;
      }
    }

    return { score: relevanceScore, factors };
  }

  /**
   * Identify personalization opportunities
   */
  identifyPersonalizationOpportunities(intent, entities, userProfile) {
    const opportunities = [];
    
    if (intent.primary === 'recommendations' && userProfile.completedCourses) {
      opportunities.push('course_recommendations_based_on_history');
    }
    
    if (intent.primary === 'planning' && userProfile.track) {
      opportunities.push('track_specific_planning');
    }
    
    if (entities.courses.length === 0 && userProfile.interests) {
      opportunities.push('suggest_courses_from_interests');
    }

    return opportunities;
  }

  /**
   * Assess complexity of the query
   */
  assessComplexity(query, intent, entities, semantics) {
    let complexity = 0;
    
    // Intent complexity
    complexity += intent.intentCount * 0.2;
    if (intent.isAmbiguous) complexity += 0.2;
    
    // Entity complexity
    complexity += entities.courses.length * 0.1;
    complexity += entities.tracks.length * 0.15;
    complexity += entities.academic_terms.length * 0.05;
    
    // Semantic complexity
    complexity += semantics.semanticComplexity;
    
    // Query length factor
    if (query.length > 100) complexity += 0.1;
    if (query.length > 200) complexity += 0.1;
    
    return {
      score: Math.min(complexity, 1.0),
      level: this.classifyComplexityLevel(complexity),
      factors: this.getComplexityFactors(intent, entities, semantics)
    };
  }

  /**
   * Classify complexity level
   */
  classifyComplexityLevel(score) {
    if (score < 0.3) return 'simple';
    if (score < 0.6) return 'moderate';
    if (score < 0.8) return 'complex';
    return 'very_complex';
  }

  /**
   * Get complexity contributing factors
   */
  getComplexityFactors(intent, entities, semantics) {
    const factors = [];
    
    if (intent.isAmbiguous) factors.push('ambiguous_intent');
    if (intent.intentCount > 1) factors.push('multiple_intents');
    if (entities.courses.length > 2) factors.push('multiple_courses');
    if (entities.tracks.length > 1) factors.push('multiple_tracks');
    if (semantics.semanticComplexity > 0.7) factors.push('high_semantic_complexity');
    
    return factors;
  }

  /**
   * Calculate overall confidence
   */
  calculateOverallConfidence(intent, entities, semantics) {
    let confidence = 0;
    
    confidence += intent.confidence * 0.4;
    confidence += (entities.courses.length > 0 ? 0.3 : 0.1);
    confidence += semantics.domainRelevance * 0.2;
    confidence += semantics.specificity * 0.1;
    
    return Math.min(confidence, 1.0);
  }

  /**
   * Classify query type for response strategy
   */
  classifyQueryType(intent, entities) {
    if (entities.courses.length > 0) return 'course_specific';
    if (entities.tracks.length > 0) return 'track_specific';
    if (intent.primary === 'planning') return 'planning_oriented';
    if (intent.primary === 'comparison') return 'comparative';
    return 'general_inquiry';
  }

  /**
   * Determine response strategy
   */
  determineResponseStrategy(intent, entities, complexity) {
    const strategies = [];
    
    if (complexity.score < 0.3) {
      strategies.push('direct_answer');
    } else if (complexity.score < 0.6) {
      strategies.push('structured_response');
    } else {
      strategies.push('comprehensive_analysis');
    }
    
    if (entities.courses.length > 0) {
      strategies.push('include_course_details');
    }
    
    if (intent.primary === 'recommendations') {
      strategies.push('provide_options');
    }
    
    return strategies;
  }

  /**
   * Create failsafe result for error cases
   */
  createFailsafeResult(query) {
    return {
      tokens: { words: query.split(' '), courseCodes: [], academicTerms: [] },
      intent: { primary: 'general', confidence: 0.1, isAmbiguous: false },
      entities: { courses: [], tracks: [], academic_terms: [] },
      semantics: { sentiment: { type: 'neutral' }, questionType: { type: 'unknown' } },
      complexity: { score: 0.5, level: 'moderate' },
      metadata: { confidence: 0.1, queryType: 'unknown', responseStrategy: ['general_response'] }
    };
  }

  /**
   * Extract contextual hints from conversation history
   */
  extractContextualHints(conversationHistory) {
    if (!conversationHistory || conversationHistory.length === 0) {
      return { hints: [], context_available: false };
    }
    
    const hints = [];
    const recentQueries = conversationHistory.slice(-3); // Last 3 interactions
    
    // Look for topic continuity
    const topics = recentQueries.map(q => this.extractTopics(q.query));
    if (topics.some(t => t.includes('course'))) hints.push('ongoing_course_discussion');
    if (topics.some(t => t.includes('track'))) hints.push('ongoing_track_discussion');
    
    return { hints, context_available: true };
  }

  /**
   * Extract topics from a query (simple version)
   */
  extractTopics(query) {
    const topics = [];
    if (/course|class/i.test(query)) topics.push('course');
    if (/track|specialization/i.test(query)) topics.push('track');
    if (/plan|timeline/i.test(query)) topics.push('planning');
    return topics;
  }

  /**
   * Assess follow-up potential
   */
  assessFollowUpPotential(intent, entities, semantics) {
    let potential = 0;
    
    if (intent.primary === 'course_inquiry') potential += 0.3;
    if (entities.courses.length > 0) potential += 0.4;
    if (intent.primary === 'recommendations') potential += 0.5;
    if (semantics.questionType.type === 'what') potential += 0.2;
    
    return {
      score: Math.min(potential, 1.0),
      likely_followups: this.generateLikelyFollowups(intent, entities)
    };
  }

  /**
   * Generate likely follow-up questions
   */
  generateLikelyFollowups(intent, entities) {
    const followups = [];
    
    if (intent.primary === 'course_inquiry' && entities.courses.length > 0) {
      followups.push('What are the prerequisites?');
      followups.push('When is this course offered?');
      followups.push('How difficult is this course?');
    }
    
    if (intent.primary === 'prerequisites') {
      followups.push('What comes after this course?');
      followups.push('Are there alternative prerequisites?');
    }
    
    if (intent.primary === 'planning') {
      followups.push('What about track requirements?');
      followups.push('How does this affect graduation timeline?');
    }
    
    return followups.slice(0, 3); // Limit to top 3
  }
}

module.exports = new EnhancedNLPProcessor();