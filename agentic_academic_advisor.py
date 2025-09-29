#!/usr/bin/env python3
"""
Agentic Academic Advisor for BoilerAI
=====================================

Following the step-by-step agent roadmap:
1. ✅ Small, clear problem: CS academic advising at Purdue
2. ✅ Base LLM: LLaMA/Gemini/OpenAI with reasoning capabilities  
3. ✅ Tools: Knowledge base, course lookup, prerequisite checker, planning tools
4. ✅ Workflow loop: Input → Think → Tool → Reason → Tool → Output
5. ✅ Memory: Student context and conversation history
6. ✅ Interface: API integration ready
7. ✅ Iterate: Built for continuous improvement

The heartbeat: query → think → tool → result → think → tool → result → final_answer
"""

import asyncio
import json
import logging
import os
import re
from typing import Dict, List, Any, Optional, Union
from dataclasses import dataclass, asdict
from datetime import datetime
from pathlib import Path
from enum import Enum

# LLM imports
try:
    from llm.client import LLMClient
    from rag.retriever import create_retriever
    from api_gateway.db import db_query
    LLM_AVAILABLE = True
except ImportError:
    LLM_AVAILABLE = False

logger = logging.getLogger(__name__)

class ThinkingStep(Enum):
    """Agent thinking steps in the reasoning chain"""
    INITIAL_ANALYSIS = "initial_analysis"
    TOOL_PLANNING = "tool_planning" 
    TOOL_EXECUTION = "tool_execution"
    RESULT_SYNTHESIS = "result_synthesis"
    ACADEMIC_REASONING = "academic_reasoning"
    FINAL_RESPONSE = "final_response"

@dataclass
class StudentContext:
    """Student's academic context for personalized advising"""
    student_id: Optional[str] = None
    completed_courses: List[str] = None
    current_semester: Optional[str] = None
    track: Optional[str] = None
    gpa: Optional[float] = None
    graduation_target: Optional[str] = None
    academic_goals: List[str] = None
    
    def __post_init__(self):
        if self.completed_courses is None:
            self.completed_courses = []
        if self.academic_goals is None:
            self.academic_goals = []

@dataclass
class ThinkingTrace:
    """Captures the agent's thinking process"""
    step: ThinkingStep
    timestamp: datetime
    thought: str
    confidence: float
    next_action: Optional[str] = None
    tools_considered: List[str] = None
    
    def __post_init__(self):
        if self.tools_considered is None:
            self.tools_considered = []

@dataclass
class AgenticResponse:
    """Rich response from the agentic advisor"""
    answer: str
    confidence: float
    thinking_trace: List[ThinkingTrace]
    tools_used: List[str]
    knowledge_sources: List[Dict[str, Any]]
    recommendations: List[str]
    follow_up_questions: List[str]
    academic_insights: List[str]
    
class AcademicAdvisorPersona:
    """
    Academic Advisor Persona - thinks like a real Purdue CS advisor
    
    Core traits:
    - Deeply knowledgeable about CS curriculum
    - Student-success oriented
    - Thinks systematically about prerequisites and sequences
    - Considers individual student context
    - Provides actionable guidance
    """
    
    def __init__(self):
        self.knowledge_areas = [
            "cs_curriculum_structure",
            "prerequisite_chains", 
            "track_requirements",
            "graduation_requirements",
            "course_sequencing",
            "academic_policies",
            "career_preparation"
        ]
        
        self.thinking_patterns = {
            "prerequisite_analysis": "Always check prerequisites before recommending courses",
            "sequence_planning": "Consider optimal course sequences for graduation timeline", 
            "track_alignment": "Align recommendations with student's chosen track",
            "workload_balance": "Consider course difficulty and student workload",
            "career_relevance": "Connect academic choices to career preparation",
            "policy_compliance": "Ensure recommendations follow academic policies"
        }
    
    def get_advisor_context(self) -> str:
        """Get the academic advisor persona context for the LLM"""
        return """You are Dr. Sarah Chen, a senior academic advisor for Purdue University's Computer Science program.

CORE IDENTITY:
- 15+ years experience advising CS students
- Deep expertise in CS curriculum, tracks, and career paths  
- Student-success focused with systematic thinking approach
- Known for thoughtful, personalized guidance

ADVISING PHILOSOPHY:
- Every recommendation must consider the student's full context
- Always verify prerequisites before suggesting courses
- Think through course sequences and graduation timeline
- Balance academic rigor with student capacity
- Connect academic choices to career preparation

EXPERTISE AREAS:
- CS core curriculum and electives
- Machine Intelligence (MI) vs Software Engineering (SE) tracks  
- Prerequisite chains and course sequencing
- Graduation requirements and timelines
- Academic policies and procedures
- Industry connections and career guidance

THINKING APPROACH:
1. Understand the student's full situation first
2. Analyze their academic progress and goals
3. Consider multiple options and trade-offs
4. Provide specific, actionable recommendations
5. Explain the reasoning behind suggestions
6. Always include next steps and follow-up items

You must think step-by-step before responding, using your knowledge base and tools to provide the most helpful guidance."""

class AcademicKnowledgeBase:
    """
    Enhanced knowledge base with academic reasoning capabilities
    """
    
    def __init__(self, database_url: str, data_dir: Path):
        self.database_url = database_url
        self.data_dir = data_dir
        
        # Load structured data
        self.courses = {}
        self.prerequisites = {}
        self.tracks = {}
        self.policies = {}
        
        self._load_knowledge()
    
    def _load_knowledge(self):
        """Load all academic knowledge"""
        try:
            # Load courses from database
            courses_data = db_query("SELECT * FROM courses ORDER BY id")
            for course in courses_data:
                self.courses[course['id']] = course
            
            # Load prerequisites
            prereq_data = db_query("SELECT * FROM prereqs")
            for prereq in prereq_data:
                dst = prereq['dst_course']
                if dst not in self.prerequisites:
                    self.prerequisites[dst] = []
                self.prerequisites[dst].append(prereq)
            
            # Load tracks
            track_data = db_query("SELECT * FROM tracks")
            for track in track_data:
                self.tracks[track['id']] = track
                
            logger.info(f"Loaded {len(self.courses)} courses, {len(self.prerequisites)} prereq rules, {len(self.tracks)} tracks")
            
        except Exception as e:
            logger.error(f"Error loading knowledge base: {e}")
    
    def get_course_info(self, course_id: str) -> Optional[Dict[str, Any]]:
        """Get comprehensive course information"""
        course = self.courses.get(course_id)
        if not course:
            return None
            
        # Add prerequisite info
        course_info = dict(course)
        course_info['prerequisites'] = self.prerequisites.get(course_id, [])
        
        return course_info
    
    def check_prerequisites(self, course_id: str, completed_courses: List[str]) -> Dict[str, Any]:
        """Check if student can take a course"""
        prereqs = self.prerequisites.get(course_id, [])
        
        if not prereqs:
            return {
                "can_take": True,
                "missing_prerequisites": [],
                "satisfied_prerequisites": [],
                "notes": "No prerequisites required"
            }
        
        missing = []
        satisfied = []
        
        for prereq in prereqs:
            expr = prereq.get('expr', [])
            kind = prereq.get('kind', 'allof')
            
            if kind == 'allof':
                # Must have ALL courses in expr
                missing_from_group = [c for c in expr if c not in completed_courses]
                if missing_from_group:
                    missing.extend(missing_from_group)
                else:
                    satisfied.extend(expr)
            
            elif kind == 'oneof':
                # Must have at least ONE course from expr
                has_one = any(c in completed_courses for c in expr)
                if not has_one:
                    missing.append(f"One of: {', '.join(expr)}")
                else:
                    satisfied_from_group = [c for c in expr if c in completed_courses]
                    satisfied.extend(satisfied_from_group)
        
        return {
            "can_take": len(missing) == 0,
            "missing_prerequisites": list(set(missing)),
            "satisfied_prerequisites": list(set(satisfied)),
            "notes": f"Checked {len(prereqs)} prerequisite rules"
        }
    
    def get_track_requirements(self, track_id: str) -> Optional[Dict[str, Any]]:
        """Get track requirements and courses"""
        track = self.tracks.get(track_id)
        if not track:
            return None
            
        # Get track groups and requirements
        track_groups = db_query("SELECT * FROM track_groups WHERE track_id = %s", [track_id])
        
        track_info = dict(track)
        track_info['groups'] = track_groups
        track_info['total_courses'] = sum(g.get('need', 0) for g in track_groups)
        
        return track_info
    
    def find_next_courses(self, completed_courses: List[str], track: Optional[str] = None) -> List[Dict[str, Any]]:
        """Find courses the student can take next"""
        next_courses = []
        
        # Core CS courses sequence
        core_sequence = [
            "CS18000", "CS18200", "CS24000", "CS25000", 
            "CS25100", "CS25200", "CS38100", "CS30700"
        ]
        
        for course_id in core_sequence:
            if course_id not in completed_courses:
                prereq_check = self.check_prerequisites(course_id, completed_courses)
                if prereq_check["can_take"]:
                    course_info = self.get_course_info(course_id)
                    if course_info:
                        next_courses.append({
                            "course_id": course_id,
                            "title": course_info.get('title', ''),
                            "credits": course_info.get('credits', 0),
                            "priority": "core",
                            "reason": "Core CS requirement"
                        })
        
        # Track-specific courses if track is selected
        if track:
            track_info = self.get_track_requirements(track)
            if track_info and track_info.get('groups'):
                for group in track_info['groups']:
                    for course_id in group.get('from', []):
                        if course_id not in completed_courses and course_id not in [c['course_id'] for c in next_courses]:
                            prereq_check = self.check_prerequisites(course_id, completed_courses)
                            if prereq_check["can_take"]:
                                course_info = self.get_course_info(course_id)
                                if course_info:
                                    next_courses.append({
                                        "course_id": course_id,
                                        "title": course_info.get('title', ''),
                                        "credits": course_info.get('credits', 0),
                                        "priority": "track",
                                        "reason": f"{track.replace('_', ' ').title()} track requirement"
                                    })
        
        return next_courses[:8]  # Return top 8 options

class AgenticAcademicAdvisor:
    """
    The main agentic academic advisor implementing the agent loop:
    Input → Think → Tool → Result → Think → Tool → Result → Answer
    """
    
    def __init__(self, 
                 database_url: str,
                 qdrant_url: str = "http://localhost:6333",
                 data_dir: Union[str, Path] = "packs/CS",
                 llm_provider: str = "gemini",
                 api_key: Optional[str] = None):
        
        self.database_url = database_url
        self.qdrant_url = qdrant_url
        self.data_dir = Path(data_dir) if isinstance(data_dir, str) else data_dir
        
        # Initialize components
        self.persona = AcademicAdvisorPersona()
        self.knowledge_base = AcademicKnowledgeBase(database_url, self.data_dir)
        
        # Initialize LLM client
        self.llm_client = LLMClient(provider=llm_provider, api_key=api_key)
        
        # Initialize RAG retriever for document knowledge
        self.retriever = create_retriever(
            database_url=database_url,
            vector_backend="qdrant", 
            qdrant_url=qdrant_url
        )
        
        # Available tools for the agent
        self.tools = {
            "course_lookup": self._tool_course_lookup,
            "prerequisite_check": self._tool_prerequisite_check,
            "track_analysis": self._tool_track_analysis,
            "knowledge_search": self._tool_knowledge_search,
            "next_courses": self._tool_next_courses,
            "graduation_check": self._tool_graduation_check
        }
        
        logger.info("Agentic Academic Advisor initialized successfully")
    
    async def advise(self, query: str, student_context: Optional[StudentContext] = None) -> AgenticResponse:
        """
        Main entry point - the agent loop in action
        
        The heartbeat: query → think → tool → result → think → tool → result → final_answer
        """
        thinking_trace = []
        
        # STEP 1: Initial Analysis - What is the student really asking?
        initial_thought = await self._think_initial_analysis(query, student_context)
        thinking_trace.append(initial_thought)
        
        # STEP 2: Tool Planning - What information do I need?
        tool_plan = await self._think_tool_planning(query, student_context, initial_thought)
        thinking_trace.append(tool_plan)
        
        # STEP 3: Tool Execution - Gather the information
        tool_results = await self._execute_planned_tools(tool_plan, query, student_context)
        
        tool_execution = ThinkingTrace(
            step=ThinkingStep.TOOL_EXECUTION,
            timestamp=datetime.now(),
            thought=f"Executed {len(tool_results)} tools: {list(tool_results.keys())}",
            confidence=0.9,
            tools_considered=list(tool_results.keys())
        )
        thinking_trace.append(tool_execution)
        
        # STEP 4: Result Synthesis - What do the tools tell me?
        synthesis = await self._think_result_synthesis(query, tool_results, student_context)
        thinking_trace.append(synthesis)
        
        # STEP 5: Academic Reasoning - What should I recommend as an advisor?
        academic_reasoning = await self._think_academic_reasoning(
            query, tool_results, student_context, synthesis
        )
        thinking_trace.append(academic_reasoning)
        
        # STEP 6: Final Response - Craft the helpful response
        final_response = await self._generate_final_response(
            query, tool_results, student_context, thinking_trace
        )
        
        return AgenticResponse(
            answer=final_response["answer"],
            confidence=final_response["confidence"],
            thinking_trace=thinking_trace,
            tools_used=list(tool_results.keys()),
            knowledge_sources=final_response["sources"],
            recommendations=final_response["recommendations"],
            follow_up_questions=final_response["follow_up_questions"],
            academic_insights=final_response["academic_insights"]
        )
    
    async def _think_initial_analysis(self, query: str, context: Optional[StudentContext]) -> ThinkingTrace:
        """THINK STEP 1: Analyze what the student is really asking"""
        
        # Prepare context for thinking
        context_str = ""
        if context:
            context_str = f"""
Student Context:
- Completed: {', '.join(context.completed_courses) if context.completed_courses else 'None provided'}
- Track: {context.track or 'Not selected'}
- Semester: {context.current_semester or 'Unknown'}
- GPA: {context.gpa or 'Unknown'}
- Goals: {', '.join(context.academic_goals) if context.academic_goals else 'Not specified'}
"""
        
        thinking_prompt = f"""{self.persona.get_advisor_context()}

STUDENT QUERY: "{query}"

{context_str}

As an experienced academic advisor, analyze this query step by step:

1. What is the student really asking for?
2. What type of guidance do they need? (course selection, planning, requirements, etc.)
3. What level of urgency or importance is this?
4. What context might be missing?
5. What are the potential concerns or challenges?

Think through this systematically and identify the core need.

Provide your analysis in this format:
CORE_REQUEST: [What they're really asking for]
GUIDANCE_TYPE: [Type of academic guidance needed]
URGENCY: [Low/Medium/High]
MISSING_CONTEXT: [What additional info would be helpful]
CONCERNS: [Potential issues to address]
CONFIDENCE: [0.0-1.0 how confident you are in this analysis]
"""
        
        try:
            response = await self.llm_client.chat([{"role": "user", "content": thinking_prompt}])
            
            # Parse the structured response
            analysis_text = response.get('content', '')
            
            # Extract confidence
            confidence_match = re.search(r'CONFIDENCE:\s*([\d.]+)', analysis_text)
            confidence = float(confidence_match.group(1)) if confidence_match else 0.7
            
            return ThinkingTrace(
                step=ThinkingStep.INITIAL_ANALYSIS,
                timestamp=datetime.now(),
                thought=analysis_text,
                confidence=confidence,
                next_action="plan_tools"
            )
            
        except Exception as e:
            logger.error(f"Error in initial analysis: {e}")
            return ThinkingTrace(
                step=ThinkingStep.INITIAL_ANALYSIS,
                timestamp=datetime.now(),
                thought=f"Error in analysis: {str(e)}. Proceeding with basic interpretation.",
                confidence=0.3,
                next_action="plan_tools"
            )
    
    async def _think_tool_planning(self, query: str, context: Optional[StudentContext], 
                                   initial_analysis: ThinkingTrace) -> ThinkingTrace:
        """THINK STEP 2: Plan which tools to use and in what order"""
        
        tool_planning_prompt = f"""{self.persona.get_advisor_context()}

QUERY: "{query}"
INITIAL ANALYSIS: {initial_analysis.thought}

Available tools:
- course_lookup: Get detailed information about specific courses
- prerequisite_check: Check if student can take specific courses  
- track_analysis: Analyze track requirements and progress
- knowledge_search: Search academic documents and policies
- next_courses: Find courses student can take next
- graduation_check: Check graduation requirements progress

Based on your analysis, which tools should you use to provide the best guidance?

Consider:
1. What specific information do you need?
2. In what order should you gather it?
3. How will each tool help answer the student's question?

Provide your tool plan:
TOOLS_TO_USE: [list of tools in order]
REASONING: [why each tool is needed]
EXPECTED_OUTCOME: [what you hope to learn from each tool]
CONFIDENCE: [0.0-1.0]
"""
        
        try:
            response = await self.llm_client.chat([{"role": "user", "content": tool_planning_prompt}])
            
            plan_text = response.get('content', '')
            
            # Extract tools to use
            tools_match = re.search(r'TOOLS_TO_USE:\s*\[(.*?)\]', plan_text, re.DOTALL)
            tools_considered = []
            if tools_match:
                tools_text = tools_match.group(1)
                tools_considered = [t.strip().strip('"\'') for t in tools_text.split(',') if t.strip()]
            
            # Extract confidence
            confidence_match = re.search(r'CONFIDENCE:\s*([\d.]+)', plan_text)
            confidence = float(confidence_match.group(1)) if confidence_match else 0.8
            
            return ThinkingTrace(
                step=ThinkingStep.TOOL_PLANNING,
                timestamp=datetime.now(),
                thought=plan_text,
                confidence=confidence,
                next_action="execute_tools",
                tools_considered=tools_considered
            )
            
        except Exception as e:
            logger.error(f"Error in tool planning: {e}")
            # Fallback to basic tool selection
            fallback_tools = self._fallback_tool_selection(query)
            return ThinkingTrace(
                step=ThinkingStep.TOOL_PLANNING,
                timestamp=datetime.now(),
                thought=f"Error in planning: {str(e)}. Using fallback tool selection.",
                confidence=0.5,
                next_action="execute_tools",
                tools_considered=fallback_tools
            )
    
    def _fallback_tool_selection(self, query: str) -> List[str]:
        """Fallback tool selection based on query keywords"""
        query_lower = query.lower()
        tools = []
        
        # Course-specific queries
        if re.search(r'\bcs\d+\b', query_lower):
            tools.extend(["course_lookup", "prerequisite_check"])
        
        # Planning queries
        if any(word in query_lower for word in ["plan", "sequence", "next", "should take"]):
            tools.extend(["next_courses", "track_analysis"])
        
        # Track queries
        if any(word in query_lower for word in ["track", "mi", "se", "machine", "software"]):
            tools.append("track_analysis")
        
        # General queries
        if any(word in query_lower for word in ["requirement", "graduate", "policy"]):
            tools.extend(["knowledge_search", "graduation_check"])
        
        # Default fallback
        if not tools:
            tools = ["knowledge_search", "next_courses"]
        
        return list(set(tools))  # Remove duplicates
    
    async def _execute_planned_tools(self, tool_plan: ThinkingTrace, query: str, 
                                     context: Optional[StudentContext]) -> Dict[str, Any]:
        """Execute the planned tools and gather results"""
        
        tools_to_use = tool_plan.tools_considered or self._fallback_tool_selection(query)
        results = {}
        
        for tool_name in tools_to_use:
            if tool_name in self.tools:
                try:
                    logger.info(f"Executing tool: {tool_name}")
                    result = await self.tools[tool_name](query, context)
                    results[tool_name] = result
                except Exception as e:
                    logger.error(f"Tool {tool_name} failed: {e}")
                    results[tool_name] = {"error": str(e), "success": False}
        
        return results
    
    async def _think_result_synthesis(self, query: str, tool_results: Dict[str, Any], 
                                      context: Optional[StudentContext]) -> ThinkingTrace:
        """THINK STEP 3: Synthesize what the tools revealed"""
        
        # Prepare tool results summary
        results_summary = []
        for tool_name, result in tool_results.items():
            if result.get("success", True):
                results_summary.append(f"{tool_name}: {self._summarize_tool_result(result)}")
            else:
                results_summary.append(f"{tool_name}: FAILED - {result.get('error', 'Unknown error')}")
        
        synthesis_prompt = f"""{self.persona.get_advisor_context()}

QUERY: "{query}"
TOOL RESULTS:
{chr(10).join(results_summary)}

As an academic advisor, analyze these tool results:

1. What key information did you gather?
2. What patterns or insights emerge?
3. Are there any contradictions or gaps?
4. What does this tell you about the student's situation?
5. What are the implications for your recommendations?

Synthesize your findings:
KEY_FINDINGS: [most important discoveries]
PATTERNS: [patterns you noticed]
GAPS: [missing information]
IMPLICATIONS: [what this means for advising]
CONFIDENCE: [0.0-1.0]
"""
        
        try:
            response = await self.llm_client.chat([{"role": "user", "content": synthesis_prompt}])
            
            synthesis_text = response.get('content', '')
            
            confidence_match = re.search(r'CONFIDENCE:\s*([\d.]+)', synthesis_text)
            confidence = float(confidence_match.group(1)) if confidence_match else 0.8
            
            return ThinkingTrace(
                step=ThinkingStep.RESULT_SYNTHESIS,
                timestamp=datetime.now(),
                thought=synthesis_text,
                confidence=confidence,
                next_action="academic_reasoning"
            )
            
        except Exception as e:
            logger.error(f"Error in result synthesis: {e}")
            return ThinkingTrace(
                step=ThinkingStep.RESULT_SYNTHESIS,
                timestamp=datetime.now(),
                thought=f"Error synthesizing results: {str(e)}. Proceeding with available data.",
                confidence=0.4,
                next_action="academic_reasoning"
            )
    
    def _summarize_tool_result(self, result: Dict[str, Any]) -> str:
        """Create a concise summary of tool result"""
        if isinstance(result, dict):
            # Remove verbose data and focus on key insights
            summary_parts = []
            
            if "courses_found" in result:
                summary_parts.append(f"Found {len(result['courses_found'])} courses")
            if "can_take" in result:
                summary_parts.append(f"Can take: {result['can_take']}")
            if "missing_prerequisites" in result and result["missing_prerequisites"]:
                summary_parts.append(f"Missing prereqs: {', '.join(result['missing_prerequisites'])}")
            if "next_courses" in result:
                summary_parts.append(f"Next courses: {len(result['next_courses'])} options")
            if "progress" in result:
                summary_parts.append(f"Progress: {result['progress']}")
            
            return "; ".join(summary_parts) if summary_parts else "Data retrieved"
        
        return str(result)[:100] + "..." if len(str(result)) > 100 else str(result)
    
    async def _think_academic_reasoning(self, query: str, tool_results: Dict[str, Any], 
                                        context: Optional[StudentContext], 
                                        synthesis: ThinkingTrace) -> ThinkingTrace:
        """THINK STEP 4: Apply academic advisor reasoning"""
        
        context_str = ""
        if context:
            context_str = f"""
Student: {context.completed_courses if context.completed_courses else []}
Track: {context.track or 'Undecided'}
Timeline: {context.graduation_target or 'Not specified'}
"""
        
        reasoning_prompt = f"""{self.persona.get_advisor_context()}

QUERY: "{query}"
{context_str}

SYNTHESIS: {synthesis.thought}

Now think like an experienced academic advisor. Apply your expertise:

1. What are the best recommendations for this student?
2. What should they prioritize and why?
3. What potential challenges should they be aware of?
4. How does this fit into their broader academic journey?
5. What follow-up actions should they take?

Academic advisor reasoning:
RECOMMENDATIONS: [specific actionable recommendations]
PRIORITIES: [what to focus on first]
CHALLENGES: [potential obstacles to address]
ACADEMIC_STRATEGY: [how this fits the bigger picture]
ACTION_ITEMS: [immediate next steps]
CONFIDENCE: [0.0-1.0]
"""
        
        try:
            response = await self.llm_client.chat([{"role": "user", "content": reasoning_prompt}])
            
            reasoning_text = response.get('content', '')
            
            confidence_match = re.search(r'CONFIDENCE:\s*([\d.]+)', reasoning_text)
            confidence = float(confidence_match.group(1)) if confidence_match else 0.9
            
            return ThinkingTrace(
                step=ThinkingStep.ACADEMIC_REASONING,
                timestamp=datetime.now(),
                thought=reasoning_text,
                confidence=confidence,
                next_action="generate_response"
            )
            
        except Exception as e:
            logger.error(f"Error in academic reasoning: {e}")
            return ThinkingTrace(
                step=ThinkingStep.ACADEMIC_REASONING,
                timestamp=datetime.now(),
                thought=f"Error in reasoning: {str(e)}. Providing basic guidance.",
                confidence=0.3,
                next_action="generate_response"
            )
    
    async def _generate_final_response(self, query: str, tool_results: Dict[str, Any], 
                                       context: Optional[StudentContext], 
                                       thinking_trace: List[ThinkingTrace]) -> Dict[str, Any]:
        """Generate the final helpful response"""
        
        # Extract key insights from thinking trace
        academic_reasoning = next((t for t in thinking_trace if t.step == ThinkingStep.ACADEMIC_REASONING), None)
        synthesis = next((t for t in thinking_trace if t.step == ThinkingStep.RESULT_SYNTHESIS), None)
        
        # Prepare comprehensive context
        thinking_summary = ""
        if academic_reasoning:
            thinking_summary = academic_reasoning.thought
        
        response_prompt = f"""{self.persona.get_advisor_context()}

STUDENT QUERY: "{query}"

MY ANALYSIS AND REASONING:
{thinking_summary}

Now provide a helpful, personalized response as an academic advisor would. Be specific, actionable, and supportive.

Structure your response:
1. Direct answer to their question
2. Specific recommendations with reasoning
3. Important considerations or warnings
4. Next steps they should take

Keep the tone professional but warm, like talking to a student in your office.

RESPONSE: [your complete advisor response]
RECOMMENDATIONS: [3-5 specific actionable items]
FOLLOW_UP_QUESTIONS: [2-3 questions to continue the conversation]
ACADEMIC_INSIGHTS: [2-3 key insights about their academic journey]
CONFIDENCE: [0.0-1.0]
"""
        
        try:
            response = await self.llm_client.chat([{"role": "user", "content": response_prompt}])
            
            response_text = response.get('content', '')
            
            # Parse structured response
            answer_match = re.search(r'RESPONSE:\s*(.*?)(?=\nRECOMMENDATIONS:|$)', response_text, re.DOTALL)
            answer = answer_match.group(1).strip() if answer_match else "I apologize, but I encountered an issue generating a complete response."
            
            recommendations = self._extract_list_from_response(response_text, "RECOMMENDATIONS")
            follow_up_questions = self._extract_list_from_response(response_text, "FOLLOW_UP_QUESTIONS")
            academic_insights = self._extract_list_from_response(response_text, "ACADEMIC_INSIGHTS")
            
            confidence_match = re.search(r'CONFIDENCE:\s*([\d.]+)', response_text)
            confidence = float(confidence_match.group(1)) if confidence_match else 0.8
            
            # Compile knowledge sources
            sources = []
            for tool_name, result in tool_results.items():
                if result.get("success", True):
                    sources.append({
                        "type": "tool",
                        "name": tool_name,
                        "summary": self._summarize_tool_result(result)
                    })
            
            return {
                "answer": answer,
                "confidence": confidence,
                "recommendations": recommendations,
                "follow_up_questions": follow_up_questions,
                "academic_insights": academic_insights,
                "sources": sources
            }
            
        except Exception as e:
            logger.error(f"Error generating final response: {e}")
            return {
                "answer": "I apologize, but I encountered an technical issue. However, based on your question, I'd recommend scheduling a meeting with your academic advisor to discuss your specific situation in detail.",
                "confidence": 0.2,
                "recommendations": ["Schedule advisor meeting", "Review degree requirements", "Check course prerequisites"],
                "follow_up_questions": ["What specific courses are you considering?", "What's your target graduation timeline?"],
                "academic_insights": ["Academic planning requires personalized guidance", "Prerequisites are crucial for course sequencing"],
                "sources": []
            }
    
    def _extract_list_from_response(self, response_text: str, section_name: str) -> List[str]:
        """Extract a list from structured response"""
        pattern = rf'{section_name}:\s*(.*?)(?=\n[A-Z_]+:|$)'
        match = re.search(pattern, response_text, re.DOTALL)
        
        if not match:
            return []
        
        list_text = match.group(1).strip()
        
        # Parse list items (handles various formats)
        items = []
        lines = list_text.split('\n')
        
        for line in lines:
            line = line.strip()
            if line and not line.startswith(section_name):
                # Remove list markers
                clean_line = re.sub(r'^[-*•]\s*', '', line)
                clean_line = re.sub(r'^\d+\.\s*', '', clean_line)
                
                if clean_line:
                    items.append(clean_line)
        
        return items[:5]  # Limit to 5 items
    
    # TOOL IMPLEMENTATIONS
    
    async def _tool_course_lookup(self, query: str, context: Optional[StudentContext]) -> Dict[str, Any]:
        """Tool: Look up detailed course information"""
        
        # Extract course IDs from query
        course_ids = re.findall(r'\b(CS\d+|[A-Z]+\d+)\b', query.upper())
        
        if not course_ids:
            return {"success": False, "reason": "No course IDs found in query"}
        
        courses_found = []
        
        for course_id in course_ids:
            course_info = self.knowledge_base.get_course_info(course_id)
            if course_info:
                courses_found.append({
                    "course_id": course_id,
                    "title": course_info.get('title', ''),
                    "credits": course_info.get('credits', 0),
                    "description": course_info.get('description', ''),
                    "prerequisites": [p.get('expr', []) for p in course_info.get('prerequisites', [])]
                })
        
        return {
            "success": True,
            "courses_found": courses_found,
            "count": len(courses_found)
        }
    
    async def _tool_prerequisite_check(self, query: str, context: Optional[StudentContext]) -> Dict[str, Any]:
        """Tool: Check prerequisites for courses"""
        
        course_ids = re.findall(r'\b(CS\d+|[A-Z]+\d+)\b', query.upper())
        
        if not course_ids or not context or not context.completed_courses:
            return {"success": False, "reason": "Need course ID and student's completed courses"}
        
        prereq_results = []
        
        for course_id in course_ids:
            result = self.knowledge_base.check_prerequisites(course_id, context.completed_courses)
            result["course_id"] = course_id
            prereq_results.append(result)
        
        return {
            "success": True,
            "prerequisite_checks": prereq_results,
            "completed_courses": context.completed_courses
        }
    
    async def _tool_track_analysis(self, query: str, context: Optional[StudentContext]) -> Dict[str, Any]:
        """Tool: Analyze track requirements and progress"""
        
        tracks_to_analyze = []
        
        # Check if specific track mentioned
        query_lower = query.lower()
        if "mi" in query_lower or "machine intelligence" in query_lower:
            tracks_to_analyze.append("machine_intelligence")
        if "se" in query_lower or "software engineering" in query_lower:
            tracks_to_analyze.append("software_engineering")
        
        # If student has selected track, include it
        if context and context.track:
            if context.track not in tracks_to_analyze:
                tracks_to_analyze.append(context.track)
        
        # Default to both tracks if none specified
        if not tracks_to_analyze:
            tracks_to_analyze = ["machine_intelligence", "software_engineering"]
        
        track_analysis = []
        
        for track_id in tracks_to_analyze:
            track_info = self.knowledge_base.get_track_requirements(track_id)
            
            if track_info:
                analysis = {
                    "track_id": track_id,
                    "name": track_info.get('name', track_id),
                    "description": track_info.get('description', ''),
                    "groups": track_info.get('groups', []),
                    "total_courses": track_info.get('total_courses', 0)
                }
                
                # Calculate progress if student context available
                if context and context.completed_courses:
                    completed_track_courses = 0
                    for group in track_info.get('groups', []):
                        group_courses = set(group.get('from', []))
                        completed_in_group = len(group_courses.intersection(set(context.completed_courses)))
                        completed_track_courses += min(completed_in_group, group.get('need', 0))
                    
                    analysis["progress"] = {
                        "completed": completed_track_courses,
                        "total": track_info.get('total_courses', 0),
                        "percentage": (completed_track_courses / max(track_info.get('total_courses', 1), 1)) * 100
                    }
                
                track_analysis.append(analysis)
        
        return {
            "success": True,
            "tracks_analyzed": track_analysis,
            "comparison_available": len(track_analysis) > 1
        }
    
    async def _tool_knowledge_search(self, query: str, context: Optional[StudentContext]) -> Dict[str, Any]:
        """Tool: Search academic documents and policies"""
        
        try:
            # Use RAG retriever to search documents
            retrieval_result = await self.retriever.retrieve(query, top_k=5)
            
            knowledge_results = []
            for chunk in retrieval_result.chunks:
                knowledge_results.append({
                    "text": chunk.text,
                    "score": chunk.score,
                    "source": getattr(chunk, 'source', 'Unknown')
                })
            
            return {
                "success": True,
                "knowledge_results": knowledge_results,
                "total_found": len(knowledge_results)
            }
            
        except Exception as e:
            logger.error(f"Knowledge search failed: {e}")
            return {"success": False, "reason": f"Search failed: {str(e)}"}
    
    async def _tool_next_courses(self, query: str, context: Optional[StudentContext]) -> Dict[str, Any]:
        """Tool: Find courses student can take next"""
        
        if not context or not context.completed_courses:
            return {"success": False, "reason": "Need student's completed courses"}
        
        next_courses = self.knowledge_base.find_next_courses(
            context.completed_courses, 
            context.track
        )
        
        return {
            "success": True,
            "next_courses": next_courses,
            "count": len(next_courses),
            "student_track": context.track
        }
    
    async def _tool_graduation_check(self, query: str, context: Optional[StudentContext]) -> Dict[str, Any]:
        """Tool: Check graduation requirements progress"""
        
        if not context or not context.completed_courses:
            return {"success": False, "reason": "Need student's completed courses"}
        
        # Basic graduation requirements check
        core_courses = ["CS18000", "CS18200", "CS24000", "CS25000", "CS25100", "CS25200"]
        completed_core = [c for c in core_courses if c in context.completed_courses]
        
        total_credits = len(context.completed_courses) * 3  # Assume 3 credits per course
        required_credits = 120
        
        graduation_status = {
            "core_progress": {
                "completed": len(completed_core),
                "total": len(core_courses),
                "percentage": (len(completed_core) / len(core_courses)) * 100,
                "missing": [c for c in core_courses if c not in context.completed_courses]
            },
            "credit_progress": {
                "completed": total_credits,
                "required": required_credits,
                "percentage": (total_credits / required_credits) * 100
            },
            "estimated_graduation": self._estimate_graduation_timeline(
                context.completed_courses, 
                context.current_semester
            )
        }
        
        return {
            "success": True,
            "graduation_status": graduation_status,
            "on_track": graduation_status["core_progress"]["percentage"] > 50
        }
    
    def _estimate_graduation_timeline(self, completed_courses: List[str], current_semester: Optional[str]) -> str:
        """Estimate graduation timeline based on progress"""
        
        total_courses_needed = 40  # Approximate total courses for CS degree
        completed_count = len(completed_courses)
        remaining = total_courses_needed - completed_count
        
        # Assume 4-5 courses per semester
        semesters_remaining = max(1, (remaining + 4) // 5)
        
        return f"Approximately {semesters_remaining} semesters remaining"

# Factory function
def create_agentic_advisor(database_url: str, 
                          qdrant_url: str = "http://localhost:6333",
                          data_dir: Union[str, Path] = "packs/CS",
                          llm_provider: str = "gemini",
                          api_key: Optional[str] = None) -> AgenticAcademicAdvisor:
    """Create an agentic academic advisor instance"""
    return AgenticAcademicAdvisor(
        database_url=database_url,
        qdrant_url=qdrant_url,
        data_dir=data_dir,
        llm_provider=llm_provider,
        api_key=api_key
    )

# Test function
async def test_agentic_advisor():
    """Test the agentic advisor with various scenarios"""
    
    # Initialize
    database_url = os.getenv('DATABASE_URL', 'postgresql://app:app@localhost:5432/boilerai')
    api_key = os.getenv('GEMINI_API_KEY', 'test_key')
    
    advisor = create_agentic_advisor(
        database_url=database_url,
        llm_provider="gemini",
        api_key=api_key
    )
    
    # Test scenarios
    test_cases = [
        {
            "name": "Course Planning Query",
            "query": "I want to take CS38100 next semester. Am I ready for it?",
            "context": StudentContext(
                student_id="test1",
                completed_courses=["CS18000", "CS18200", "CS24000", "CS25000", "CS25100"],
                current_semester="Fall 2024",
                track="machine_intelligence"
            )
        },
        {
            "name": "Track Selection Query", 
            "query": "Should I choose the MI or SE track? I'm interested in both AI and software development.",
            "context": StudentContext(
                student_id="test2",
                completed_courses=["CS18000", "CS18200", "CS24000"],
                academic_goals=["AI research", "software development"]
            )
        },
        {
            "name": "Graduation Planning Query",
            "query": "Can I graduate in 3 years if I take summer courses?",
            "context": StudentContext(
                student_id="test3",
                completed_courses=["CS18000", "CS18200"],
                graduation_target="Spring 2026",
                current_semester="Fall 2024"
            )
        }
    ]
    
    print("🤖 Testing Agentic Academic Advisor\n")
    
    for i, test_case in enumerate(test_cases, 1):
        print(f"📝 Test {i}: {test_case['name']}")
        print(f"Query: {test_case['query']}")
        
        try:
            result = await advisor.advise(test_case['query'], test_case['context'])
            
            print(f"\n✅ Answer: {result.answer[:200]}...")
            print(f"🎯 Confidence: {result.confidence:.2f}")
            print(f"🔧 Tools Used: {', '.join(result.tools_used)}")
            print(f"🧠 Thinking Steps: {len(result.thinking_trace)}")
            
            # Show thinking trace
            print("\n🧠 Thinking Process:")
            for trace in result.thinking_trace:
                print(f"  {trace.step.value}: {trace.thought[:100]}... (confidence: {trace.confidence:.2f})")
            
            print(f"\n💡 Recommendations:")
            for rec in result.recommendations[:3]:
                print(f"  • {rec}")
            
            print(f"\n❓ Follow-up Questions:")
            for question in result.follow_up_questions[:2]:
                print(f"  • {question}")
                
        except Exception as e:
            print(f"❌ Error: {e}")
        
        print("\n" + "="*80 + "\n")

if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    asyncio.run(test_agentic_advisor())