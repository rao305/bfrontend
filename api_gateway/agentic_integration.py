"""
Agentic Academic Advisor Integration for BoilerAI API Gateway
============================================================

Integration of the truly agentic academic advisor that follows the agent roadmap:
Input → Think → Tool → Result → Think → Tool → Result → Answer

This is the most advanced advisor that actually "thinks" through problems
like a real academic advisor would.
"""

import os
import logging
import asyncio
from typing import Dict, List, Any, Optional
from pathlib import Path

try:
    from agentic_academic_advisor import (
        create_agentic_advisor,
        StudentContext,
        AgenticResponse,
        ThinkingStep
    )
    AGENTIC_ADVISOR_AVAILABLE = True
except ImportError as e:
    AGENTIC_ADVISOR_AVAILABLE = False
    print(f"Agentic advisor not available: {e}")

logger = logging.getLogger(__name__)

class AgenticAdvisorHandler:
    """Handler for the agentic academic advisor with full thinking capabilities"""
    
    def __init__(self):
        # Configuration from environment
        self.database_url = os.getenv('DATABASE_URL', 'postgresql://app:app@localhost:5432/boilerai')
        self.qdrant_url = os.getenv('QDRANT_URL', 'http://localhost:6333')
        self.data_dir = Path('packs/CS')
        
        # LLM configuration
        self.llm_provider = os.getenv('LLM_PROVIDER', 'gemini')
        self.api_key = os.getenv('GEMINI_API_KEY') if self.llm_provider == 'gemini' else os.getenv('OPENAI_API_KEY')
        
        # Initialize the agentic advisor
        self.advisor = None
        self.initialization_error = None
        self._initialize_advisor()
    
    def _initialize_advisor(self):
        """Initialize the agentic advisor with error handling"""
        if not AGENTIC_ADVISOR_AVAILABLE:
            self.initialization_error = "Agentic advisor dependencies not available."
            logger.error(self.initialization_error)
            return
        
        if not self.api_key:
            self.initialization_error = f"Missing API key for {self.llm_provider}. Set GEMINI_API_KEY or OPENAI_API_KEY."
            logger.error(self.initialization_error)
            return
        
        try:
            logger.info(f"Initializing agentic advisor with {self.llm_provider}")
            self.advisor = create_agentic_advisor(
                database_url=self.database_url,
                qdrant_url=self.qdrant_url,
                data_dir=self.data_dir,
                llm_provider=self.llm_provider,
                api_key=self.api_key
            )
            logger.info("Agentic academic advisor initialized successfully")
            
        except Exception as e:
            self.initialization_error = f"Failed to initialize agentic advisor: {str(e)}"
            logger.error(self.initialization_error)
            self.advisor = None
    
    async def process_academic_query(self, 
                                   query: str,
                                   user_id: str = None,
                                   user_profile: Dict[str, Any] = None,
                                   session_context: Dict[str, Any] = None) -> Dict[str, Any]:
        """
        Process academic query using the agentic advisor with full thinking process
        
        Args:
            query: Student's academic question
            user_id: Optional user identifier
            user_profile: User's academic profile (completed courses, track, etc.)
            session_context: Additional session context
            
        Returns:
            Comprehensive response with thinking process exposed
        """
        if not self.advisor:
            return {
                "success": False,
                "error": self.initialization_error or "Agentic advisor not available",
                "fallback_recommended": True,
                "agent_type": "agentic_unavailable"
            }
        
        try:
            # Prepare student context
            student_context = self._prepare_student_context(user_profile)
            
            # Process query with full agentic thinking
            result: AgenticResponse = await self.advisor.advise(query, student_context)
            
            # Format comprehensive response with thinking transparency
            response = {
                "success": True,
                "answer": result.answer,
                "confidence": result.confidence,
                "tools_used": result.tools_used,
                "agent_type": "agentic_academic_advisor",
                "agentic_features": {
                    "thinking_process": self._format_thinking_trace(result.thinking_trace),
                    "thinking_steps": len(result.thinking_trace),
                    "reasoning_transparency": True,
                    "academic_persona": "Dr. Sarah Chen - Senior CS Academic Advisor",
                    "workflow_loop": "Input → Think → Tool → Result → Think → Tool → Result → Answer"
                },
                "academic_guidance": {
                    "recommendations": result.recommendations,
                    "follow_up_questions": result.follow_up_questions,
                    "academic_insights": result.academic_insights,
                    "knowledge_sources": result.knowledge_sources
                },
                "query": query,
                "processing_metadata": {
                    "user_id": user_id,
                    "has_student_context": bool(student_context and (student_context.completed_courses or student_context.track)),
                    "personalized_guidance": bool(student_context and student_context.completed_courses),
                    "thinking_quality": self._assess_thinking_quality(result.thinking_trace),
                    "academic_depth": self._assess_academic_depth(result)
                }
            }
            
            # Add enhanced insights for high-quality thinking
            if response["processing_metadata"]["thinking_quality"] >= 0.8:
                response["enhanced_insights"] = self._generate_enhanced_insights(result, student_context)
            
            # Add debugging info in development
            if os.getenv('ENVIRONMENT') == 'development':
                response["debug_info"] = {
                    "llm_provider": self.llm_provider,
                    "tools_available": list(self.advisor.tools.keys()),
                    "thinking_confidence_scores": [t.confidence for t in result.thinking_trace]
                }
            
            logger.info(f"Agentic advisor processed query successfully. Thinking steps: {len(result.thinking_trace)}, Tools: {result.tools_used}")
            return response
            
        except Exception as e:
            logger.error(f"Agentic advisor query processing failed: {e}")
            return {
                "success": False,
                "error": f"Agentic processing failed: {str(e)}",
                "fallback_recommended": True,
                "query": query,
                "agent_type": "agentic_error"
            }
    
    def _prepare_student_context(self, user_profile: Dict[str, Any]) -> Optional[StudentContext]:
        """Prepare StudentContext from user profile"""
        if not user_profile:
            return None
        
        return StudentContext(
            student_id=user_profile.get("student_id"),
            completed_courses=user_profile.get("completed_courses", []),
            current_semester=user_profile.get("current_semester"),
            track=user_profile.get("track"),
            gpa=user_profile.get("gpa"),
            graduation_target=user_profile.get("graduation_target"),
            academic_goals=user_profile.get("academic_goals", [])
        )
    
    def _format_thinking_trace(self, thinking_trace: List) -> List[Dict[str, Any]]:
        """Format the thinking trace for API response"""
        formatted_trace = []
        
        for trace in thinking_trace:
            formatted_trace.append({
                "step": trace.step.value,
                "timestamp": trace.timestamp.isoformat(),
                "thought": trace.thought,
                "confidence": trace.confidence,
                "next_action": trace.next_action,
                "tools_considered": trace.tools_considered or []
            })
        
        return formatted_trace
    
    def _assess_thinking_quality(self, thinking_trace: List) -> float:
        """Assess the quality of the thinking process"""
        if not thinking_trace:
            return 0.0
        
        # Quality factors
        total_confidence = sum(t.confidence for t in thinking_trace)
        avg_confidence = total_confidence / len(thinking_trace)
        
        # Completeness (should have all major thinking steps)
        expected_steps = {ThinkingStep.INITIAL_ANALYSIS, ThinkingStep.TOOL_PLANNING, 
                         ThinkingStep.RESULT_SYNTHESIS, ThinkingStep.ACADEMIC_REASONING}
        actual_steps = {t.step for t in thinking_trace}
        completeness = len(expected_steps.intersection(actual_steps)) / len(expected_steps)
        
        # Overall quality score
        quality = (avg_confidence * 0.6) + (completeness * 0.4)
        return min(quality, 1.0)
    
    def _assess_academic_depth(self, result: AgenticResponse) -> str:
        """Assess the academic depth of the response"""
        depth_score = 0
        
        # Factors indicating depth
        if len(result.recommendations) >= 3:
            depth_score += 1
        if len(result.academic_insights) >= 2:
            depth_score += 1
        if len(result.tools_used) >= 2:
            depth_score += 1
        if result.confidence >= 0.8:
            depth_score += 1
        if len(result.knowledge_sources) >= 2:
            depth_score += 1
        
        if depth_score >= 4:
            return "comprehensive"
        elif depth_score >= 2:
            return "substantial"
        else:
            return "basic"
    
    def _generate_enhanced_insights(self, result: AgenticResponse, 
                                   context: Optional[StudentContext]) -> List[str]:
        """Generate enhanced insights for high-quality responses"""
        insights = []
        
        # Context-based insights
        if context and context.completed_courses:
            if len(context.completed_courses) < 5:
                insights.append("Early-stage guidance: Focus on building strong fundamentals in core CS concepts")
            elif len(context.completed_courses) >= 10:
                insights.append("Advanced-stage guidance: Consider specialization and career preparation strategies")
        
        # Tool usage insights
        if "prerequisite_check" in result.tools_used and "next_courses" in result.tools_used:
            insights.append("Comprehensive planning: Both prerequisites and course sequencing were analyzed")
        
        if "track_analysis" in result.tools_used:
            insights.append("Track-aware guidance: Recommendations aligned with degree track requirements")
        
        # Confidence-based insights
        if result.confidence >= 0.9:
            insights.append("High-confidence guidance: Based on comprehensive analysis of your academic situation")
        
        return insights
    
    def is_complex_academic_query(self, query: str) -> bool:
        """
        Determine if a query requires the advanced agentic advisor
        
        The agentic advisor is best for:
        - Complex multi-step academic planning
        - Queries requiring deep reasoning
        - Personalized recommendations with context
        - Track comparisons and strategic decisions
        - Graduation planning and timeline optimization
        """
        query_lower = query.lower()
        
        # Complex reasoning indicators
        complex_indicators = [
            "plan", "strategy", "timeline", "graduate", "sequence", "path",
            "recommend", "suggest", "advise", "guide", "help me choose",
            "compare", "difference", "vs", "versus", "better", "best",
            "track", "mi", "se", "machine intelligence", "software engineering",
            "career", "future", "goal", "specialization", "concentration",
            "should i", "what if", "how do i", "when should",
            "optimize", "efficient", "fast track", "accelerated"
        ]
        
        # Academic planning indicators
        planning_indicators = [
            "semester", "year", "graduation", "degree", "requirement",
            "prerequisite", "sequence", "order", "schedule", "timeline"
        ]
        
        # Multi-concept queries (complex by nature)
        concept_count = sum(1 for indicator in complex_indicators if indicator in query_lower)
        planning_count = sum(1 for indicator in planning_indicators if indicator in query_lower)
        
        # Question length (longer questions often need more thinking)
        word_count = len(query_lower.split())
        
        # Decision criteria for agentic advisor
        return (
            concept_count >= 2 or  # Multiple complex concepts
            planning_count >= 2 or  # Multiple planning concepts
            word_count > 15 or      # Long, detailed questions
            "plan" in query_lower or  # Explicit planning requests
            "recommend" in query_lower or  # Recommendation requests
            ("track" in query_lower and any(track in query_lower for track in ["mi", "se", "machine", "software"])) or  # Track comparisons
            any(phrase in query_lower for phrase in ["should i", "help me", "advise me", "guide me"])  # Advisory requests
        )
    
    def get_advisor_status(self) -> Dict[str, Any]:
        """Get comprehensive status of the agentic advisor"""
        status = {
            "agentic_advisor_available": AGENTIC_ADVISOR_AVAILABLE,
            "advisor_initialized": self.advisor is not None,
            "llm_provider": self.llm_provider,
            "database_url": self.database_url,
            "qdrant_url": self.qdrant_url,
            "data_directory": str(self.data_dir),
            "capabilities": [
                "step_by_step_thinking",
                "academic_advisor_persona", 
                "tool_orchestration",
                "reasoning_transparency",
                "personalized_guidance",
                "comprehensive_planning"
            ]
        }
        
        if self.initialization_error:
            status["error"] = self.initialization_error
        
        if self.advisor:
            status["tools_available"] = list(self.advisor.tools.keys())
            status["thinking_steps"] = [step.value for step in ThinkingStep]
            status["academic_persona"] = "Dr. Sarah Chen - Senior CS Academic Advisor"
            status["workflow_pattern"] = "Input → Think → Tool → Result → Think → Tool → Result → Answer"
        
        return status
    
    async def get_advisor_insights(self) -> Dict[str, Any]:
        """Get insights about the agentic advisor's capabilities"""
        if not self.advisor:
            return {"available": False, "reason": "Advisor not initialized"}
        
        try:
            insights = {
                "available": True,
                "capabilities": {
                    "thinking_process": "Full step-by-step reasoning with transparency",
                    "academic_persona": "Experienced CS academic advisor with 15+ years experience",
                    "tool_orchestration": "Intelligent tool selection and execution based on query analysis",
                    "reasoning_levels": "Multi-level analysis from surface facts to strategic planning",
                    "personalization": "Context-aware guidance based on student's academic progress"
                },
                "thinking_steps": [
                    "Initial Analysis: What is the student really asking?",
                    "Tool Planning: What information do I need?", 
                    "Tool Execution: Gather the necessary information",
                    "Result Synthesis: What do the tools tell me?",
                    "Academic Reasoning: What should I recommend as an advisor?",
                    "Final Response: Craft helpful, actionable guidance"
                ],
                "tools_available": list(self.advisor.tools.keys()),
                "knowledge_areas": [
                    "CS curriculum structure",
                    "Prerequisite chains",
                    "Track requirements (MI/SE)",
                    "Graduation requirements", 
                    "Course sequencing",
                    "Academic policies",
                    "Career preparation"
                ],
                "persona_traits": [
                    "Student-success oriented",
                    "Systematic thinking approach",
                    "Individual context consideration",
                    "Actionable guidance focus",
                    "Policy and requirement aware"
                ]
            }
            
            return insights
            
        except Exception as e:
            return {"available": False, "error": str(e)}

# Global handler instance
agentic_handler = AgenticAdvisorHandler()

# Convenience functions for API integration
async def process_with_agentic_advisor(query: str, user_profile: Dict[str, Any] = None, 
                                      session_context: Dict[str, Any] = None) -> Dict[str, Any]:
    """Process query with agentic advisor (convenience function)"""
    return await agentic_handler.process_academic_query(query, user_profile=user_profile, session_context=session_context)

def should_use_agentic_advisor(query: str) -> bool:
    """Check if query should use the advanced agentic advisor (convenience function)"""
    return agentic_handler.is_complex_academic_query(query)

def get_agentic_advisor_status() -> Dict[str, Any]:
    """Get agentic advisor status (convenience function)"""
    return agentic_handler.get_advisor_status()

async def get_agentic_advisor_insights() -> Dict[str, Any]:
    """Get agentic advisor insights (convenience function)"""
    return await agentic_handler.get_advisor_insights()

# Test function
async def test_agentic_integration():
    """Test the agentic advisor integration"""
    
    test_queries = [
        {
            "query": "I'm a sophomore CS student who's completed CS18000, CS18200, and CS24000. I'm interested in AI but also want good software engineering skills. Should I choose the MI or SE track, and what courses should I plan for next semester to keep my options open?",
            "expected_complexity": True,
            "user_profile": {
                "student_id": "test_agentic",
                "completed_courses": ["CS18000", "CS18200", "CS24000"],
                "current_semester": "Fall 2024",
                "academic_goals": ["AI research", "software development"]
            }
        },
        {
            "query": "I want to graduate in exactly 3 years starting from having completed only CS18000. Create a detailed semester-by-semester plan for the Machine Intelligence track that includes summer courses.",
            "expected_complexity": True,
            "user_profile": {
                "student_id": "test_accelerated",
                "completed_courses": ["CS18000"],
                "graduation_target": "Spring 2027",
                "track": "machine_intelligence"
            }
        },
        {
            "query": "What is CS18000?", 
            "expected_complexity": False,
            "user_profile": None
        }
    ]
    
    print("🤖 Testing Agentic Academic Advisor Integration\n")
    print(f"Status: {get_agentic_advisor_status()['advisor_initialized']}\n")
    
    for i, test_case in enumerate(test_queries, 1):
        query = test_case["query"]
        print(f"📝 Test {i}: {query[:80]}...")
        
        # Check complexity classification
        is_complex = should_use_agentic_advisor(query)
        expected_complex = test_case["expected_complexity"]
        complexity_match = "✅" if is_complex == expected_complex else "❌"
        
        print(f"🧠 Should use agentic advisor: {is_complex} {complexity_match}")
        
        if agentic_handler.advisor:
            try:
                result = await process_with_agentic_advisor(query, test_case["user_profile"])
                
                if result["success"]:
                    print(f"✅ Success: {result['answer'][:150]}...")
                    print(f"🎯 Confidence: {result['confidence']:.2f}")
                    print(f"🔧 Tools: {', '.join(result['tools_used'])}")
                    print(f"🧠 Thinking Steps: {result['agentic_features']['thinking_steps']}")
                    print(f"🎓 Academic Depth: {result['processing_metadata']['academic_depth']}")
                    print(f"💡 Recommendations: {len(result['academic_guidance']['recommendations'])}")
                    
                    if result.get("enhanced_insights"):
                        print(f"🌟 Enhanced Insights: {len(result['enhanced_insights'])} generated")
                        
                else:
                    print(f"❌ Failed: {result['error']}")
                    
            except Exception as e:
                print(f"💥 Exception: {e}")
        else:
            print("⚠️ Agentic advisor not available")
        
        print("-" * 80)
    
    # Test insights
    if agentic_handler.advisor:
        insights = await get_agentic_advisor_insights()
        print("\n🎓 Advisor Insights:")
        print(f"  Capabilities: {list(insights['capabilities'].keys())}")
        print(f"  Thinking Steps: {len(insights['thinking_steps'])}")
        print(f"  Tools Available: {insights['tools_available']}")

if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    asyncio.run(test_agentic_integration())