#!/usr/bin/env python3
"""
Focused AI Agent for Academic Course Advising
=============================================

Following the 4-step process from "Building your first AI Agent: A clear path"

1. ✅ Small, clear problem: Answer specific CS course questions for Purdue students
2. ✅ Base LLM: Use existing Gemini/OpenAI integration 
3. ✅ Tools: RAG retriever, knowledge base queries, transcript analysis
4. ✅ Simple workflow: Input → Model → Tool → Result → Model loop

This agent focuses ONLY on answering academic questions and providing course guidance.
No general chat, no complex planning - just focused academic advising.
"""

import asyncio
import json
import logging
from typing import Dict, List, Any, Optional, Union
from dataclasses import dataclass
from pathlib import Path
from decimal import Decimal

# Import existing BoilerAI components
from rag.intelligent_advisor import create_intelligent_advisor, StudentContext
from rag.retriever import create_retriever
from api_gateway.db import db_query
from llm.client import LLMClient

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

@dataclass
class AgentResult:
    """Simple result structure for the focused agent"""
    answer: str
    confidence: float
    sources: List[str]
    tool_used: str
    reasoning: str

class Tool:
    """Base class for agent tools"""
    def __init__(self, name: str):
        self.name = name
    
    async def execute(self, query: str, context: Dict[str, Any]) -> Dict[str, Any]:
        raise NotImplementedError

class CourseInfoTool(Tool):
    """Tool to get course information from database"""
    
    def __init__(self):
        super().__init__("course_info")
    
    async def execute(self, query: str, context: Dict[str, Any]) -> Dict[str, Any]:
        """Get course information"""
        import re
        
        # Extract course IDs from query
        course_ids = re.findall(r'\b(CS\d+|[A-Z]+\d+)\b', query.upper())
        
        if not course_ids:
            return {"success": False, "reason": "No course ID found in query"}
        
        course_id = course_ids[0]
        
        # Query database for course info
        try:
            course_data = db_query("SELECT * FROM courses WHERE id = %s", [course_id])
            if not course_data:
                return {"success": False, "reason": f"Course {course_id} not found"}
            
            course = course_data[0]
            
            # Get additional details
            details = db_query("SELECT * FROM course_details WHERE course_id = %s", [course_id])
            prereqs = db_query("""
                SELECT kind, expr FROM prereqs 
                WHERE dst_course = %s
            """, [course_id])
            
            # Extract prerequisite courses from JSON expressions
            prerequisite_courses = []
            for prereq in prereqs:
                if prereq["kind"] == "allof":
                    expr = prereq["expr"]
                    if isinstance(expr, list):
                        for course_group in expr:
                            if isinstance(course_group, list):
                                prerequisite_courses.extend(course_group)
                            else:
                                prerequisite_courses.append(course_group)
            
            result = {
                "success": True,
                "course_id": course_id,
                "title": course.get("title", ""),
                "credits": course.get("credits", 0),
                "description": details[0].get("description", "") if details else "",
                "prerequisites": prerequisite_courses,
                "raw_data": convert_decimals(course)
            }
            
            return result
            
        except Exception as e:
            logger.error(f"Database error: {e}")
            return {"success": False, "reason": f"Database error: {str(e)}"}

class KnowledgeBaseTool(Tool):
    """Tool to search the knowledge base using RAG"""
    
    def __init__(self, database_url: str, qdrant_url: str, data_dir: Path):
        super().__init__("knowledge_base")
        self.advisor = create_intelligent_advisor(
            database_url=database_url,
            qdrant_url=qdrant_url,
            data_dir=data_dir,
            embedding_provider="local"
        )
    
    async def execute(self, query: str, context: Dict[str, Any]) -> Dict[str, Any]:
        """Search knowledge base using RAG"""
        try:
            # Create student context if available
            student_context = None
            if context.get("user_profile"):
                profile = context["user_profile"]
                student_context = StudentContext(
                    student_id=profile.get("student_id"),
                    completed_courses=profile.get("completed_courses", []),
                    current_semester=profile.get("current_semester"),
                    track=profile.get("track"),
                    gpa=profile.get("gpa")
                )
            
            # Use intelligent advisor
            response = await self.advisor.ask(query, student_context)
            
            return {
                "success": True,
                "answer": response.answer,
                "confidence": response.confidence,
                "sources": [f"{src.get('type', 'unknown')}: {src.get('text', '')[:100]}..." 
                           for src in response.sources],
                "reasoning_level": response.reasoning_level.value,
                "recommendations": response.recommendations
            }
            
        except Exception as e:
            logger.error(f"Knowledge base error: {e}")
            return {"success": False, "reason": f"Knowledge base error: {str(e)}"}

class PrerequisiteCheckTool(Tool):
    """Tool to check prerequisites for courses"""
    
    def __init__(self):
        super().__init__("prerequisite_check")
    
    async def execute(self, query: str, context: Dict[str, Any]) -> Dict[str, Any]:
        """Check if student can take a course based on prerequisites"""
        import re
        
        # Extract course ID
        course_ids = re.findall(r'\b(CS\d+|[A-Z]+\d+)\b', query.upper())
        if not course_ids:
            return {"success": False, "reason": "No course ID found"}
        
        course_id = course_ids[0]
        
        try:
            # Get prerequisites
            prereqs = db_query("""
                SELECT kind, expr, min_grade 
                FROM prereqs 
                WHERE dst_course = %s
            """, [course_id])
            
            if not prereqs:
                return {
                    "success": True,
                    "course_id": course_id,
                    "can_take": True,
                    "message": f"{course_id} has no prerequisites"
                }
            
            # Check against student's completed courses
            completed_courses = context.get("user_profile", {}).get("completed_courses", [])
            
            # Extract required courses from JSON expressions
            required_courses = []
            for prereq in prereqs:
                if prereq["kind"] == "allof":
                    expr = prereq["expr"]
                    if isinstance(expr, list):
                        for course_group in expr:
                            if isinstance(course_group, list):
                                required_courses.extend(course_group)
                            else:
                                required_courses.append(course_group)
            
            missing_prereqs = [course for course in required_courses if course not in completed_courses]
            
            can_take = len(missing_prereqs) == 0
            
            return {
                "success": True,
                "course_id": course_id,
                "can_take": can_take,
                "required_prerequisites": required_courses,
                "missing_prerequisites": missing_prereqs,
                "message": f"You {'can' if can_take else 'cannot'} take {course_id}"
            }
            
        except Exception as e:
            logger.error(f"Prerequisite check error: {e}")
            return {"success": False, "reason": f"Error checking prerequisites: {str(e)}"}

class FocusedAcademicAgent:
    """
    Simple, focused AI agent for academic course advising.
    Follows the model → tool → result → model loop.
    """
    
    def __init__(self, 
                 database_url: str,
                 qdrant_url: str = "http://localhost:6333",
                 data_dir: Union[str, Path] = "packs/CS",
                 llm_provider: str = "gemini",
                 api_key: Optional[str] = None):
        
        self.database_url = database_url
        self.data_dir = Path(data_dir) if isinstance(data_dir, str) else data_dir
        
        # Initialize LLM client
        self.llm_client = LLMClient(
            provider=llm_provider,
            api_key=api_key
        )
        
        # Initialize tools
        self.tools = {
            "course_info": CourseInfoTool(),
            "knowledge_base": KnowledgeBaseTool(database_url, qdrant_url, self.data_dir),
            "prerequisite_check": PrerequisiteCheckTool()
        }
        
        # System prompt for focused academic advising
        self.system_prompt = """You are a focused academic advisor for Purdue CS students.

Your ONLY job is to answer specific questions about:
- Course information (descriptions, credits, prerequisites)
- Academic planning and course selection
- Degree requirements and graduation paths

You have access to these tools:
1. course_info: Get detailed information about a specific course
2. knowledge_base: Search academic documents and policies
3. prerequisite_check: Check if a student can take a course

IMPORTANT RULES:
- Stay focused on academic topics only
- Always use tools when you need specific information
- Be specific and helpful in your responses
- If you can't answer with available tools, say so
- Don't make up information

Format your tool calls as: USE_TOOL: tool_name"""

    async def process_query(self, query: str, user_context: Optional[Dict[str, Any]] = None) -> AgentResult:
        """
        Main agent loop: Input → Model → Tool → Result → Model
        """
        context = user_context or {}
        
        # Step 1: Let model decide what tool to use
        tool_decision = await self._decide_tool(query, context)
        
        if tool_decision["needs_tool"]:
            # Step 2: Execute the tool
            tool_result = await self._execute_tool(tool_decision["tool"], query, context)
            
            # Step 3: Let model generate final response with tool result
            final_response = await self._generate_response(query, tool_result, context)
        else:
            # Direct response without tools
            final_response = await self._generate_direct_response(query, context)
        
        return final_response
    
    async def _decide_tool(self, query: str, context: Dict[str, Any]) -> Dict[str, Any]:
        """Let the model decide which tool to use"""
        
        prompt = f"""{self.system_prompt}

Student question: "{query}"

Analyze this question and decide:
1. Do you need to use a tool to answer this question properly?
2. If yes, which tool should you use?

Available tools:
- course_info: For specific course details (CS18000, CS25000, etc.)
- knowledge_base: For general academic policies, degree requirements
- prerequisite_check: To check if student can take a specific course

Respond with JSON:
{{"needs_tool": true/false, "tool": "tool_name", "reasoning": "why this tool"}}"""

        try:
            response = await self.llm_client.generate_response(prompt)
            
            # Parse JSON response
            import re
            json_match = re.search(r'\{.*\}', response, re.DOTALL)
            if json_match:
                decision = json.loads(json_match.group())
                return decision
            else:
                # Fallback logic
                return self._fallback_tool_decision(query)
                
        except Exception as e:
            logger.error(f"Tool decision error: {e}")
            return self._fallback_tool_decision(query)
    
    def _fallback_tool_decision(self, query: str) -> Dict[str, Any]:
        """Simple fallback logic for tool selection"""
        query_lower = query.lower()
        
        # Course info patterns
        if any(word in query_lower for word in ["course", "cs", "credits", "description"]):
            import re
            if re.search(r'\b(CS\d+|[A-Z]+\d+)\b', query.upper()):
                return {"needs_tool": True, "tool": "course_info", "reasoning": "Course ID detected"}
        
        # Prerequisite patterns
        if any(word in query_lower for word in ["prerequisite", "prereq", "can i take", "ready for"]):
            return {"needs_tool": True, "tool": "prerequisite_check", "reasoning": "Prerequisite question"}
        
        # General knowledge patterns
        if any(word in query_lower for word in ["graduation", "degree", "requirements", "track", "major"]):
            return {"needs_tool": True, "tool": "knowledge_base", "reasoning": "General academic question"}
        
        return {"needs_tool": False, "tool": None, "reasoning": "Simple question, no tools needed"}
    
    async def _execute_tool(self, tool_name: str, query: str, context: Dict[str, Any]) -> Dict[str, Any]:
        """Execute the selected tool"""
        if tool_name not in self.tools:
            return {"success": False, "reason": f"Tool {tool_name} not available"}
        
        tool = self.tools[tool_name]
        result = await tool.execute(query, context)
        
        logger.info(f"Tool {tool_name} executed: {result.get('success', False)}")
        return result
    
    async def _generate_response(self, query: str, tool_result: Dict[str, Any], context: Dict[str, Any]) -> AgentResult:
        """Generate final response using tool results"""
        
        prompt = f"""{self.system_prompt}

Student question: "{query}"

Tool result: {json.dumps(tool_result, indent=2)}

Based on the tool result, provide a helpful, accurate answer to the student's question.
Be specific and include relevant details from the tool result.
If the tool failed, explain what went wrong and suggest alternatives.

Keep your response focused and academic."""

        try:
            response = await self.llm_client.generate_response(prompt)
            
            confidence = 0.9 if tool_result.get("success") else 0.3
            sources = tool_result.get("sources", [f"Tool: {tool_result.get('tool_used', 'unknown')}"])
            
            return AgentResult(
                answer=response,
                confidence=confidence,
                sources=sources,
                tool_used=tool_result.get("tool_used", "unknown"),
                reasoning=f"Used tool and generated response: {tool_result.get('success', False)}"
            )
            
        except Exception as e:
            logger.error(f"Response generation error: {e}")
            return AgentResult(
                answer=f"I apologize, but I encountered an error while processing your question: {str(e)}",
                confidence=0.1,
                sources=[],
                tool_used="none",
                reasoning=f"Error in response generation: {str(e)}"
            )
    
    async def _generate_direct_response(self, query: str, context: Dict[str, Any]) -> AgentResult:
        """Generate response without tools for simple questions"""
        
        prompt = f"""{self.system_prompt}

Student question: "{query}"

This appears to be a simple question that doesn't require accessing specific data.
Provide a helpful response based on general CS academic knowledge.
If you need specific information to answer properly, explain what tools would be needed.

Keep your response focused and academic."""

        try:
            response = await self.llm_client.generate_response(prompt)
            
            return AgentResult(
                answer=response,
                confidence=0.7,
                sources=["General academic knowledge"],
                tool_used="none",
                reasoning="Direct response without tools"
            )
            
        except Exception as e:
            logger.error(f"Direct response error: {e}")
            return AgentResult(
                answer="I apologize, but I'm having technical difficulties. Please try again.",
                confidence=0.1,
                sources=[],
                tool_used="none",
                reasoning=f"Error in direct response: {str(e)}"
            )

# Example usage and testing
async def main():
    """Test the focused agent with sample questions"""
    
    import os
    
    # Configuration
    database_url = os.getenv('DATABASE_URL', 'postgresql://app:app@localhost:5432/boilerai')
    qdrant_url = os.getenv('QDRANT_URL', 'http://localhost:6333')
    api_key = os.getenv('GEMINI_API_KEY')
    
    # Create agent
    agent = FocusedAcademicAgent(
        database_url=database_url,
        qdrant_url=qdrant_url,
        llm_provider="gemini",
        api_key=api_key
    )
    
    # Test questions
    test_questions = [
        "What is CS18000?",
        "Can I take CS38100 if I completed CS25000 and CS25100?",
        "What are the prerequisites for CS24000?",
        "What courses do I need for the Machine Intelligence track?",
        "How many credits is CS18200?"
    ]
    
    print("🤖 Testing Focused Academic Agent\n")
    
    # Sample user context
    user_context = {
        "user_profile": {
            "student_id": "test_student",
            "completed_courses": ["CS18000", "CS18200", "CS24000", "CS25000", "CS25100"],
            "current_semester": "Fall 2024",
            "track": "machine_intelligence",
            "gpa": 3.5
        }
    }
    
    for i, question in enumerate(test_questions, 1):
        print(f"📝 Question {i}: {question}")
        
        try:
            result = await agent.process_query(question, user_context)
            
            print(f"✅ Answer: {result.answer}")
            print(f"🎯 Confidence: {result.confidence:.2f}")
            print(f"🔧 Tool Used: {result.tool_used}")
            print(f"💭 Reasoning: {result.reasoning}")
            if result.sources:
                print(f"📚 Sources: {', '.join(result.sources[:2])}")
            print("-" * 80)
            
        except Exception as e:
            print(f"❌ Error: {e}")
            print("-" * 80)

if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    asyncio.run(main())