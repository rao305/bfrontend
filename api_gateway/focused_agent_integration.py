"""
Focused Agent Integration for BoilerAI
====================================

Integration of the focused AI agent following the 4-step process from the guide:
1. ✅ Small problem: Academic course advising for CS students  
2. ✅ Base LLM: Gemini/OpenAI integration
3. ✅ Tools: RAG retriever, course database, prerequisite checker
4. ✅ Simple workflow: Input → Model → Tool → Result → Model

This module integrates the focused agent with the existing BoilerAI API gateway.
"""

import os
import logging
from typing import Dict, List, Any, Optional
from pathlib import Path
from decimal import Decimal
from focused_ai_agent import FocusedAcademicAgent, AgentResult

logger = logging.getLogger(__name__)

def convert_decimals(obj):
    """Convert Decimal objects to float for JSON serialization"""
    if isinstance(obj, Decimal):
        return float(obj)
    elif isinstance(obj, dict):
        return {k: convert_decimals(v) for k, v in obj.items()}
    elif isinstance(obj, list):
        return [convert_decimals(v) for v in obj]
    return obj

class FocusedAgentHandler:
    """Handler for integrating the focused agent with the API gateway"""
    
    def __init__(self):
        # Configuration from environment
        self.database_url = os.getenv('DATABASE_URL', 'postgresql://app:app@localhost:5432/boilerai')
        self.qdrant_url = os.getenv('QDRANT_URL', 'http://localhost:6333')
        self.data_dir = Path('packs/CS')
        self.llm_provider = os.getenv('LLM_PROVIDER', 'gemini')
        self.api_key = os.getenv('GEMINI_API_KEY')
        
        # Initialize the focused agent
        self.agent = None
        self._initialize_agent()
    
    def _initialize_agent(self):
        """Initialize the focused agent with error handling"""
        try:
            self.agent = FocusedAcademicAgent(
                database_url=self.database_url,
                qdrant_url=self.qdrant_url,
                data_dir=self.data_dir,
                llm_provider=self.llm_provider,
                api_key=self.api_key
            )
            logger.info("Focused Academic Agent initialized successfully")
        except Exception as e:
            logger.error(f"Failed to initialize focused agent: {e}")
            self.agent = None
    
    async def handle_query(self, 
                          query: str, 
                          user_id: str = None,
                          user_profile: Dict[str, Any] = None) -> Dict[str, Any]:
        """
        Handle a query using the focused agent
        
        Args:
            query: The student's question
            user_id: Optional user identifier
            user_profile: Optional user profile with completed courses, etc.
            
        Returns:
            Dict with agent response and metadata
        """
        if not self.agent:
            return {
                "success": False,
                "error": "Focused agent not available",
                "fallback": True
            }
        
        try:
            # Prepare user context
            user_context = {}
            if user_profile:
                user_context["user_profile"] = user_profile
            
            # Process query with the focused agent
            result: AgentResult = await self.agent.process_query(query, user_context)
            
            # Format response for API
            response = {
                "success": True,
                "answer": result.answer,
                "confidence": result.confidence,
                "tool_used": result.tool_used,
                "reasoning": result.reasoning,
                "sources": convert_decimals(result.sources),
                "agent_type": "focused_academic",
                "query": query
            }
            
            # Add user context info if available
            if user_profile:
                response["personalized"] = True
                response["student_context"] = {
                    "completed_courses_count": len(user_profile.get("completed_courses", [])),
                    "track": user_profile.get("track"),
                    "semester": user_profile.get("current_semester")
                }
            
            logger.info(f"Focused agent processed query successfully. Tool used: {result.tool_used}, Confidence: {result.confidence:.2f}")
            return response
            
        except Exception as e:
            logger.error(f"Focused agent query processing failed: {e}")
            return {
                "success": False,
                "error": f"Agent processing failed: {str(e)}",
                "fallback": True,
                "query": query
            }
    
    def is_academic_query(self, query: str) -> bool:
        """
        Check if a query is suitable for the focused academic agent
        
        The focused agent handles:
        - Course information questions
        - Prerequisite checks  
        - Academic planning
        - Degree requirements
        
        It does NOT handle:
        - General chat
        - Non-academic topics
        - Complex multi-step planning
        """
        query_lower = query.lower()
        
        # Academic keywords that indicate focused agent suitability
        academic_keywords = [
            'course', 'cs', 'prerequisite', 'prereq', 'credit', 'graduation',
            'degree', 'major', 'track', 'mi', 'se', 'machine intelligence',
            'software engineering', 'requirement', 'take', 'enroll',
            'semester', 'schedule', 'plan', 'academic'
        ]
        
        # Course code patterns (CS18000, CS 180, etc.)
        import re
        has_course_code = bool(re.search(r'\b(CS\s*\d+|[A-Z]+\s*\d+)\b', query, re.IGNORECASE))
        
        # Check for academic keywords
        has_academic_keywords = any(keyword in query_lower for keyword in academic_keywords)
        
        # Exclude non-academic queries
        non_academic_keywords = [
            'hello', 'hi', 'weather', 'joke', 'story', 'news',
            'personal', 'life', 'hobby', 'movie', 'music'
        ]
        
        has_non_academic = any(keyword in query_lower for keyword in non_academic_keywords)
        
        # Decision logic
        if has_course_code:
            return True  # Course codes are always academic
        
        if has_academic_keywords and not has_non_academic:
            return True
        
        if len(query_lower.split()) <= 3 and has_academic_keywords:
            return True  # Short academic queries
        
        return False
    
    def get_agent_status(self) -> Dict[str, Any]:
        """Get status information about the focused agent"""
        return {
            "initialized": self.agent is not None,
            "database_url": self.database_url,
            "qdrant_url": self.qdrant_url,
            "data_dir": str(self.data_dir),
            "llm_provider": self.llm_provider,
            "api_key_configured": bool(self.api_key),
            "tools_available": ["course_info", "knowledge_base", "prerequisite_check"] if self.agent else []
        }

# Global handler instance
focused_agent_handler = FocusedAgentHandler()

# Convenience functions for API integration
async def process_with_focused_agent(query: str, user_profile: Dict[str, Any] = None) -> Dict[str, Any]:
    """Process a query with the focused agent (convenience function)"""
    return await focused_agent_handler.handle_query(query, user_profile=user_profile)

def should_use_focused_agent(query: str) -> bool:
    """Check if query should be routed to focused agent (convenience function)"""
    return focused_agent_handler.is_academic_query(query)

def get_focused_agent_status() -> Dict[str, Any]:
    """Get focused agent status (convenience function)"""
    return focused_agent_handler.get_agent_status()

# Example usage for testing
async def test_focused_agent():
    """Test the focused agent integration"""
    
    test_queries = [
        "What is CS18000?",
        "Can I take CS38100?", 
        "What are the prerequisites for CS24000?",
        "How many credits is CS25000?",
        "What courses do I need for the MI track?",
        "Hello, how are you?",  # Should not use focused agent
    ]
    
    user_profile = {
        "student_id": "test_student",
        "completed_courses": ["CS18000", "CS18200", "CS24000"],
        "current_semester": "Fall 2024",
        "track": "machine_intelligence",
        "gpa": 3.5
    }
    
    print("🧪 Testing Focused Agent Integration\n")
    
    for query in test_queries:
        print(f"📝 Query: {query}")
        
        # Check if should use focused agent
        should_use = should_use_focused_agent(query)
        print(f"🎯 Should use focused agent: {should_use}")
        
        if should_use:
            try:
                result = await process_with_focused_agent(query, user_profile)
                
                if result["success"]:
                    print(f"✅ Answer: {result['answer'][:100]}...")
                    print(f"🔧 Tool: {result['tool_used']}")
                    print(f"📊 Confidence: {result['confidence']:.2f}")
                else:
                    print(f"❌ Error: {result['error']}")
                    
            except Exception as e:
                print(f"💥 Exception: {e}")
        
        print("-" * 60)
    
    # Print agent status
    status = get_focused_agent_status()
    print("\n🔍 Agent Status:")
    for key, value in status.items():
        print(f"  {key}: {value}")

if __name__ == "__main__":
    import asyncio
    logging.basicConfig(level=logging.INFO)
    asyncio.run(test_focused_agent())