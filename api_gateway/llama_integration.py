"""
Llama Model Integration for BoilerAI
===================================

Integration of the Llama-powered focused agent with comprehensive training on all BoilerAI features.
This provides a more sophisticated AI experience with better understanding of academic contexts.
"""

import os
import logging
import asyncio
from typing import Dict, List, Any, Optional
from pathlib import Path

try:
    from llama_focused_agent import LlamaAgent, LlamaAgentResult
    LLAMA_AVAILABLE = True
except ImportError as e:
    LLAMA_AVAILABLE = False
    print(f"Llama integration not available: {e}")

logger = logging.getLogger(__name__)

class LlamaBoilerAIHandler:
    """Handler for Llama-powered BoilerAI agent with comprehensive feature training"""
    
    def __init__(self):
        # Configuration from environment
        self.database_url = os.getenv('DATABASE_URL', 'postgresql://app:app@localhost:5432/boilerai')
        self.qdrant_url = os.getenv('QDRANT_URL', 'http://localhost:6333')
        self.data_dir = Path('packs/CS')
        
        # Llama model configuration
        self.llama_model = os.getenv('LLAMA_MODEL', 'microsoft/DialoGPT-medium')
        self.device = os.getenv('LLAMA_DEVICE', 'auto')
        
        # Initialize the Llama agent
        self.agent = None
        self.initialization_error = None
        self._initialize_agent()
    
    def _initialize_agent(self):
        """Initialize the Llama agent with error handling"""
        if not LLAMA_AVAILABLE:
            self.initialization_error = "Llama dependencies not available. Install with: pip install transformers sentence-transformers torch"
            logger.error(self.initialization_error)
            return
        
        try:
            logger.info(f"Initializing Llama agent with model: {self.llama_model}")
            self.agent = LlamaAgent(
                database_url=self.database_url,
                qdrant_url=self.qdrant_url,
                data_dir=self.data_dir,
                model_name=self.llama_model,
                device=self.device
            )
            logger.info("Llama BoilerAI agent initialized successfully")
            
        except Exception as e:
            self.initialization_error = f"Failed to initialize Llama agent: {str(e)}"
            logger.error(self.initialization_error)
            self.agent = None
    
    async def process_academic_query(self, 
                                   query: str,
                                   user_id: str = None,
                                   user_profile: Dict[str, Any] = None,
                                   session_context: Dict[str, Any] = None) -> Dict[str, Any]:
        """
        Process academic query using Llama agent with comprehensive BoilerAI training
        
        Args:
            query: Student's academic question
            user_id: Optional user identifier
            user_profile: User's academic profile (completed courses, track, etc.)
            session_context: Additional session context
            
        Returns:
            Comprehensive response with Llama-powered insights
        """
        if not self.agent:
            return {
                "success": False,
                "error": self.initialization_error or "Llama agent not available",
                "fallback_recommended": True,
                "agent_type": "llama_unavailable"
            }
        
        try:
            # Prepare comprehensive user context
            user_context = self._prepare_user_context(user_profile, session_context)
            
            # Process query with Llama agent
            result: LlamaAgentResult = await self.agent.process_query(query, user_context)
            
            # Format comprehensive response
            response = {
                "success": True,
                "answer": result.answer,
                "confidence": result.confidence,
                "tools_used": result.tools_used,
                "reasoning_chain": result.reasoning_chain,
                "sources": result.sources,
                "agent_type": "llama_boilerai",
                "llama_features": {
                    "feature_coverage": result.feature_coverage,
                    "personalization_score": result.personalization_score,
                    "model_name": self.llama_model,
                    "training_features": self._get_training_features()
                },
                "query": query,
                "processing_metadata": {
                    "user_id": user_id,
                    "has_user_profile": bool(user_profile),
                    "personalized": result.personalization_score > 0.3,
                    "comprehensive_coverage": sum(result.feature_coverage.values()) / len(result.feature_coverage) > 0.5
                }
            }
            
            # Add enhanced insights
            if result.personalization_score > 0.5:
                response["insights"] = self._generate_personalized_insights(user_profile, result)
            
            # Add follow-up suggestions
            response["follow_up_suggestions"] = self._generate_follow_up_suggestions(query, result, user_profile)
            
            logger.info(f"Llama agent processed query successfully. Tools: {result.tools_used}, Personalization: {result.personalization_score:.2f}")
            return response
            
        except Exception as e:
            logger.error(f"Llama agent query processing failed: {e}")
            return {
                "success": False,
                "error": f"Llama processing failed: {str(e)}",
                "fallback_recommended": True,
                "query": query,
                "agent_type": "llama_error"
            }
    
    def _prepare_user_context(self, user_profile: Dict[str, Any], session_context: Dict[str, Any]) -> Dict[str, Any]:
        """Prepare comprehensive user context for Llama processing"""
        context = {}
        
        if user_profile:
            context["user_profile"] = {
                "student_id": user_profile.get("student_id"),
                "completed_courses": user_profile.get("completed_courses", []),
                "current_semester": user_profile.get("current_semester"),
                "track": user_profile.get("track"),
                "gpa": user_profile.get("gpa"),
                "graduation_target": user_profile.get("graduation_target"),
                "academic_interests": user_profile.get("academic_interests", []),
                "career_goals": user_profile.get("career_goals")
            }
        
        if session_context:
            context["session"] = {
                "conversation_history": session_context.get("conversation_history", []),
                "current_focus": session_context.get("current_focus"),
                "academic_context": session_context.get("academic_context")
            }
        
        return context
    
    def _get_training_features(self) -> List[str]:
        """Get list of BoilerAI features the Llama model was trained on"""
        return [
            "complete_course_catalog",
            "prerequisite_checking",
            "track_comparison_mi_se",
            "academic_planning",
            "degree_requirements",
            "policy_knowledge",
            "personalized_recommendations",
            "transcript_analysis",
            "graduation_planning",
            "semester_scheduling"
        ]
    
    def _generate_personalized_insights(self, user_profile: Dict[str, Any], result: LlamaAgentResult) -> List[str]:
        """Generate personalized insights based on user profile and results"""
        insights = []
        
        if user_profile:
            completed_count = len(user_profile.get("completed_courses", []))
            track = user_profile.get("track")
            
            if completed_count < 5:
                insights.append("You're in the early stages of the CS program. Focus on building strong fundamentals.")
            elif completed_count < 10:
                insights.append("You're making good progress. Consider choosing your track soon.")
            else:
                insights.append("You're well into the program. Consider advanced electives and specializations.")
            
            if track == "machine_intelligence":
                insights.append("Your MI track choice aligns well with current AI/ML industry trends.")
            elif track == "software_engineering":
                insights.append("The SE track provides excellent preparation for industry software development roles.")
            
            # Add insights based on feature coverage
            if result.feature_coverage.get("academic_planning", 0) > 0.7:
                insights.append("I've provided comprehensive planning guidance based on your academic progress.")
        
        return insights
    
    def _generate_follow_up_suggestions(self, query: str, result: LlamaAgentResult, user_profile: Dict[str, Any]) -> List[str]:
        """Generate intelligent follow-up suggestions"""
        suggestions = []
        query_lower = query.lower()
        
        # Query-specific suggestions
        if "prerequisite" in query_lower:
            suggestions.append("Would you like me to check prerequisites for other courses you're considering?")
            suggestions.append("I can help you plan a course sequence that meets all prerequisites.")
        
        if "track" in query_lower:
            suggestions.append("Would you like a detailed comparison of course requirements between tracks?")
            suggestions.append("I can help you explore career paths for each track.")
        
        if "course" in query_lower and any(tool == "course_info" for tool in result.tools_used):
            suggestions.append("Would you like to see similar courses or related electives?")
            suggestions.append("I can check if this course fits into your graduation timeline.")
        
        # Profile-based suggestions
        if user_profile:
            completed = user_profile.get("completed_courses", [])
            if len(completed) > 0:
                suggestions.append("Based on your completed courses, I can recommend your next semester's courses.")
            
            if not user_profile.get("track"):
                suggestions.append("Would you like help choosing between the MI and SE tracks?")
        
        # Default suggestions if none were generated
        if not suggestions:
            suggestions.extend([
                "I can help you with course planning, prerequisites, or track selection.",
                "Would you like information about degree requirements or graduation planning?"
            ])
        
        return suggestions[:3]  # Limit to 3 suggestions
    
    def is_complex_academic_query(self, query: str) -> bool:
        """
        Determine if a query requires the advanced Llama agent vs simpler alternatives
        
        Llama agent is best for:
        - Complex multi-step planning
        - Personalized recommendations
        - Track comparisons and analysis
        - Comprehensive academic guidance
        """
        query_lower = query.lower()
        
        # Complex planning indicators
        complex_indicators = [
            "plan", "sequence", "timeline", "graduate", "recommend", "suggest",
            "compare", "difference", "vs", "versus", "better", "choose",
            "track", "mi", "se", "machine intelligence", "software engineering",
            "career", "path", "future", "specialization", "concentration"
        ]
        
        # Multi-concept queries (likely complex)
        concept_count = sum(1 for indicator in complex_indicators if indicator in query_lower)
        
        # Long queries are often complex
        word_count = len(query_lower.split())
        
        # Decision criteria
        return (
            concept_count >= 2 or  # Multiple concepts
            word_count > 10 or     # Long query
            "plan" in query_lower or  # Planning queries
            "recommend" in query_lower or  # Recommendation queries
            ("track" in query_lower and ("mi" in query_lower or "se" in query_lower))  # Track comparisons
        )
    
    def get_agent_status(self) -> Dict[str, Any]:
        """Get comprehensive status of the Llama agent"""
        status = {
            "llama_available": LLAMA_AVAILABLE,
            "agent_initialized": self.agent is not None,
            "model_name": self.llama_model,
            "device": self.device,
            "database_url": self.database_url,
            "qdrant_url": self.qdrant_url,
            "data_directory": str(self.data_dir)
        }
        
        if self.initialization_error:
            status["error"] = self.initialization_error
        
        if self.agent:
            status["training_features"] = self._get_training_features()
            status["knowledge_base_categories"] = list(self.agent.knowledge_base.keys()) if hasattr(self.agent, 'knowledge_base') else []
            status["available_tools"] = list(self.agent.tools.keys()) if hasattr(self.agent, 'tools') else []
            status["training_examples"] = len(self.agent.training_data) if hasattr(self.agent, 'training_data') else 0
        
        return status
    
    async def get_training_insights(self) -> Dict[str, Any]:
        """Get insights about the Llama model's training on BoilerAI features"""
        if not self.agent:
            return {"available": False, "reason": "Agent not initialized"}
        
        try:
            insights = {
                "available": True,
                "training_data_stats": {
                    "total_examples": len(self.agent.training_data),
                    "categories": {},
                    "feature_distribution": {}
                },
                "knowledge_base_stats": {
                    "courses": len(self.agent.knowledge_base.get("courses", {})),
                    "tracks": len(self.agent.knowledge_base.get("tracks", {})),
                    "prerequisites": len(self.agent.knowledge_base.get("prerequisites", {})),
                    "policies": len(self.agent.knowledge_base.get("policies", {}))
                },
                "capabilities": self._get_training_features()
            }
            
            # Analyze training data distribution
            for example in self.agent.training_data:
                category = example.category
                insights["training_data_stats"]["categories"][category] = insights["training_data_stats"]["categories"].get(category, 0) + 1
                
                for feature in example.features_used:
                    insights["training_data_stats"]["feature_distribution"][feature] = insights["training_data_stats"]["feature_distribution"].get(feature, 0) + 1
            
            return insights
            
        except Exception as e:
            return {"available": False, "error": str(e)}

# Global handler instance
llama_handler = LlamaBoilerAIHandler()

# Convenience functions for API integration
async def process_with_llama_agent(query: str, user_profile: Dict[str, Any] = None, session_context: Dict[str, Any] = None) -> Dict[str, Any]:
    """Process query with Llama agent (convenience function)"""
    return await llama_handler.process_academic_query(query, user_profile=user_profile, session_context=session_context)

def should_use_llama_agent(query: str) -> bool:
    """Check if query should use the advanced Llama agent (convenience function)"""
    return llama_handler.is_complex_academic_query(query)

def get_llama_agent_status() -> Dict[str, Any]:
    """Get Llama agent status (convenience function)"""
    return llama_handler.get_agent_status()

async def get_llama_training_insights() -> Dict[str, Any]:
    """Get Llama training insights (convenience function)"""
    return await llama_handler.get_training_insights()

# Test function
async def test_llama_integration():
    """Test the Llama integration with comprehensive queries"""
    
    test_queries = [
        {
            "query": "I want to graduate in 3 years with the Machine Intelligence track. What courses should I plan?",
            "expected_complexity": True,
            "expected_tools": ["planning_tool", "track_comparison", "knowledge_base"]
        },
        {
            "query": "Compare the MI and SE tracks for someone interested in both AI and software development",
            "expected_complexity": True,
            "expected_tools": ["track_comparison", "knowledge_base"]
        },
        {
            "query": "What is CS18000?",
            "expected_complexity": False,
            "expected_tools": ["course_info"]
        },
        {
            "query": "Based on my completed courses, recommend what I should take next semester to stay on track for graduation",
            "expected_complexity": True,
            "expected_tools": ["planning_tool", "prerequisite_check", "knowledge_base"]
        }
    ]
    
    user_profile = {
        "student_id": "test_llama",
        "completed_courses": ["CS18000", "CS18200", "CS24000", "CS25000", "CS25100"],
        "current_semester": "Fall 2024",
        "track": None,  # Undecided
        "gpa": 3.7,
        "graduation_target": "Spring 2026",
        "academic_interests": ["AI", "Software Development"],
        "career_goals": ["Machine Learning Engineer"]
    }
    
    print("🦙 Testing Llama Integration with BoilerAI\n")
    print(f"Status: {get_llama_agent_status()['agent_initialized']}\n")
    
    for i, test_case in enumerate(test_queries, 1):
        query = test_case["query"]
        print(f"📝 Test {i}: {query}")
        
        # Check complexity classification
        is_complex = should_use_llama_agent(query)
        expected_complex = test_case["expected_complexity"]
        complexity_match = "✅" if is_complex == expected_complex else "❌"
        
        print(f"🧠 Complexity: {is_complex} {complexity_match}")
        
        if llama_handler.agent:
            try:
                result = await process_with_llama_agent(query, user_profile)
                
                if result["success"]:
                    print(f"✅ Success: {result['answer'][:100]}...")
                    print(f"🎯 Confidence: {result['confidence']:.2f}")
                    print(f"🔧 Tools: {', '.join(result['tools_used'])}")
                    print(f"🌟 Personalization: {result['llama_features']['personalization_score']:.2f}")
                    print(f"📊 Feature Coverage: {sum(result['llama_features']['feature_coverage'].values()):.1f}")
                    
                    if result.get("insights"):
                        print(f"💡 Insights: {len(result['insights'])} generated")
                        
                else:
                    print(f"❌ Failed: {result['error']}")
                    
            except Exception as e:
                print(f"💥 Exception: {e}")
        else:
            print("⚠️ Llama agent not available")
        
        print("-" * 80)
    
    # Test training insights
    if llama_handler.agent:
        insights = await get_llama_training_insights()
        print("\n📚 Training Insights:")
        print(f"  Total Examples: {insights['training_data_stats']['total_examples']}")
        print(f"  Categories: {list(insights['training_data_stats']['categories'].keys())}")
        print(f"  Knowledge Base: {insights['knowledge_base_stats']}")

if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    asyncio.run(test_llama_integration())