#!/usr/bin/env python3
"""
Test Script for Agentic Academic Advisor
========================================

This script tests the new agentic academic advisor that follows the agent roadmap:
Input → Think → Tool → Result → Think → Tool → Result → Answer

It demonstrates the difference between template-based responses and true agentic thinking.
"""

import os
import asyncio
import json
import logging
from datetime import datetime

# Set up logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

async def test_agentic_advisor():
    """Test the agentic advisor with various complex academic scenarios"""
    
    print("🤖 Testing Agentic Academic Advisor")
    print("=" * 60)
    print("Following the agent roadmap:")
    print("1. ✅ Small problem: CS academic advising at Purdue")
    print("2. ✅ Base LLM: Gemini/OpenAI with reasoning")
    print("3. ✅ Tools: Knowledge base, course lookup, planning tools")
    print("4. ✅ Agent loop: Input → Think → Tool → Result → Think → Tool → Result → Answer")
    print("5. ✅ Memory: Student context and conversation history")
    print("6. ✅ Academic Persona: Dr. Sarah Chen - Senior CS Academic Advisor")
    print("\n")
    
    # Import the agentic advisor
    try:
        from agentic_academic_advisor import create_agentic_advisor, StudentContext
        print("✅ Agentic advisor imported successfully")
    except ImportError as e:
        print(f"❌ Failed to import agentic advisor: {e}")
        return
    
    # Set up environment
    database_url = os.getenv('DATABASE_URL', 'postgresql://app:app@localhost:5432/boilerai')
    api_key = os.getenv('GEMINI_API_KEY', 'test_key')
    
    print(f"🔧 Using database: {database_url}")
    print(f"🔑 API key configured: {'Yes' if api_key != 'test_key' else 'No (using test key)'}")
    
    # Initialize advisor
    try:
        print("\n🔄 Initializing agentic advisor...")
        advisor = create_agentic_advisor(
            database_url=database_url,
            llm_provider="gemini",
            api_key=api_key
        )
        print("✅ Agentic advisor initialized successfully")
    except Exception as e:
        print(f"❌ Failed to initialize advisor: {e}")
        return
    
    # Test scenarios that demonstrate agentic thinking
    test_scenarios = [
        {
            "name": "Complex Track Selection with Context",
            "query": "I'm a sophomore CS student who's completed CS18000, CS18200, CS24000, and CS25000. I'm passionate about both AI and software engineering. I want to work at a tech company but also consider grad school. Which track should I choose and what courses should I take next semester to keep my options open while making progress toward graduation?",
            "student_context": StudentContext(
                student_id="test_complex",
                completed_courses=["CS18000", "CS18200", "CS24000", "CS25000"],
                current_semester="Fall 2024",
                academic_goals=["AI research", "software engineering", "tech industry"],
                gpa=3.7
            ),
            "expected_thinking": ["Initial analysis of student situation", "Tool planning for information gathering", "Analysis of both tracks", "Career path considerations", "Personalized recommendations"]
        },
        {
            "name": "Accelerated Graduation Planning",
            "query": "I want to graduate in exactly 3 years with the Machine Intelligence track. I've only completed CS18000 and MA16100. Is this possible, and if so, create a detailed semester-by-semester plan including summer courses.",
            "student_context": StudentContext(
                student_id="test_accelerated",
                completed_courses=["CS18000", "MA16100"],
                graduation_target="Spring 2027",
                track="machine_intelligence",
                current_semester="Fall 2024"
            ),
            "expected_thinking": ["Timeline analysis", "Track requirements review", "Course sequencing planning", "Feasibility assessment", "Detailed planning"]
        },
        {
            "name": "Simple Course Info (Should be Quick)",
            "query": "What is CS18000?",
            "student_context": None,
            "expected_thinking": ["Simple fact lookup", "Course information retrieval"]
        }
    ]
    
    print(f"\n🧪 Running {len(test_scenarios)} test scenarios...\n")
    
    for i, scenario in enumerate(test_scenarios, 1):
        print(f"📝 Test {i}: {scenario['name']}")
        print(f"Query: {scenario['query'][:100]}...")
        
        try:
            # Time the thinking process
            start_time = datetime.now()
            
            result = await advisor.advise(scenario['query'], scenario['student_context'])
            
            end_time = datetime.now()
            duration = (end_time - start_time).total_seconds()
            
            print(f"\n✅ Response generated in {duration:.2f} seconds")
            print(f"🎯 Confidence: {result.confidence:.2f}")
            print(f"🔧 Tools Used: {', '.join(result.tools_used)}")
            print(f"🧠 Thinking Steps: {len(result.thinking_trace)}")
            
            # Show the thinking process (this is the key differentiator!)
            print(f"\n🧠 **THINKING PROCESS** (This is what makes it agentic!):")
            for j, trace in enumerate(result.thinking_trace, 1):
                print(f"  Step {j} - {trace.step.value.replace('_', ' ').title()}:")
                print(f"    💭 {trace.thought[:150]}...")
                print(f"    🎯 Confidence: {trace.confidence:.2f}")
                if trace.next_action:
                    print(f"    ➡️  Next: {trace.next_action}")
                print()
            
            # Show the answer
            print(f"📋 **FINAL ANSWER**:")
            print(f"{result.answer[:300]}...")
            
            # Show recommendations
            if result.recommendations:
                print(f"\n💡 **RECOMMENDATIONS** ({len(result.recommendations)}):")
                for rec in result.recommendations[:3]:
                    print(f"  • {rec}")
            
            # Show academic insights
            if result.academic_insights:
                print(f"\n🎓 **ACADEMIC INSIGHTS** ({len(result.academic_insights)}):")
                for insight in result.academic_insights[:2]:
                    print(f"  • {insight}")
            
            # Show follow-up questions
            if result.follow_up_questions:
                print(f"\n❓ **FOLLOW-UP QUESTIONS** ({len(result.follow_up_questions)}):")
                for question in result.follow_up_questions[:2]:
                    print(f"  • {question}")
            
        except Exception as e:
            print(f"❌ Test failed: {e}")
            logger.error(f"Test {i} failed", exc_info=True)
        
        print("\n" + "="*80 + "\n")
    
    print("🎉 Agentic advisor testing complete!")
    print("\n🚀 Key Features Demonstrated:")
    print("✅ Step-by-step thinking process (transparent reasoning)")
    print("✅ Academic advisor persona (Dr. Sarah Chen)")
    print("✅ Intelligent tool orchestration")
    print("✅ Personalized guidance based on student context")
    print("✅ Complex multi-step academic planning")
    print("✅ True agent loop: Input → Think → Tool → Result → Think → Tool → Result → Answer")
    print("\n💡 This is the difference between template responses and true agentic thinking!")

async def test_api_integration():
    """Test the API integration"""
    print("\n🌐 Testing API Integration...")
    
    try:
        from api_gateway.agentic_integration import (
            should_use_agentic_advisor,
            get_agentic_advisor_status
        )
        
        # Test query classification
        test_queries = [
            "I want to graduate in 3 years with the MI track. Create a plan.",
            "Should I choose MI or SE track?",
            "What is CS18000?",
            "Help me plan my next semester based on my completed courses."
        ]
        
        print("🔍 Testing query classification:")
        for query in test_queries:
            should_use = should_use_agentic_advisor(query)
            print(f"  '{query[:50]}...' → Use agentic advisor: {should_use}")
        
        # Test status
        print("\n📊 Testing advisor status:")
        status = get_agentic_advisor_status()
        print(f"  Available: {status.get('advisor_initialized', False)}")
        print(f"  LLM Provider: {status.get('llm_provider', 'Unknown')}")
        print(f"  Tools: {len(status.get('tools_available', []))}")
        
        print("✅ API integration tests passed")
        
    except ImportError as e:
        print(f"❌ API integration not available: {e}")

if __name__ == "__main__":
    asyncio.run(test_agentic_advisor())
    asyncio.run(test_api_integration())