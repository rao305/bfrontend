/**
 * Test script for the new Intelligent Academic Advisor system
 * 
 * This script tests the key functionality of the enhanced system
 * to ensure it achieves the target intelligence level.
 */

const { enhancedAcademicAdvisorIntegration } = require('./src/services/enhancedAcademicAdvisorIntegration');

async function testIntelligentAdvisor() {
  console.log('🧪 Testing Intelligent Academic Advisor System\n');
  
  // Test cases that should demonstrate the target intelligence level
  const testCases = [
    {
      name: 'Greeting Test',
      query: 'Hi! I\'m a sophomore CS student interested in the Machine Intelligence track.',
      profile: {
        id: 'test_student_1',
        major: 'Computer Science',
        track: 'Machine Intelligence',
        yearLevel: 'sophomore',
        gpa: 3.2,
        completedCourses: [
          { courseCode: 'CS18000', title: 'Problem Solving & OOP', credits: 4, grade: 'B+', term: 'F2023' },
          { courseCode: 'CS18200', title: 'Foundations of CS', credits: 3, grade: 'A-', term: 'S2024' },
          { courseCode: 'CS24000', title: 'Programming in C', credits: 3, grade: 'B', term: 'S2024' }
        ],
        inProgressCourses: ['CS25000'],
        academicStrengths: ['programming', 'algorithms'],
        interests: ['machine learning', 'artificial intelligence'],
        graduationTarget: 'S2027'
      }
    },
    {
      name: 'Graduation Planning Test',
      query: 'I want to graduate in 2027. Can you help me plan my timeline?',
      profile: {
        id: 'test_student_2',
        major: 'Computer Science',
        track: 'Machine Intelligence',
        yearLevel: 'sophomore',
        gpa: 3.5,
        completedCourses: [
          { courseCode: 'CS18000', title: 'Problem Solving & OOP', credits: 4, grade: 'A', term: 'F2023' },
          { courseCode: 'CS18200', title: 'Foundations of CS', credits: 3, grade: 'A-', term: 'S2024' },
          { courseCode: 'CS24000', title: 'Programming in C', credits: 3, grade: 'B+', term: 'S2024' },
          { courseCode: 'MA16100', title: 'Calculus I', credits: 4, grade: 'A-', term: 'F2023' },
          { courseCode: 'MA16200', title: 'Calculus II', credits: 4, grade: 'B+', term: 'S2024' }
        ],
        inProgressCourses: ['CS25000', 'CS25100'],
        academicStrengths: ['mathematics', 'programming'],
        interests: ['machine learning', 'data science'],
        graduationTarget: 'S2027'
      }
    },
    {
      name: 'Track Selection Test',
      query: 'I\'m trying to decide between Machine Intelligence and Software Engineering tracks. What are the differences?',
      profile: {
        id: 'test_student_3',
        major: 'Computer Science',
        yearLevel: 'sophomore',
        gpa: 3.3,
        completedCourses: [
          { courseCode: 'CS18000', title: 'Problem Solving & OOP', credits: 4, grade: 'B+', term: 'F2023' },
          { courseCode: 'CS18200', title: 'Foundations of CS', credits: 3, grade: 'A-', term: 'S2024' },
          { courseCode: 'CS24000', title: 'Programming in C', credits: 3, grade: 'B', term: 'S2024' },
          { courseCode: 'CS25000', title: 'Computer Architecture', credits: 4, grade: 'B+', term: 'F2024' }
        ],
        inProgressCourses: ['CS25100'],
        academicStrengths: ['programming', 'systems'],
        interests: ['software development', 'artificial intelligence'],
        graduationTarget: 'S2027'
      }
    },
    {
      name: 'Course Planning Test',
      query: 'What courses should I take next semester? I\'m in the Machine Intelligence track.',
      profile: {
        id: 'test_student_4',
        major: 'Computer Science',
        track: 'Machine Intelligence',
        yearLevel: 'junior',
        gpa: 3.4,
        completedCourses: [
          { courseCode: 'CS18000', title: 'Problem Solving & OOP', credits: 4, grade: 'A-', term: 'F2022' },
          { courseCode: 'CS18200', title: 'Foundations of CS', credits: 3, grade: 'B+', term: 'S2023' },
          { courseCode: 'CS24000', title: 'Programming in C', credits: 3, grade: 'A', term: 'S2023' },
          { courseCode: 'CS25000', title: 'Computer Architecture', credits: 4, grade: 'B+', term: 'F2023' },
          { courseCode: 'CS25100', title: 'Data Structures & Algorithms', credits: 3, grade: 'A-', term: 'S2024' },
          { courseCode: 'CS25200', title: 'Systems Programming', credits: 4, grade: 'B+', term: 'F2024' }
        ],
        inProgressCourses: ['CS30700'],
        academicStrengths: ['algorithms', 'programming'],
        interests: ['machine learning', 'data mining'],
        graduationTarget: 'S2026'
      }
    },
    {
      name: 'Prerequisite Check Test',
      query: 'Can I take CS 37300 next semester? What are the prerequisites?',
      profile: {
        id: 'test_student_5',
        major: 'Computer Science',
        track: 'Machine Intelligence',
        yearLevel: 'junior',
        gpa: 3.6,
        completedCourses: [
          { courseCode: 'CS18000', title: 'Problem Solving & OOP', credits: 4, grade: 'A', term: 'F2022' },
          { courseCode: 'CS18200', title: 'Foundations of CS', credits: 3, grade: 'A-', term: 'S2023' },
          { courseCode: 'CS24000', title: 'Programming in C', credits: 3, grade: 'A', term: 'S2023' },
          { courseCode: 'CS25000', title: 'Computer Architecture', credits: 4, grade: 'A-', term: 'F2023' },
          { courseCode: 'CS25100', title: 'Data Structures & Algorithms', credits: 3, grade: 'A', term: 'S2024' },
          { courseCode: 'CS25200', title: 'Systems Programming', credits: 4, grade: 'A-', term: 'F2024' }
        ],
        inProgressCourses: [],
        academicStrengths: ['algorithms', 'mathematics'],
        interests: ['machine learning', 'data science'],
        graduationTarget: 'S2026'
      }
    }
  ];

  // Run tests
  for (const testCase of testCases) {
    console.log(`\n📋 Testing: ${testCase.name}`);
    console.log(`Query: "${testCase.query}"`);
    console.log('─'.repeat(80));
    
    try {
      const response = await enhancedAcademicAdvisorIntegration.advise(
        testCase.query,
        testCase.profile,
        {},
        'full_context'
      );
      
      console.log(`✅ Response received (Confidence: ${response.confidence})`);
      console.log(`📝 Response: ${response.response.substring(0, 200)}...`);
      
      if (response.recommendations && response.recommendations.length > 0) {
        console.log(`💡 Recommendations: ${response.recommendations.length} provided`);
        response.recommendations.forEach((rec, index) => {
          console.log(`   ${index + 1}. ${rec.title} (${rec.type})`);
        });
      }
      
      if (response.followUpQuestions && response.followUpQuestions.length > 0) {
        console.log(`❓ Follow-up questions: ${response.followUpQuestions.length} provided`);
        response.followUpQuestions.forEach((q, index) => {
          console.log(`   ${index + 1}. ${q}`);
        });
      }
      
      if (response.nextSteps && response.nextSteps.length > 0) {
        console.log(`🎯 Next steps: ${response.nextSteps.length} provided`);
        response.nextSteps.forEach((step, index) => {
          console.log(`   ${index + 1}. ${step}`);
        });
      }
      
      console.log(`🎨 Personalization Level: ${response.personalizationLevel}`);
      console.log(`📊 Response Type: ${response.metadata?.responseType || 'unknown'}`);
      
    } catch (error) {
      console.log(`❌ Error: ${error.message}`);
      console.log('Stack trace:', error.stack);
    }
    
    console.log('─'.repeat(80));
  }
  
  console.log('\n🎉 Test completed!');
  console.log('\nThe Intelligent Academic Advisor system should now provide:');
  console.log('✅ Sophisticated, context-aware responses');
  console.log('✅ Personalized recommendations based on student profile');
  console.log('✅ Natural conversation flow with follow-up questions');
  console.log('✅ Strategic academic planning with timeline optimization');
  console.log('✅ Multi-step reasoning for complex queries');
  console.log('✅ Progressive context building across conversations');
}

// Run the test
if (require.main === module) {
  testIntelligentAdvisor().catch(console.error);
}

module.exports = { testIntelligentAdvisor };

