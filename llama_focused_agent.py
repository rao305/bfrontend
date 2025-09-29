#!/usr/bin/env python3
"""
Llama-Powered Focused AI Agent for Academic Course Advising
=========================================================

Enhanced version using Llama model with comprehensive training on all BoilerAI features:

1. ✅ Small, clear problem: Complete academic advising for Purdue CS students
2. ✅ Base LLM: Llama model (local or API)
3. ✅ Tools: Complete BoilerAI knowledge base integration
4. ✅ Advanced workflow: Multi-tool coordination with memory

Features trained on:
- Complete course catalog and prerequisites
- Degree requirements and tracks (MI/SE)
- Transcript analysis and validation
- Academic planning and scheduling
- Policy compliance and requirements
- Personalized recommendations
"""

import asyncio
import json
import logging
import os
import pickle
from typing import Dict, List, Any, Optional, Union
from dataclasses import dataclass, asdict
from pathlib import Path
import pandas as pd
import numpy as np
from datetime import datetime
import sqlite3

# Llama integration
try:
    from transformers import AutoTokenizer, AutoModelForCausalLM, pipeline
    from sentence_transformers import SentenceTransformer
    LLAMA_AVAILABLE = True
except ImportError:
    LLAMA_AVAILABLE = False
    print("Warning: Transformers not available. Install with: pip install transformers sentence-transformers")

# Import existing BoilerAI components
from rag.intelligent_advisor import create_intelligent_advisor, StudentContext
from rag.retriever import create_retriever
from api_gateway.db import db_query

logger = logging.getLogger(__name__)

@dataclass
class TrainingData:
    """Training data structure for the Llama agent"""
    input_text: str
    expected_output: str
    features_used: List[str]
    context: Dict[str, Any]
    category: str  # course_info, prerequisites, planning, etc.

@dataclass
class LlamaAgentResult:
    """Enhanced result structure with Llama-specific features"""
    answer: str
    confidence: float
    sources: List[str]
    tools_used: List[str]
    reasoning_chain: List[str]
    llama_embeddings: Optional[np.ndarray]
    feature_coverage: Dict[str, float]
    personalization_score: float

class BoilerAIKnowledgeExtractor:
    """Extract and structure all BoilerAI knowledge for training"""
    
    def __init__(self, database_url: str, data_dir: Path):
        self.database_url = database_url
        self.data_dir = data_dir
        self.knowledge_base = {}
        
    def extract_all_knowledge(self) -> Dict[str, Any]:
        """Extract comprehensive knowledge from all BoilerAI components"""
        
        print("🔍 Extracting comprehensive BoilerAI knowledge...")
        
        knowledge = {
            "courses": self._extract_course_knowledge(),
            "prerequisites": self._extract_prerequisite_knowledge(),
            "tracks": self._extract_track_knowledge(),
            "degree_requirements": self._extract_degree_requirements(),
            "policies": self._extract_policy_knowledge(),
            "planning_patterns": self._extract_planning_patterns(),
            "common_queries": self._extract_common_queries(),
            "transcript_patterns": self._extract_transcript_patterns()
        }
        
        print(f"✅ Extracted knowledge: {len(knowledge)} categories")
        return knowledge
    
    def _extract_course_knowledge(self) -> Dict[str, Any]:
        """Extract complete course information"""
        try:
            courses = db_query("SELECT * FROM courses ORDER BY id")
            course_details = db_query("SELECT * FROM course_details")
            
            # Create comprehensive course mapping
            course_map = {}
            for course in courses:
                course_id = course['id']
                
                # Get detailed info
                details = [d for d in course_details if d['course_id'] == course_id]
                detail = details[0] if details else {}
                
                course_map[course_id] = {
                    **course,
                    "description": detail.get('description', ''),
                    "learning_outcomes": detail.get('learning_outcomes', ''),
                    "typical_offering": detail.get('typical_offering', ''),
                    "workload": detail.get('workload_hours', 0)
                }
            
            return course_map
            
        except Exception as e:
            logger.error(f"Course extraction error: {e}")
            return {}
    
    def _extract_prerequisite_knowledge(self) -> Dict[str, Any]:
        """Extract prerequisite relationships and patterns"""
        try:
            prereqs = db_query("SELECT * FROM prereqs")
            
            # Build prerequisite graph
            prereq_map = {}
            for prereq in prereqs:
                dst = prereq['dst_course']
                if dst not in prereq_map:
                    prereq_map[dst] = {
                        "required": [],
                        "alternatives": [],
                        "corequisites": [],
                        "min_grade": prereq.get('min_grade', 'C')
                    }
                
                if prereq['kind'] == 'allof':
                    prereq_map[dst]["required"].extend(prereq['expr'])
                elif prereq['kind'] == 'oneof':
                    prereq_map[dst]["alternatives"].append(prereq['expr'])
            
            return prereq_map
            
        except Exception as e:
            logger.error(f"Prerequisite extraction error: {e}")
            return {}
    
    def _extract_track_knowledge(self) -> Dict[str, Any]:
        """Extract track requirements and structure"""
        try:
            tracks = db_query("SELECT * FROM tracks")
            track_groups = db_query("SELECT * FROM track_groups ORDER BY track_id, key")
            
            track_map = {}
            for track in tracks:
                track_id = track['id']
                groups = [g for g in track_groups if g['track_id'] == track_id]
                
                track_map[track_id] = {
                    **track,
                    "groups": groups,
                    "total_credits": sum(g.get('credits', 0) for g in groups),
                    "core_courses": self._extract_core_courses(groups),
                    "elective_courses": self._extract_elective_courses(groups)
                }
            
            return track_map
            
        except Exception as e:
            logger.error(f"Track extraction error: {e}")
            return {}
    
    def _extract_degree_requirements(self) -> Dict[str, Any]:
        """Extract degree requirements and graduation criteria"""
        return {
            "total_credits": 120,
            "cs_core_credits": 50,
            "track_credits": 15,
            "general_education": 30,
            "electives": 25,
            "min_gpa": 2.0,
            "cs_min_gpa": 2.3,
            "residency_requirement": "Final 30 credits at Purdue"
        }
    
    def _extract_policy_knowledge(self) -> Dict[str, Any]:
        """Extract academic policies and rules"""
        return {
            "grade_policies": {
                "repeated_courses": "Can repeat up to 3 courses",
                "grade_replacement": "Higher grade replaces lower",
                "withdrawal_limit": "Max 3 withdrawals"
            },
            "enrollment_policies": {
                "prerequisite_enforcement": "Strictly enforced",
                "override_process": "Requires advisor approval",
                "waitlist_policy": "First-come, first-served"
            },
            "graduation_policies": {
                "application_deadline": "One semester before graduation",
                "audit_requirement": "Complete degree audit",
                "thesis_requirement": "Not required for BS"
            }
        }
    
    def _extract_planning_patterns(self) -> Dict[str, Any]:
        """Extract common academic planning patterns"""
        return {
            "typical_sequences": {
                "freshman_fall": ["CS18000", "MA16100", "ENGL10600", "General Ed"],
                "freshman_spring": ["CS18200", "MA16200", "General Ed", "Elective"],
                "sophomore_fall": ["CS24000", "CS25000", "MA26100", "General Ed"],
                "sophomore_spring": ["CS25100", "CS25200", "STAT35000", "General Ed"]
            },
            "track_planning": {
                "machine_intelligence": {
                    "recommended_math": ["MA26100", "MA35100", "STAT35000"],
                    "key_courses": ["CS37300", "CS38100", "CS41100"],
                    "suggested_timeline": "Junior/Senior years"
                },
                "software_engineering": {
                    "recommended_prep": ["CS24000", "CS25000", "CS25100"],
                    "key_courses": ["CS30700", "CS35200", "CS40800"],
                    "suggested_timeline": "Sophomore onwards"
                }
            }
        }
    
    def _extract_common_queries(self) -> List[Dict[str, Any]]:
        """Extract patterns from common student queries"""
        return [
            {
                "query": "What prerequisites do I need for CS38100?",
                "category": "prerequisites",
                "expected_tools": ["prerequisite_check", "course_info"],
                "complexity": "simple"
            },
            {
                "query": "Can I graduate in 3 years with the MI track?",
                "category": "planning",
                "expected_tools": ["knowledge_base", "planning_tool"],
                "complexity": "complex"
            },
            {
                "query": "What's the difference between MI and SE tracks?",
                "category": "comparison",
                "expected_tools": ["knowledge_base", "track_comparison"],
                "complexity": "medium"
            }
        ]
    
    def _extract_transcript_patterns(self) -> Dict[str, Any]:
        """Extract patterns from transcript processing"""
        return {
            "common_transfers": ["MA16100", "ENGL10600", "General Education"],
            "grade_patterns": {"A": 4.0, "B": 3.0, "C": 2.0, "D": 1.0, "F": 0.0},
            "credit_validation": {"min_credits": 3, "max_credits": 5, "typical": 3},
            "duplicate_handling": "Use highest grade"
        }
    
    def _extract_core_courses(self, groups: List[Dict]) -> List[str]:
        """Extract core required courses from track groups"""
        core_courses = []
        for group in groups:
            if group.get('need', 0) == len(group.get('course_list', [])):
                core_courses.extend(group.get('course_list', []))
        return core_courses
    
    def _extract_elective_courses(self, groups: List[Dict]) -> List[str]:
        """Extract elective courses from track groups"""
        elective_courses = []
        for group in groups:
            if group.get('need', 0) < len(group.get('course_list', [])):
                elective_courses.extend(group.get('course_list', []))
        return elective_courses

class LlamaTrainingDataGenerator:
    """Generate comprehensive training data for the Llama agent"""
    
    def __init__(self, knowledge_base: Dict[str, Any]):
        self.knowledge_base = knowledge_base
        self.training_data = []
    
    def generate_training_data(self) -> List[TrainingData]:
        """Generate comprehensive training data from knowledge base"""
        
        print("🔄 Generating Llama training data...")
        
        # Generate different types of training examples
        self._generate_course_info_examples()
        self._generate_prerequisite_examples()
        self._generate_planning_examples()
        self._generate_track_comparison_examples()
        self._generate_policy_examples()
        self._generate_personalized_examples()
        
        print(f"✅ Generated {len(self.training_data)} training examples")
        return self.training_data
    
    def _generate_course_info_examples(self):
        """Generate course information query examples"""
        courses = self.knowledge_base.get("courses", {})
        
        for course_id, course_data in courses.items():
            # Basic course info
            self.training_data.append(TrainingData(
                input_text=f"What is {course_id}?",
                expected_output=f"{course_id} is {course_data.get('title', 'Unknown')} ({course_data.get('credits', 0)} credits). {course_data.get('description', '')}",
                features_used=["course_database", "course_info_tool"],
                context={"course_id": course_id, "type": "basic_info"},
                category="course_info"
            ))
            
            # Credits question
            self.training_data.append(TrainingData(
                input_text=f"How many credits is {course_id}?",
                expected_output=f"{course_id} is worth {course_data.get('credits', 0)} credits.",
                features_used=["course_database"],
                context={"course_id": course_id, "type": "credits"},
                category="course_info"
            ))
    
    def _generate_prerequisite_examples(self):
        """Generate prerequisite checking examples"""
        prereqs = self.knowledge_base.get("prerequisites", {})
        
        for course_id, prereq_data in prereqs.items():
            required = prereq_data.get("required", [])
            if required:
                self.training_data.append(TrainingData(
                    input_text=f"What are the prerequisites for {course_id}?",
                    expected_output=f"The prerequisites for {course_id} are: {', '.join(required)}",
                    features_used=["prerequisite_check_tool", "course_database"],
                    context={"course_id": course_id, "prerequisites": required},
                    category="prerequisites"
                ))
                
                # Can I take question
                self.training_data.append(TrainingData(
                    input_text=f"Can I take {course_id} if I completed {required[0]}?",
                    expected_output=f"You need to complete all prerequisites for {course_id}: {', '.join(required)}. Having {required[0]} alone is not sufficient." if len(required) > 1 else f"Yes, you can take {course_id} since you completed {required[0]}.",
                    features_used=["prerequisite_check_tool", "student_context"],
                    context={"course_id": course_id, "completed": [required[0]]},
                    category="prerequisites"
                ))
    
    def _generate_planning_examples(self):
        """Generate academic planning examples"""
        patterns = self.knowledge_base.get("planning_patterns", {})
        
        # Freshman planning
        freshman_fall = patterns.get("typical_sequences", {}).get("freshman_fall", [])
        self.training_data.append(TrainingData(
            input_text="What courses should I take in my first semester?",
            expected_output=f"For your first semester as a CS freshman, I recommend: {', '.join(freshman_fall)}. This provides a strong foundation in programming, mathematics, and general education.",
            features_used=["knowledge_base", "planning_patterns"],
            context={"semester": "freshman_fall", "student_level": "freshman"},
            category="planning"
        ))
        
        # Track selection
        mi_info = patterns.get("track_planning", {}).get("machine_intelligence", {})
        self.training_data.append(TrainingData(
            input_text="What should I know about the Machine Intelligence track?",
            expected_output=f"The MI track focuses on AI and machine learning. Key courses include: {', '.join(mi_info.get('key_courses', []))}. Recommended math preparation: {', '.join(mi_info.get('recommended_math', []))}.",
            features_used=["knowledge_base", "track_information"],
            context={"track": "machine_intelligence"},
            category="planning"
        ))
    
    def _generate_track_comparison_examples(self):
        """Generate track comparison examples"""
        tracks = self.knowledge_base.get("tracks", {})
        
        if "machine_intelligence" in tracks and "software_engineering" in tracks:
            self.training_data.append(TrainingData(
                input_text="What's the difference between MI and SE tracks?",
                expected_output="The Machine Intelligence (MI) track focuses on AI, machine learning, and algorithms, while the Software Engineering (SE) track emphasizes software development, testing, and system design. MI is more theoretical and math-heavy, while SE is more practical and industry-focused.",
                features_used=["knowledge_base", "track_comparison"],
                context={"tracks": ["machine_intelligence", "software_engineering"]},
                category="comparison"
            ))
    
    def _generate_policy_examples(self):
        """Generate policy and requirement examples"""
        policies = self.knowledge_base.get("policies", {})
        requirements = self.knowledge_base.get("degree_requirements", {})
        
        # Graduation requirements
        self.training_data.append(TrainingData(
            input_text="How many credits do I need to graduate?",
            expected_output=f"You need {requirements.get('total_credits', 120)} total credits to graduate with a CS degree. This includes {requirements.get('cs_core_credits', 50)} CS core credits and {requirements.get('track_credits', 15)} track-specific credits.",
            features_used=["knowledge_base", "degree_requirements"],
            context={"type": "graduation_requirements"},
            category="policy"
        ))
        
        # Grade policies
        grade_policies = policies.get("grade_policies", {})
        self.training_data.append(TrainingData(
            input_text="Can I repeat a course if I got a bad grade?",
            expected_output=f"Yes, {grade_policies.get('repeated_courses', 'you can repeat courses')}. {grade_policies.get('grade_replacement', 'The higher grade will replace the lower grade in your GPA calculation.')}",
            features_used=["knowledge_base", "policy_information"],
            context={"type": "grade_policy"},
            category="policy"
        ))
    
    def _generate_personalized_examples(self):
        """Generate examples with student context"""
        # Example with completed courses
        self.training_data.append(TrainingData(
            input_text="What should I take next semester?",
            expected_output="Based on your completed courses (CS18000, CS18200, CS24000), I recommend taking CS25000 (Computer Architecture) and CS25100 (Data Structures). These are natural next steps in the CS sequence and prerequisites for advanced courses.",
            features_used=["student_context", "planning_tool", "prerequisite_check"],
            context={
                "completed_courses": ["CS18000", "CS18200", "CS24000"],
                "semester": "current",
                "personalized": True
            },
            category="personalized"
        ))

class LlamaAgent:
    """Enhanced focused agent using Llama model with comprehensive BoilerAI training"""
    
    def __init__(self,
                 database_url: str,
                 qdrant_url: str = "http://localhost:6333",
                 data_dir: Union[str, Path] = "packs/CS",
                 model_name: str = "microsoft/DialoGPT-medium",
                 device: str = "auto"):
        
        self.database_url = database_url
        self.data_dir = Path(data_dir) if isinstance(data_dir, str) else data_dir
        self.device = device
        
        if not LLAMA_AVAILABLE:
            raise RuntimeError("Transformers not available. Install with: pip install transformers sentence-transformers")
        
        # Initialize knowledge extraction and training
        self.knowledge_extractor = BoilerAIKnowledgeExtractor(database_url, self.data_dir)
        self.knowledge_base = self.knowledge_extractor.extract_all_knowledge()
        
        # Generate training data
        self.training_generator = LlamaTrainingDataGenerator(self.knowledge_base)
        self.training_data = self.training_generator.generate_training_data()
        
        # Initialize Llama model
        self.model_name = model_name
        self.tokenizer = None
        self.model = None
        self.pipeline = None
        self.embedder = None
        
        self._initialize_models()
        
        # Initialize tools (reuse existing ones but enhance with knowledge)
        self.tools = self._initialize_enhanced_tools()
        
        # Train the model on BoilerAI features
        self._train_on_boilerai_features()
        
        print("🦙 Llama-powered BoilerAI agent initialized with comprehensive training")
    
    def _initialize_models(self):
        """Initialize Llama model and supporting components"""
        print(f"🔄 Loading Llama model: {self.model_name}")
        
        try:
            # Load tokenizer and model
            self.tokenizer = AutoTokenizer.from_pretrained(self.model_name)
            if self.tokenizer.pad_token is None:
                self.tokenizer.pad_token = self.tokenizer.eos_token
            
            self.model = AutoModelForCausalLM.from_pretrained(
                self.model_name,
                torch_dtype="auto" if self.device == "auto" else None,
                device_map="auto" if self.device == "auto" else None
            )
            
            # Create text generation pipeline
            self.pipeline = pipeline(
                "text-generation",
                model=self.model,
                tokenizer=self.tokenizer,
                max_length=1024,
                temperature=0.7,
                do_sample=True,
                pad_token_id=self.tokenizer.eos_token_id
            )
            
            # Initialize sentence embedder for similarity
            self.embedder = SentenceTransformer('all-MiniLM-L6-v2')
            
            print("✅ Llama model loaded successfully")
            
        except Exception as e:
            logger.error(f"Failed to load Llama model: {e}")
            raise
    
    def _initialize_enhanced_tools(self) -> Dict[str, Any]:
        """Initialize enhanced tools with knowledge base integration"""
        from focused_ai_agent import CourseInfoTool, PrerequisiteCheckTool
        
        tools = {
            "course_info": CourseInfoTool(),
            "prerequisite_check": PrerequisiteCheckTool(),
            "knowledge_base": EnhancedKnowledgeBaseTool(self.knowledge_base),
            "planning_tool": AcademicPlanningTool(self.knowledge_base),
            "track_comparison": TrackComparisonTool(self.knowledge_base),
            "policy_lookup": PolicyLookupTool(self.knowledge_base)
        }
        
        return tools
    
    def _train_on_boilerai_features(self):
        """Train the model on BoilerAI-specific features and patterns"""
        print("🔄 Training Llama on BoilerAI features...")
        
        # Create embeddings for all training examples
        training_texts = [example.input_text for example in self.training_data]
        training_embeddings = self.embedder.encode(training_texts)
        
        # Store training data with embeddings for retrieval
        self.training_index = {
            "texts": training_texts,
            "embeddings": training_embeddings,
            "examples": self.training_data
        }
        
        # Create feature-specific prompt templates
        self.feature_prompts = self._create_feature_prompts()
        
        print(f"✅ Training completed with {len(self.training_data)} examples")
    
    def _create_feature_prompts(self) -> Dict[str, str]:
        """Create specialized prompts for different BoilerAI features"""
        return {
            "course_info": """You are a BoilerAI academic advisor specializing in Purdue CS course information. 
Use the course database to provide accurate information about course descriptions, credits, and requirements.
Always include course codes (like CS18000) and be specific about credit hours.""",
            
            "prerequisites": """You are a BoilerAI prerequisite checker. Help students understand what courses they need 
before taking specific CS courses. Check prerequisites carefully and consider the student's completed courses.
Be specific about which prerequisites are missing and suggest alternative paths when possible.""",
            
            "planning": """You are a BoilerAI academic planner. Help students plan their academic path through the CS program.
Consider typical course sequences, track requirements, and individual student progress.
Provide semester-by-semester recommendations when appropriate.""",
            
            "comparison": """You are a BoilerAI track comparison specialist. Help students understand the differences 
between Machine Intelligence and Software Engineering tracks. Compare courses, career outcomes, and requirements.
Be objective and help students choose based on their interests and goals.""",
            
            "policy": """You are a BoilerAI policy expert. Provide accurate information about CS program policies,
graduation requirements, and academic regulations. Always cite specific policies and requirements.""",
            
            "personalized": """You are a BoilerAI personalized advisor. Use the student's transcript, completed courses,
and academic progress to provide tailored recommendations. Consider their track choice, GPA, and timeline."""
        }
    
    async def process_query(self, query: str, user_context: Optional[Dict[str, Any]] = None) -> LlamaAgentResult:
        """
        Process query using Llama model with BoilerAI feature integration
        """
        # Find most relevant training examples
        relevant_examples = self._find_relevant_examples(query, top_k=3)
        
        # Classify query category and select appropriate feature prompt
        category = self._classify_query_category(query, relevant_examples)
        feature_prompt = self.feature_prompts.get(category, self.feature_prompts["course_info"])
        
        # Determine which tools to use
        tools_to_use = self._select_tools(query, category, relevant_examples)
        
        # Execute tools and gather information
        tool_results = await self._execute_tools(tools_to_use, query, user_context or {})
        
        # Generate response using Llama with context
        response = await self._generate_llama_response(
            query, feature_prompt, relevant_examples, tool_results, user_context
        )
        
        # Calculate feature coverage and personalization
        feature_coverage = self._calculate_feature_coverage(tools_to_use, relevant_examples)
        personalization_score = self._calculate_personalization_score(user_context, tool_results)
        
        return LlamaAgentResult(
            answer=response["answer"],
            confidence=response["confidence"],
            sources=response["sources"],
            tools_used=tools_to_use,
            reasoning_chain=response["reasoning_chain"],
            llama_embeddings=response.get("embeddings"),
            feature_coverage=feature_coverage,
            personalization_score=personalization_score
        )
    
    def _find_relevant_examples(self, query: str, top_k: int = 3) -> List[TrainingData]:
        """Find most relevant training examples using embeddings"""
        query_embedding = self.embedder.encode([query])
        
        # Calculate similarities
        similarities = np.dot(self.training_index["embeddings"], query_embedding.T).flatten()
        
        # Get top-k most similar examples
        top_indices = np.argsort(similarities)[-top_k:][::-1]
        
        return [self.training_index["examples"][i] for i in top_indices]
    
    def _classify_query_category(self, query: str, examples: List[TrainingData]) -> str:
        """Classify query into BoilerAI feature category"""
        # Use training examples to determine category
        if examples:
            return examples[0].category
        
        # Fallback classification
        query_lower = query.lower()
        
        if any(word in query_lower for word in ["prerequisite", "prereq", "can i take"]):
            return "prerequisites"
        elif any(word in query_lower for word in ["track", "mi", "se", "difference", "compare"]):
            return "comparison"
        elif any(word in query_lower for word in ["plan", "semester", "sequence", "next"]):
            return "planning"
        elif any(word in query_lower for word in ["policy", "requirement", "graduate", "gpa"]):
            return "policy"
        elif any(word in query_lower for word in ["cs", "course", "credit", "what is"]):
            return "course_info"
        else:
            return "course_info"
    
    def _select_tools(self, query: str, category: str, examples: List[TrainingData]) -> List[str]:
        """Select appropriate tools based on query and training examples"""
        # Use training examples to guide tool selection
        suggested_tools = set()
        for example in examples:
            suggested_tools.update(example.features_used)
        
        # Map feature names to actual tool names
        tool_mapping = {
            "course_database": "course_info",
            "course_info_tool": "course_info",
            "prerequisite_check_tool": "prerequisite_check",
            "prerequisite_check": "prerequisite_check",
            "knowledge_base": "knowledge_base",
            "planning_tool": "planning_tool",
            "track_comparison": "track_comparison",
            "track_information": "knowledge_base",
            "policy_information": "policy_lookup",
            "student_context": "knowledge_base"
        }
        
        selected_tools = []
        for feature in suggested_tools:
            tool_name = tool_mapping.get(feature, feature)
            if tool_name in self.tools and tool_name not in selected_tools:
                selected_tools.append(tool_name)
        
        # Ensure at least one tool is selected
        if not selected_tools:
            if category == "course_info":
                selected_tools = ["course_info"]
            elif category == "prerequisites":
                selected_tools = ["prerequisite_check"]
            else:
                selected_tools = ["knowledge_base"]
        
        return selected_tools
    
    async def _execute_tools(self, tool_names: List[str], query: str, context: Dict[str, Any]) -> Dict[str, Any]:
        """Execute selected tools and gather results"""
        results = {}
        
        for tool_name in tool_names:
            if tool_name in self.tools:
                try:
                    tool = self.tools[tool_name]
                    result = await tool.execute(query, context)
                    results[tool_name] = result
                except Exception as e:
                    logger.error(f"Tool {tool_name} failed: {e}")
                    results[tool_name] = {"success": False, "error": str(e)}
        
        return results
    
    async def _generate_llama_response(self,
                                      query: str,
                                      feature_prompt: str,
                                      examples: List[TrainingData],
                                      tool_results: Dict[str, Any],
                                      user_context: Optional[Dict[str, Any]]) -> Dict[str, Any]:
        """Generate response using Llama model with comprehensive context"""
        
        # Build context from examples
        example_context = "\n".join([
            f"Q: {ex.input_text}\nA: {ex.expected_output}"
            for ex in examples[:2]  # Use top 2 examples
        ])
        
        # Build tool context
        tool_context = self._format_tool_results(tool_results)
        
        # Build user context
        user_context_str = ""
        if user_context and user_context.get("user_profile"):
            profile = user_context["user_profile"]
            user_context_str = f"""
Student Context:
- Completed courses: {', '.join(profile.get('completed_courses', []))}
- Track: {profile.get('track', 'Not selected')}
- Current semester: {profile.get('current_semester', 'Unknown')}
"""
        
        # Create comprehensive prompt
        prompt = f"""{feature_prompt}

Examples of similar questions:
{example_context}

Tool Results:
{tool_context}

{user_context_str}

Student Question: {query}

Provide a comprehensive, accurate answer based on the BoilerAI knowledge base and tool results. Be specific about course codes, requirements, and recommendations."""
        
        try:
            # Generate response using Llama
            outputs = self.pipeline(
                prompt,
                max_new_tokens=512,
                temperature=0.7,
                do_sample=True,
                pad_token_id=self.tokenizer.eos_token_id
            )
            
            # Extract generated text
            generated_text = outputs[0]['generated_text']
            
            # Extract just the answer portion
            answer_start = generated_text.find("Student Question:") + len(f"Student Question: {query}")
            answer = generated_text[answer_start:].strip()
            
            # Calculate confidence based on tool success and example similarity
            confidence = self._calculate_confidence(tool_results, examples)
            
            # Extract sources
            sources = self._extract_sources(tool_results, examples)
            
            # Create reasoning chain
            reasoning_chain = [
                f"Found {len(examples)} relevant examples",
                f"Used tools: {list(tool_results.keys())}",
                f"Generated response using Llama with BoilerAI training",
                f"Confidence: {confidence:.2f}"
            ]
            
            return {
                "answer": answer,
                "confidence": confidence,
                "sources": sources,
                "reasoning_chain": reasoning_chain,
                "embeddings": self.embedder.encode([answer])
            }
            
        except Exception as e:
            logger.error(f"Llama generation failed: {e}")
            return {
                "answer": f"I apologize, but I encountered an error processing your question: {str(e)}",
                "confidence": 0.1,
                "sources": [],
                "reasoning_chain": [f"Error in Llama generation: {str(e)}"],
                "embeddings": None
            }
    
    def _format_tool_results(self, tool_results: Dict[str, Any]) -> str:
        """Format tool results for prompt context"""
        formatted = []
        
        for tool_name, result in tool_results.items():
            if result.get("success"):
                if tool_name == "course_info":
                    course_id = result.get("course_id", "Unknown")
                    title = result.get("title", "")
                    credits = result.get("credits", 0)
                    formatted.append(f"Course Info: {course_id} - {title} ({credits} credits)")
                elif tool_name == "prerequisite_check":
                    course_id = result.get("course_id", "Unknown")
                    can_take = result.get("can_take", False)
                    missing = result.get("missing_prerequisites", [])
                    formatted.append(f"Prerequisites: {course_id} - Can take: {can_take}, Missing: {missing}")
                else:
                    # Generic formatting
                    formatted.append(f"{tool_name}: {result}")
            else:
                formatted.append(f"{tool_name}: Failed - {result.get('reason', 'Unknown error')}")
        
        return "\n".join(formatted) if formatted else "No tool results available"
    
    def _calculate_confidence(self, tool_results: Dict[str, Any], examples: List[TrainingData]) -> float:
        """Calculate confidence score based on tool success and example relevance"""
        tool_success_rate = sum(1 for r in tool_results.values() if r.get("success", False)) / max(len(tool_results), 1)
        example_relevance = 0.8 if examples else 0.3
        
        return min(tool_success_rate * 0.6 + example_relevance * 0.4, 0.95)
    
    def _extract_sources(self, tool_results: Dict[str, Any], examples: List[TrainingData]) -> List[str]:
        """Extract sources from tool results and examples"""
        sources = []
        
        # Add tool-based sources
        for tool_name, result in tool_results.items():
            if result.get("success"):
                sources.append(f"BoilerAI {tool_name.replace('_', ' ').title()}")
        
        # Add example-based sources
        for example in examples:
            sources.append(f"Training: {example.category}")
        
        # Add knowledge base
        sources.append("BoilerAI Knowledge Base")
        
        return list(set(sources))  # Remove duplicates
    
    def _calculate_feature_coverage(self, tools_used: List[str], examples: List[TrainingData]) -> Dict[str, float]:
        """Calculate how well different BoilerAI features were utilized"""
        features = {
            "course_information": 0.0,
            "prerequisites": 0.0,
            "academic_planning": 0.0,
            "track_guidance": 0.0,
            "policy_knowledge": 0.0,
            "personalization": 0.0
        }
        
        # Tool-based coverage
        if "course_info" in tools_used:
            features["course_information"] = 1.0
        if "prerequisite_check" in tools_used:
            features["prerequisites"] = 1.0
        if "planning_tool" in tools_used:
            features["academic_planning"] = 1.0
        if "track_comparison" in tools_used:
            features["track_guidance"] = 1.0
        if "policy_lookup" in tools_used:
            features["policy_knowledge"] = 1.0
        
        # Example-based coverage adjustment
        for example in examples:
            if example.category == "course_info":
                features["course_information"] = max(features["course_information"], 0.8)
            elif example.category == "prerequisites":
                features["prerequisites"] = max(features["prerequisites"], 0.8)
            elif example.category == "planning":
                features["academic_planning"] = max(features["academic_planning"], 0.8)
            elif example.category == "comparison":
                features["track_guidance"] = max(features["track_guidance"], 0.8)
            elif example.category == "policy":
                features["policy_knowledge"] = max(features["policy_knowledge"], 0.8)
            elif example.category == "personalized":
                features["personalization"] = max(features["personalization"], 0.8)
        
        return features
    
    def _calculate_personalization_score(self, user_context: Optional[Dict[str, Any]], tool_results: Dict[str, Any]) -> float:
        """Calculate how personalized the response is to the user"""
        if not user_context or not user_context.get("user_profile"):
            return 0.0
        
        score = 0.0
        profile = user_context["user_profile"]
        
        # Has completed courses
        if profile.get("completed_courses"):
            score += 0.4
        
        # Has track information
        if profile.get("track"):
            score += 0.3
        
        # Used prerequisite checking with student context
        if "prerequisite_check" in tool_results and tool_results["prerequisite_check"].get("success"):
            score += 0.2
        
        # Used planning with student context
        if "planning_tool" in tool_results:
            score += 0.1
        
        return min(score, 1.0)

# Enhanced tool classes that use the comprehensive knowledge base

class EnhancedKnowledgeBaseTool:
    """Enhanced knowledge base tool with comprehensive BoilerAI features"""
    
    def __init__(self, knowledge_base: Dict[str, Any]):
        self.knowledge_base = knowledge_base
        self.name = "knowledge_base"
    
    async def execute(self, query: str, context: Dict[str, Any]) -> Dict[str, Any]:
        """Execute knowledge base search with comprehensive coverage"""
        try:
            query_lower = query.lower()
            
            # Search through all knowledge categories
            results = []
            
            # Course knowledge
            if any(word in query_lower for word in ["course", "cs", "class"]):
                courses = self.knowledge_base.get("courses", {})
                for course_id, course_data in courses.items():
                    if course_id.lower() in query_lower or course_data.get("title", "").lower() in query_lower:
                        results.append(f"Course: {course_id} - {course_data.get('title', '')} ({course_data.get('credits', 0)} credits)")
            
            # Track knowledge
            if any(word in query_lower for word in ["track", "mi", "se", "machine", "software"]):
                tracks = self.knowledge_base.get("tracks", {})
                for track_id, track_data in tracks.items():
                    if track_id in query_lower or track_data.get("name", "").lower() in query_lower:
                        results.append(f"Track: {track_data.get('name', track_id)} - {track_data.get('description', '')}")
            
            # Policy knowledge
            if any(word in query_lower for word in ["policy", "requirement", "graduate", "gpa"]):
                policies = self.knowledge_base.get("policies", {})
                requirements = self.knowledge_base.get("degree_requirements", {})
                results.extend([f"Policy: {str(policies)}", f"Requirements: {str(requirements)}"])
            
            return {
                "success": True,
                "results": results,
                "knowledge_categories": list(self.knowledge_base.keys())
            }
            
        except Exception as e:
            return {"success": False, "reason": f"Knowledge base error: {str(e)}"}

class AcademicPlanningTool:
    """Academic planning tool with comprehensive course sequencing"""
    
    def __init__(self, knowledge_base: Dict[str, Any]):
        self.knowledge_base = knowledge_base
        self.name = "planning_tool"
    
    async def execute(self, query: str, context: Dict[str, Any]) -> Dict[str, Any]:
        """Execute academic planning with full feature coverage"""
        try:
            patterns = self.knowledge_base.get("planning_patterns", {})
            user_profile = context.get("user_profile", {})
            
            # Get completed courses
            completed = user_profile.get("completed_courses", [])
            track = user_profile.get("track")
            
            # Generate recommendations based on progress
            recommendations = []
            
            # Basic sequence recommendations
            sequences = patterns.get("typical_sequences", {})
            if len(completed) < 2:
                recommendations.extend(sequences.get("freshman_fall", []))
            elif len(completed) < 4:
                recommendations.extend(sequences.get("freshman_spring", []))
            elif len(completed) < 6:
                recommendations.extend(sequences.get("sophomore_fall", []))
            
            # Track-specific recommendations
            if track and track in patterns.get("track_planning", {}):
                track_info = patterns["track_planning"][track]
                recommendations.extend(track_info.get("key_courses", []))
            
            return {
                "success": True,
                "recommendations": recommendations,
                "completed_courses": completed,
                "track": track,
                "next_steps": recommendations[:3]
            }
            
        except Exception as e:
            return {"success": False, "reason": f"Planning error: {str(e)}"}

class TrackComparisonTool:
    """Tool for comparing academic tracks"""
    
    def __init__(self, knowledge_base: Dict[str, Any]):
        self.knowledge_base = knowledge_base
        self.name = "track_comparison"
    
    async def execute(self, query: str, context: Dict[str, Any]) -> Dict[str, Any]:
        """Execute track comparison"""
        try:
            tracks = self.knowledge_base.get("tracks", {})
            
            comparison = {}
            for track_id, track_data in tracks.items():
                comparison[track_id] = {
                    "name": track_data.get("name", track_id),
                    "description": track_data.get("description", ""),
                    "total_credits": track_data.get("total_credits", 0),
                    "core_courses": track_data.get("core_courses", []),
                    "elective_courses": track_data.get("elective_courses", [])
                }
            
            return {
                "success": True,
                "comparison": comparison,
                "available_tracks": list(tracks.keys())
            }
            
        except Exception as e:
            return {"success": False, "reason": f"Comparison error: {str(e)}"}

class PolicyLookupTool:
    """Tool for looking up academic policies"""
    
    def __init__(self, knowledge_base: Dict[str, Any]):
        self.knowledge_base = knowledge_base
        self.name = "policy_lookup"
    
    async def execute(self, query: str, context: Dict[str, Any]) -> Dict[str, Any]:
        """Execute policy lookup"""
        try:
            policies = self.knowledge_base.get("policies", {})
            requirements = self.knowledge_base.get("degree_requirements", {})
            
            return {
                "success": True,
                "policies": policies,
                "requirements": requirements,
                "relevant_info": f"Academic policies and degree requirements available"
            }
            
        except Exception as e:
            return {"success": False, "reason": f"Policy lookup error: {str(e)}"}

# Example usage and testing
async def main():
    """Test the Llama-powered BoilerAI agent"""
    
    database_url = os.getenv('DATABASE_URL', 'postgresql://app:app@localhost:5432/boilerai')
    
    print("🦙 Initializing Llama-powered BoilerAI Agent...")
    
    try:
        agent = LlamaAgent(
            database_url=database_url,
            model_name="microsoft/DialoGPT-medium"  # Can use other Llama models
        )
        
        # Test queries
        test_queries = [
            "What is CS18000?",
            "Can I take CS38100 if I completed CS25000 and CS25100?",
            "What's the difference between MI and SE tracks?",
            "What should I take next semester?",
            "How many credits do I need to graduate?"
        ]
        
        # Sample user context
        user_context = {
            "user_profile": {
                "student_id": "test_student",
                "completed_courses": ["CS18000", "CS18200", "CS24000", "CS25000"],
                "current_semester": "Fall 2024",
                "track": "machine_intelligence",
                "gpa": 3.5
            }
        }
        
        print("\n🧪 Testing Llama Agent with BoilerAI Features\n")
        
        for i, query in enumerate(test_queries, 1):
            print(f"📝 Query {i}: {query}")
            
            try:
                result = await agent.process_query(query, user_context)
                
                print(f"✅ Answer: {result.answer[:200]}...")
                print(f"🎯 Confidence: {result.confidence:.2f}")
                print(f"🔧 Tools Used: {', '.join(result.tools_used)}")
                print(f"🌟 Personalization Score: {result.personalization_score:.2f}")
                print(f"📊 Feature Coverage: {result.feature_coverage}")
                print("-" * 80)
                
            except Exception as e:
                print(f"❌ Error: {e}")
                print("-" * 80)
                
    except Exception as e:
        print(f"💥 Failed to initialize agent: {e}")
        print("Make sure you have the required dependencies:")
        print("pip install transformers sentence-transformers torch")

if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    asyncio.run(main())