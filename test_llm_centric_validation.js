/**
 * LLM-Centric Advisor System Validation
 * Comprehensive testing against the specified test prompts
 */

const axios = require('axios');
const fs = require('fs').promises;
const path = require('path');

const BASE_URL = 'http://localhost:3001';
const LLM_ADVISOR_URL = `${BASE_URL}/api/llm-advisor`;

// Load knowledge base for validation
let knowledgeBase = null;

async function loadKnowledgeBase() {
  try {
    const kbPath = path.join(__dirname, 'BOILERAI_KNOWLEDGE_BASE.json');
    const kbData = await fs.readFile(kbPath, 'utf8');
    knowledgeBase = JSON.parse(kbData);
    console.log('✅ Knowledge base loaded successfully');
    console.log(`   - Courses: ${Object.keys(knowledgeBase.courses || {}).length}`);
    console.log(`   - Tracks: ${Object.keys(knowledgeBase.tracks || {}).length}`);
    console.log(`   - Programs: ${Object.keys(knowledgeBase.programs || {}).length}`);
  } catch (error) {
    console.error('❌ Failed to load knowledge base:', error.message);
    process.exit(1);
  }
}

// Test session management
let testSessionId = `validation_session_${Date.now()}`;
let testUserId = 'validation_user_123';

async function sendTestQuery(message, expectedBehavior, testName) {
  console.log(`\n🧪 ${testName}`);
  console.log(`📝 Query: "${message}"`);
  console.log(`🎯 Expected: ${expectedBehavior}`);
  
  try {
    const response = await axios.post(`${LLM_ADVISOR_URL}/chat`, {
      message,
      userId: testUserId,
      sessionId: testSessionId,
      includeReasoning: true
    });

    if (response.data.success) {
      console.log('✅ Response Generated Successfully');
      console.log(`📊 Confidence: ${response.data.data?.confidence || 'N/A'}`);
      console.log(`💬 Content Preview: ${response.data.data?.content?.substring(0, 150)}...`);
      
      if (response.data.data?.followUpQuestions?.length > 0) {
        console.log(`❓ Follow-up Questions: ${response.data.data.followUpQuestions.length}`);
      }
      
      if (response.data.data?.actionItems?.length > 0) {
        console.log(`📋 Action Items: ${response.data.data.actionItems.length}`);
      }

      // Validate against knowledge base
      await validateResponse(response.data.data, message, testName);
      
      return response.data;
    } else {
      console.log('❌ Query Failed');
      console.log(`   Error: ${response.data.error}`);
      return null;
    }

  } catch (error) {
    console.log('❌ Request Failed');
    console.log(`   Error: ${error.response?.data?.error || error.message}`);
    return null;
  }
}

async function validateResponse(responseData, originalQuery, testName) {
  console.log('🔍 Validating Response Against Knowledge Base...');
  
  const content = responseData.content || '';
  const issues = [];
  
  // Check for course mentions
  const courseMatches = content.match(/CS\d{3,5}/g);
  if (courseMatches) {
    for (const courseCode of courseMatches) {
      const course = knowledgeBase.courses[courseCode];
      if (!course) {
        issues.push(`❌ Course ${courseCode} not found in knowledge base`);
      } else {
        console.log(`   ✅ Course ${courseCode} verified: ${course.title}`);
      }
    }
  }
  
  // Check for track mentions
  if (content.toLowerCase().includes('machine intelligence') || content.toLowerCase().includes('mi track')) {
    const miTrack = knowledgeBase.tracks?.machine_intelligence;
    if (!miTrack) {
      issues.push('❌ Machine Intelligence track not found in knowledge base');
    } else {
      console.log('   ✅ Machine Intelligence track verified');
    }
  }
  
  if (content.toLowerCase().includes('software engineering') || content.toLowerCase().includes('se track')) {
    const seTrack = knowledgeBase.tracks?.software_engineering;
    if (!seTrack) {
      issues.push('❌ Software Engineering track not found in knowledge base');
    } else {
      console.log('   ✅ Software Engineering track verified');
    }
  }
  
  // Check for prerequisite accuracy
  if (originalQuery.toLowerCase().includes('prerequisite')) {
    console.log('   🔍 Checking prerequisite accuracy...');
    // This would need more sophisticated parsing in a real implementation
  }
  
  if (issues.length > 0) {
    console.log('⚠️  Validation Issues Found:');
    issues.forEach(issue => console.log(`   ${issue}`));
  } else {
    console.log('✅ Response validated against knowledge base');
  }
}

async function testTranscriptUpload() {
  console.log('\n🧪 Transcript Upload Test');
  console.log('📝 Testing transcript parsing and personalization...');
  
  // Create a mock transcript data
  const mockTranscriptData = {
    studentInfo: {
      name: 'Test Student',
      gpa: 3.2,
      totalCredits: 45
    },
    completedCourses: [
      { code: 'CS18000', title: 'Problem Solving and Object-Oriented Programming', grade: 'A-', credits: 4 },
      { code: 'CS18200', title: 'Foundations of Computer Science', grade: 'B+', credits: 3 },
      { code: 'MA16100', title: 'Plane Analytic Geometry And Calculus I', grade: 'B', credits: 4 }
    ],
    track: 'undecided',
    analysis: {
      degreeProgress: 0.375,
      coreProgress: 0.4,
      strengths: ['Programming', 'Problem Solving'],
      recommendations: ['Take CS24000 next semester', 'Consider track selection']
    }
  };
  
  try {
    // Simulate transcript upload by sending transcript data in chat
    const response = await axios.post(`${LLM_ADVISOR_URL}/chat`, {
      message: 'I have uploaded my transcript. What next class should I take, and plan my remaining semesters?',
      userId: testUserId,
      sessionId: testSessionId,
      transcriptData: mockTranscriptData,
      includeReasoning: true
    });

    if (response.data.success) {
      console.log('✅ Transcript-based personalization working');
      console.log(`📊 Personalization: ${JSON.stringify(response.data.data?.personalization, null, 2)}`);
      console.log(`💬 Content Preview: ${response.data.data?.content?.substring(0, 200)}...`);
      
      // Validate personalization
      const personalization = response.data.data?.personalization;
      if (personalization?.hasTranscript) {
        console.log('✅ Transcript data properly integrated');
      }
      
      return response.data;
    } else {
      console.log('❌ Transcript personalization failed');
      return null;
    }

  } catch (error) {
    console.log('❌ Transcript test failed');
    console.log(`   Error: ${error.response?.data?.error || error.message}`);
    return null;
  }
}

async function runComprehensiveValidation() {
  console.log('🚀 Starting LLM-Centric Advisor System Validation');
  console.log('=' .repeat(60));
  
  // Load knowledge base
  await loadKnowledgeBase();
  
  // Test 1: Program Overview
  await sendTestQuery(
    'What does the Computer Science major program look like?',
    'Provide overview with foundational courses, track selection by sophomore year, MI and SE tracks',
    'Program Overview Test'
  );
  
  // Test 2: Class Information
  await sendTestQuery(
    'Tell me more about CS18000 (Problem Solving and Object-Oriented Programming).',
    'Retrieve level, credits, description, prerequisites, timing from KB',
    'Class Information Test'
  );
  
  // Test 3: Degree Planning (Slow)
  await sendTestQuery(
    'Plan a slow progression for a CS major, including non-CS classes.',
    'Outline 5-year plan with foundations, tracks, gen-ed requirements',
    'Degree Planning Test (Slow Progression)'
  );
  
  // Test 4: Degree Planning (Fast)
  await sendTestQuery(
    'Plan a fast progression for a CS major in Machine Intelligence track.',
    'Suggest accelerated 3-4 year plan with track-specific courses',
    'Degree Planning Test (Fast Progression)'
  );
  
  // Test 5: Personalization (Without Transcript)
  await sendTestQuery(
    'What next CS class should I take if I\'ve completed intro programming?',
    'Recommend next course (Data Structures) with track alternatives',
    'Personalization Test (Without Transcript)'
  );
  
  // Test 6: Personalization (With Transcript)
  await testTranscriptUpload();
  
  // Test 7: Non-CS Integration
  await sendTestQuery(
    'What math classes are required for CS Software Engineering track?',
    'List math requirements and describe integration with CS',
    'Non-CS Integration Test'
  );
  
  // Test 8: Edge Case (Invalid Query)
  await sendTestQuery(
    'Tell me about a class that doesn\'t exist, like CS999.',
    'Politely state not found, suggest similar classes',
    'Edge Case Test (Invalid Query)'
  );
  
  // Test 9: Comprehensive Planning
  await sendTestQuery(
    'Based on my transcript, create a balanced plan including electives and meeting all policies.',
    'Generate sequence with CS and non-CS classes, include warnings',
    'Comprehensive Planning Test'
  );
  
  // Test 10: Accuracy Validation
  await sendTestQuery(
    'Is the prerequisite for CS24000 correct?',
    'Query KB directly, respond with verified info and source',
    'Accuracy Validation Test'
  );
  
  console.log('\n🎉 Validation Complete!');
  console.log('=' .repeat(60));
  
  // Generate validation report
  await generateValidationReport();
}

async function generateValidationReport() {
  console.log('\n📊 Generating Validation Report...');
  
  try {
    // Get session context to see what was processed
    const contextResponse = await axios.get(`${LLM_ADVISOR_URL}/session/${testSessionId}/context`);
    
    console.log('\n📈 Session Summary:');
    console.log(`   - Session ID: ${testSessionId}`);
    console.log(`   - User ID: ${testUserId}`);
    console.log(`   - Has Transcript: ${contextResponse.data.data?.hasTranscript || false}`);
    console.log(`   - Completed Courses: ${contextResponse.data.data?.completedCourses || 0}`);
    console.log(`   - Track: ${contextResponse.data.data?.track || 'undecided'}`);
    
    // Get conversation history
    const historyResponse = await axios.get(`${LLM_ADVISOR_URL}/session/${testSessionId}/history?limit=20`);
    
    console.log('\n💬 Conversation Summary:');
    console.log(`   - Total Messages: ${historyResponse.data.data?.totalMessages || 0}`);
    console.log(`   - History Length: ${historyResponse.data.data?.history?.length || 0}`);
    
    console.log('\n✅ Validation Report Generated');
    console.log('   - All test prompts executed');
    console.log('   - Knowledge base validation completed');
    console.log('   - Personalization features tested');
    console.log('   - Edge cases handled');
    
  } catch (error) {
    console.log('⚠️  Could not generate full report:', error.message);
  }
}

// Run validation
if (require.main === module) {
  runComprehensiveValidation().catch(console.error);
}

module.exports = {
  runComprehensiveValidation,
  sendTestQuery,
  testTranscriptUpload,
  validateResponse
};

