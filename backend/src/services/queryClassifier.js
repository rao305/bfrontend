/**
 * Query Classification Service
 * Classifies queries to determine appropriate handling strategy
 */

class QueryClassifier {
  constructor() {
    this.identityPatterns = [
      /^(what do you do|what are you|who are you|describe yourself)/i,
      /^(so what do you do|tell me about yourself|what is your role|what can you help)/i,
      /^(you are|your role|your purpose|what can you do)/i,
      /\b(what do you do|what are you|who are you|describe yourself)\b/i,
      /\b(what can you help with|what is your role|your purpose)\b/i,
      /^(hi|hello|hey)(\s+(there|boilerai))?[\s!]*$/i,
      /^(good\s+(morning|afternoon|evening))[\s!]*$/i
    ];

    this.knowledgeBasePatterns = [
      /\b(CS\s?\d{3,5}|course|prerequisite|track|requirement|graduation)\b/i,
      /\b(machine intelligence|software engineering|mi track|se track)\b/i,
      /\b(credit|semester|schedule|plan)\b/i,
      /\b(what is|tell me about|how to|when to)\b.*\b(CS|course|class)\b/i
    ];

    this.generalAcademicPatterns = [
      /\b(math|calculus|statistics|linear algebra)\b/i,
      /\b(advisor|advising|academic|degree)\b/i,
      /\b(registration|enrollment|grade)\b/i
    ];
  }

  /**
   * Classify query type
   * @param {string} query - User query
   * @returns {object} Classification result
   */
  classify(query) {
    const trimmedQuery = query.trim();
    
    // Check for identity queries first
    if (this.isIdentityQuery(trimmedQuery)) {
      return {
        type: 'identity',
        confidence: 0.95,
        reasoning: 'Query asking about system identity or capabilities'
      };
    }

    // Check for knowledge base queries
    if (this.isKnowledgeBaseQuery(trimmedQuery)) {
      return {
        type: 'knowledge_base',
        confidence: 0.90,
        reasoning: 'Query requires CS program knowledge base information'
      };
    }

    // Check for general academic queries
    if (this.isGeneralAcademicQuery(trimmedQuery)) {
      return {
        type: 'general_academic',
        confidence: 0.75,
        reasoning: 'General academic query that may apply to CS program'
      };
    }

    // Default to knowledge base with lower confidence
    return {
      type: 'knowledge_base',
      confidence: 0.50,
      reasoning: 'Default classification - may require knowledge base'
    };
  }

  /**
   * Check if query is asking about system identity
   */
  isIdentityQuery(query) {
    return this.identityPatterns.some(pattern => pattern.test(query));
  }

  /**
   * Check if query requires knowledge base
   */
  isKnowledgeBaseQuery(query) {
    return this.knowledgeBasePatterns.some(pattern => pattern.test(query));
  }

  /**
   * Check if query is general academic
   */
  isGeneralAcademicQuery(query) {
    return this.generalAcademicPatterns.some(pattern => pattern.test(query));
  }

  /**
   * Get system identity response
   */
  getIdentityResponse() {
    return {
      content: `I'm BoilerAI, your Computer Science Academic Advisor at Purdue University.

**My role is to help with:**
• CS course information and prerequisites
• Machine Intelligence and Software Engineering track guidance
• Academic planning and graduation requirements
• Course recommendations and scheduling

**I specialize in:**
• Computer Science program requirements
• Course sequencing and prerequisites
• Track selection and requirements
• Academic progression planning

**What can I help you with today?**
You can ask me about specific CS courses, track requirements, graduation planning, or any other CS program questions.`,
      type: 'identity_response',
      source: 'system_prompt',
      confidence: 1.0,
      withinScope: true,
      advisorNote: 'System identity and capabilities'
    };
  }
}

module.exports = new QueryClassifier();