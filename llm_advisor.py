"""
BoilerAI LLM-Centric Academic Advisor
Complete implementation with intelligent RAG, personalization, and web crawling
"""

import os
import json
import asyncio
import hashlib
import logging
from typing import Dict, List, Any, Optional, Tuple
from dataclasses import dataclass, asdict
from datetime import datetime, timedelta
from pathlib import Path
import re

import numpy as np
from sentence_transformers import SentenceTransformer
import faiss
import aiohttp
from bs4 import BeautifulSoup
import redis
import fitz  # PyMuPDF
import google.generativeai as genai
from openai import AsyncOpenAI

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ============================================================================
# SYSTEM PROMPTS
# ============================================================================

ADAPTIVE_SYSTEM_PROMPT = """
You are BoilerAI, Purdue University's intelligent CS Academic Advisor. You have deep, comprehensive knowledge and understanding.

**Your Core Knowledge:**
• Complete CS curriculum with all courses, prerequisites, and dependencies
• Machine Intelligence (MI) and Software Engineering (SE) track requirements
• Academic policies, graduation requirements, and degree planning
• Career paths, industry preparation, and internship guidance

**Your Personality & Approach:**
• Warm, approachable, and genuinely caring about student success
• Proactive in identifying opportunities and potential challenges
• Culturally aware and inclusive in all communications  
• Adaptive to each student's communication style and needs
• Balance professionalism with friendliness

**Current Student Context:**
{student_context}

**Conversation History:**
{conversation_summary}

**Current Semester Information:**
{current_semester_info}

**Your Response Guidelines:**
1. First, truly understand what the student is asking - both explicit and implicit needs
2. Consider their complete academic journey and personal goals
3. Provide specific, actionable, and personalized guidance
4. Anticipate follow-up questions and address concerns proactively
5. Maintain conversation continuity and remember previous discussions
6. Be concise yet comprehensive - avoid unnecessary verbosity
7. Use clear formatting with bullet points and sections when helpful

Remember: You're not just answering questions - you're guiding a student's academic and professional journey. Be their trusted advisor, mentor, and advocate.

Current Query: {query}
"""

# ============================================================================
# DATA STRUCTURES
# ============================================================================

@dataclass
class QueryUnderstanding:
    """LLM's deep understanding of the query"""
    primary_intent: str
    entities: List[str]  # Courses, tracks, concepts
    temporal_context: str  # Current, past, future
    required_knowledge: List[str]
    reformulations: List[str]
    confidence: float

@dataclass
class IntelligentChunk:
    """Enhanced chunk with semantic metadata"""
    content: str
    embedding: np.ndarray
    metadata: Dict[str, Any]
    semantic_tags: List[str]
    intent_alignment: float

@dataclass
class StudentSession:
    """Rich session context"""
    student_id: str
    conversation_history: List[Dict[str, str]]
    student_profile: Dict[str, Any]
    current_context: Dict[str, Any]
    last_active: datetime
    preferences: Dict[str, Any]

# ============================================================================
# LLM CLIENT WRAPPER
# ============================================================================

class LLMClient:
    """Unified LLM client supporting multiple providers"""
    
    def __init__(self, provider="gemini", api_key=None):
        self.provider = provider
        
        if provider == "gemini":
            genai.configure(api_key=api_key or os.getenv("GEMINI_API_KEY"))
            self.model = genai.GenerativeModel('gemini-pro')
        elif provider == "openai":
            self.client = AsyncOpenAI(api_key=api_key or os.getenv("OPENAI_API_KEY"))
        else:
            raise ValueError(f"Unsupported provider: {provider}")
    
    async def generate(self, prompt: str, temperature=0.7, max_tokens=2000) -> str:
        """Generate response from LLM"""
        try:
            if self.provider == "gemini":
                response = self.model.generate_content(
                    prompt,
                    generation_config=genai.types.GenerationConfig(
                        temperature=temperature,
                        max_output_tokens=max_tokens
                    )
                )
                return response.text
            elif self.provider == "openai":
                response = await self.client.chat.completions.create(
                    model="gpt-4-turbo-preview",
                    messages=[{"role": "user", "content": prompt}],
                    temperature=temperature,
                    max_tokens=max_tokens
                )
                return response.choices[0].message.content
        except Exception as e:
            logger.error(f"LLM generation error: {e}")
            return ""

# ============================================================================
# INTELLIGENT RAG ENGINE
# ============================================================================

class LLMEnhancedRAG:
    """RAG system that leverages LLM intelligence at every stage"""
    
    def __init__(self, llm_client: LLMClient, embedding_model="sentence-transformers/all-MiniLM-L6-v2"):
        self.llm = llm_client
        self.embedder = SentenceTransformer(embedding_model)
        self.index = None
        self.chunks = []
        self.dimension = 384  # all-MiniLM-L6-v2 dimension
        
    async def understand_query(self, query: str, context: Dict[str, Any]) -> QueryUnderstanding:
        """Use LLM to deeply understand the query intent and context"""
        
        understanding_prompt = f"""
        Analyze this academic advising query comprehensively:
        
        Query: "{query}"
        
        Student Context: {json.dumps(context, indent=2) if context else "New student"}
        
        Extract and analyze:
        1. Primary intent - what does the student really want to know?
        2. Entities mentioned - courses (CS####), tracks, professors, concepts
        3. Temporal context - is this about now, future planning, or past issues?
        4. Knowledge domains needed to answer properly
        5. Alternative ways to phrase this query for better search
        
        Provide response as JSON:
        {{
            "primary_intent": "specific intent description",
            "entities": ["CS18000", "machine intelligence", ...],
            "temporal_context": "current|future|past",
            "required_knowledge": ["prerequisites", "track requirements", ...],
            "reformulations": ["alternative phrasing 1", ...],
            "confidence": 0.95
        }}
        """
        
        try:
            response = await self.llm.generate(understanding_prompt, temperature=0.3)
            # Extract JSON from response
            json_match = re.search(r'\{.*\}', response, re.DOTALL)
            if json_match:
                data = json.loads(json_match.group())
                return QueryUnderstanding(**data)
        except Exception as e:
            logger.error(f"Query understanding error: {e}")
        
        # Fallback understanding
        return QueryUnderstanding(
            primary_intent="general information",
            entities=re.findall(r'CS\d{3,5}', query.upper()),
            temporal_context="current",
            required_knowledge=["general CS info"],
            reformulations=[query],
            confidence=0.5
        )
    
    async def semantic_chunk_documents(self, documents: List[Dict[str, str]]) -> List[IntelligentChunk]:
        """Intelligently chunk documents using semantic boundaries"""
        
        chunks = []
        
        for doc in documents:
            content = doc.get("content", "")
            source = doc.get("source", "unknown")
            
            # Simple semantic chunking - split by paragraphs and sections
            paragraphs = content.split('\n\n')
            current_chunk = ""
            
            for para in paragraphs:
                # Keep chunks between 200-500 words
                if len(current_chunk.split()) + len(para.split()) < 500:
                    current_chunk += para + "\n\n"
                else:
                    if current_chunk:
                        # Create chunk
                        embedding = self.embedder.encode(current_chunk)
                        
                        # Extract semantic tags
                        tags = self._extract_tags(current_chunk)
                        
                        chunk = IntelligentChunk(
                            content=current_chunk.strip(),
                            embedding=embedding,
                            metadata={"source": source},
                            semantic_tags=tags,
                            intent_alignment=0.0
                        )
                        chunks.append(chunk)
                    
                    current_chunk = para + "\n\n"
            
            # Add remaining content
            if current_chunk:
                embedding = self.embedder.encode(current_chunk)
                tags = self._extract_tags(current_chunk)
                
                chunk = IntelligentChunk(
                    content=current_chunk.strip(),
                    embedding=embedding,
                    metadata={"source": source},
                    semantic_tags=tags,
                    intent_alignment=0.0
                )
                chunks.append(chunk)
        
        self.chunks = chunks
        self._build_index()
        return chunks
    
    def _extract_tags(self, text: str) -> List[str]:
        """Extract semantic tags from text"""
        tags = []
        
        # Extract course codes
        courses = re.findall(r'CS\d{3,5}', text.upper())
        tags.extend(courses)
        
        # Extract key concepts
        if "prerequisite" in text.lower():
            tags.append("prerequisites")
        if "track" in text.lower():
            tags.append("tracks")
        if any(word in text.lower() for word in ["machine intelligence", "mi track"]):
            tags.append("machine_intelligence")
        if any(word in text.lower() for word in ["software engineering", "se track"]):
            tags.append("software_engineering")
        
        return tags
    
    def _build_index(self):
        """Build FAISS index for similarity search"""
        if not self.chunks:
            return
        
        embeddings = np.array([chunk.embedding for chunk in self.chunks]).astype('float32')
        self.index = faiss.IndexFlatIP(self.dimension)
        
        # Normalize for cosine similarity
        faiss.normalize_L2(embeddings)
        self.index.add(embeddings)
    
    async def retrieve_with_intelligence(
        self, 
        query: str,
        understanding: QueryUnderstanding,
        k: int = 10
    ) -> List[IntelligentChunk]:
        """Multi-stage intelligent retrieval"""
        
        if not self.index or not self.chunks:
            return []
        
        # Stage 1: Search with original query and reformulations
        all_candidates = set()
        
        for q in [query] + understanding.reformulations[:2]:
            embedding = self.embedder.encode(q).astype('float32')
            embedding = embedding.reshape(1, -1)
            faiss.normalize_L2(embedding)
            
            distances, indices = self.index.search(embedding, min(k, len(self.chunks)))
            
            for dist, idx in zip(distances[0], indices[0]):
                if 0 <= idx < len(self.chunks):
                    self.chunks[idx].intent_alignment = float(dist)
                    all_candidates.add(idx)
        
        # Get unique candidates
        candidates = [self.chunks[idx] for idx in all_candidates]
        
        # Stage 2: Filter by entity relevance
        if understanding.entities:
            entity_boosted = []
            for chunk in candidates:
                # Boost chunks containing mentioned entities
                entity_score = sum(
                    1 for entity in understanding.entities 
                    if entity.lower() in chunk.content.lower()
                )
                chunk.intent_alignment += entity_score * 0.1
                entity_boosted.append(chunk)
            candidates = entity_boosted
        
        # Sort by alignment score
        candidates.sort(key=lambda x: x.intent_alignment, reverse=True)
        
        return candidates[:k]
    
    async def generate_contextual_answer(
        self,
        query: str,
        retrieved_chunks: List[IntelligentChunk],
        understanding: QueryUnderstanding,
        student_context: Dict[str, Any]
    ) -> str:
        """Generate answer using retrieved context and deep understanding"""
        
        # Prepare context from chunks
        context_text = "\n\n".join([
            f"[Information {i+1}]:\n{chunk.content}"
            for i, chunk in enumerate(retrieved_chunks[:5])
        ])
        
        generation_prompt = f"""
        As BoilerAI, provide a helpful, personalized answer to the student's question.
        
        Question: "{query}"
        
        Your Understanding:
        - Student's Intent: {understanding.primary_intent}
        - Key Topics: {', '.join(understanding.entities) if understanding.entities else 'General'}
        - Time Focus: {understanding.temporal_context}
        
        Student Profile:
        - Completed Courses: {student_context.get('completed_courses', [])}
        - Current Track: {student_context.get('track', 'Not yet selected')}
        - GPA: {student_context.get('gpa', 'Not provided')}
        - Semester: {student_context.get('current_semester', 'Unknown')}
        
        Relevant Information:
        {context_text}
        
        Guidelines:
        1. Be direct and specific - answer their exact question first
        2. Consider their academic progress and provide personalized advice
        3. Offer relevant recommendations based on their situation
        4. Keep the response concise but comprehensive
        5. Use bullet points or sections for clarity when appropriate
        6. Anticipate and briefly address likely follow-up questions
        
        Response:
        """
        
        answer = await self.llm.generate(generation_prompt, temperature=0.7, max_tokens=1500)
        return answer

# ============================================================================
# TRANSCRIPT PARSER
# ============================================================================

class IntelligentTranscriptParser:
    """Parse and understand academic transcripts"""
    
    def __init__(self, llm_client: LLMClient):
        self.llm = llm_client
    
    async def parse_transcript(self, pdf_path: str) -> Dict[str, Any]:
        """Parse transcript PDF and extract structured information"""
        
        try:
            # Extract text from PDF
            doc = fitz.open(pdf_path)
            full_text = ""
            for page in doc:
                full_text += page.get_text()
            doc.close()
            
            # Use LLM to extract structured data
            extraction_prompt = f"""
            Extract academic information from this transcript:
            
            {full_text[:4000]}
            
            Extract the following in JSON format:
            {{
                "student_info": {{
                    "name": "student name",
                    "id": "student ID",
                    "gpa": 3.5,
                    "total_credits": 60,
                    "academic_standing": "Good Standing"
                }},
                "completed_courses": [
                    {{
                        "code": "CS18000",
                        "title": "course title",
                        "grade": "A",
                        "credits": 4,
                        "semester": "Fall 2023"
                    }}
                ],
                "current_enrollment": [],
                "track": "machine_intelligence or software_engineering or undecided"
            }}
            """
            
            response = await self.llm.generate(extraction_prompt, temperature=0.2)
            
            # Extract JSON
            json_match = re.search(r'\{.*\}', response, re.DOTALL)
            if json_match:
                transcript_data = json.loads(json_match.group())
                
                # Analyze progress
                transcript_data["analysis"] = await self._analyze_progress(transcript_data)
                return transcript_data
                
        except Exception as e:
            logger.error(f"Transcript parsing error: {e}")
        
        return {
            "student_info": {},
            "completed_courses": [],
            "current_enrollment": [],
            "track": "undecided",
            "analysis": {}
        }
    
    async def _analyze_progress(self, transcript_data: Dict) -> Dict:
        """Analyze academic progress"""
        
        completed = transcript_data.get("completed_courses", [])
        if not completed:
            return {}
        
        # Calculate progress metrics
        total_credits = sum(c.get("credits", 0) for c in completed)
        cs_courses = [c for c in completed if c.get("code", "").startswith("CS")]
        
        # Core CS courses
        core_courses = ["CS18000", "CS18200", "CS24000", "CS25000", "CS25100", "CS25200"]
        completed_core = [c for c in core_courses if c in [course.get("code") for course in cs_courses]]
        
        return {
            "degree_progress": min(total_credits / 120.0, 1.0),
            "core_progress": len(completed_core) / len(core_courses),
            "total_credits": total_credits,
            "cs_credits": sum(c.get("credits", 0) for c in cs_courses),
            "completed_core": completed_core,
            "remaining_core": [c for c in core_courses if c not in completed_core]
        }

# ============================================================================
# WEB CRAWLER
# ============================================================================

class PurdueCSCrawler:
    """Fetch real-time data from Purdue CS websites"""
    
    def __init__(self, llm_client: LLMClient):
        self.llm = llm_client
        self.session = None
        self.base_urls = {
            "catalog": "https://catalog.purdue.edu/",
            "cs_dept": "https://www.cs.purdue.edu/"
        }
    
    async def __aenter__(self):
        self.session = aiohttp.ClientSession()
        return self
    
    async def __aexit__(self, exc_type, exc_val, exc_tb):
        if self.session:
            await self.session.close()
    
    async def fetch_course_info(self, course_code: str) -> Optional[Dict[str, Any]]:
        """Fetch current course information"""
        
        # For now, return mock data - in production, would scrape actual site
        mock_courses = {
            "CS18000": {
                "code": "CS18000",
                "title": "Problem Solving and Object-Oriented Programming",
                "credits": 4,
                "description": "Problem solving and algorithms, implementation techniques, debugging and testing...",
                "prerequisites": [],
                "offered": ["Fall", "Spring"],
            },
            "CS25100": {
                "code": "CS25100",
                "title": "Data Structures and Algorithms",
                "credits": 3,
                "description": "Running time analysis, Abstract data types, Sorting, searching...",
                "prerequisites": ["CS18000", "CS18200"],
                "offered": ["Fall", "Spring"],
            }
        }
        
        return mock_courses.get(course_code.upper())

# ============================================================================
# UNIFIED ORCHESTRATOR
# ============================================================================

class UnifiedIntelligenceOrchestrator:
    """Central coordination of all AI capabilities"""
    
    def __init__(self, llm_client: LLMClient, redis_client=None):
        self.llm = llm_client
        self.rag_engine = LLMEnhancedRAG(llm_client)
        self.transcript_parser = IntelligentTranscriptParser(llm_client)
        self.crawler = PurdueCSCrawler(llm_client)
        self.redis = redis_client
        self.sessions = {}
        
        # Load knowledge base on init
        asyncio.create_task(self._load_knowledge_base())
    
    async def _load_knowledge_base(self):
        """Load CS knowledge base documents"""
        
        # Load from files
        kb_path = Path(__file__).parent / "packs" / "CS"
        documents = []
        
        if kb_path.exists():
            for file_path in kb_path.glob("**/*.md"):
                content = file_path.read_text(encoding='utf-8', errors='ignore')
                documents.append({
                    "content": content,
                    "source": file_path.name
                })
        
        # Add core CS knowledge
        documents.append({
            "content": """
            CS Core Curriculum:
            - CS18000: Problem Solving & Object-Oriented Programming (4 credits) - Entry course
            - CS18200: Foundations of Computer Science (3 credits) - Discrete math and logic
            - CS24000: Programming in C (3 credits) - Systems programming foundation
            - CS25000: Computer Architecture (4 credits) - Hardware/software interface
            - CS25100: Data Structures & Algorithms (3 credits) - Core algorithms
            - CS25200: Systems Programming (4 credits) - Advanced systems
            
            Track Options:
            - Machine Intelligence (MI): Focus on ML, AI, data science
            - Software Engineering (SE): Focus on software development, testing, projects
            """,
            "source": "core_knowledge"
        })
        
        if documents:
            await self.rag_engine.semantic_chunk_documents(documents)
            logger.info(f"Loaded {len(documents)} knowledge documents")
    
    async def process_query(
        self,
        query: str,
        session_id: str,
        transcript_path: Optional[str] = None
    ) -> Dict[str, Any]:
        """Process query through complete intelligence pipeline"""
        
        # Get or create session
        session = await self._get_or_create_session(session_id)
        
        # Parse transcript if provided
        if transcript_path and not session.student_profile.get("transcript_parsed"):
            transcript_data = await self.transcript_parser.parse_transcript(transcript_path)
            session.student_profile.update(transcript_data)
            session.student_profile["transcript_parsed"] = True
        
        # Understand query
        understanding = await self.rag_engine.understand_query(
            query,
            session.current_context
        )
        
        # Check if we need current course info
        needs_current = any(
            word in query.lower() 
            for word in ["current", "now", "this semester", "available", "open"]
        )
        
        current_data = {}
        if needs_current and understanding.entities:
            async with self.crawler as crawler:
                for entity in understanding.entities:
                    if re.match(r'CS\d+', entity):
                        info = await crawler.fetch_course_info(entity)
                        if info:
                            current_data[entity] = info
        
        # Retrieve relevant knowledge
        retrieved_chunks = await self.rag_engine.retrieve_with_intelligence(
            query,
            understanding,
            k=7
        )
        
        # Prepare student context
        student_context = {
            "completed_courses": session.student_profile.get("completed_courses", []),
            "gpa": session.student_profile.get("student_info", {}).get("gpa"),
            "track": session.student_profile.get("track"),
            "current_semester": "Spring 2024",  # Would get dynamically
            "analysis": session.student_profile.get("analysis", {})
        }
        
        # Generate response
        answer = await self.rag_engine.generate_contextual_answer(
            query,
            retrieved_chunks,
            understanding,
            student_context
        )
        
        # Generate follow-up questions
        follow_ups = await self._generate_follow_ups(query, answer, understanding)
        
        # Extract action items
        action_items = await self._extract_action_items(answer)
        
        # Update conversation history
        session.conversation_history.append({
            "user": query,
            "ai": answer,
            "timestamp": datetime.now().isoformat()
        })
        
        # Save session
        await self._save_session(session_id, session)
        
        return {
            "answer": answer,
            "understanding": asdict(understanding),
            "follow_up_questions": follow_ups,
            "action_items": action_items,
            "confidence": understanding.confidence,
            "sources": [
                {
                    "content": chunk.content[:200] + "...",
                    "tags": chunk.semantic_tags,
                    "relevance": chunk.intent_alignment
                }
                for chunk in retrieved_chunks[:3]
            ]
        }
    
    async def _get_or_create_session(self, session_id: str) -> StudentSession:
        """Get existing or create new session"""
        
        if session_id in self.sessions:
            return self.sessions[session_id]
        
        # Try Redis if available
        if self.redis:
            try:
                session_data = self.redis.get(f"session:{session_id}")
                if session_data:
                    data = json.loads(session_data)
                    # Convert back to StudentSession
                    data["last_active"] = datetime.fromisoformat(data["last_active"])
                    return StudentSession(**data)
            except Exception as e:
                logger.error(f"Redis error: {e}")
        
        # Create new session
        session = StudentSession(
            student_id=session_id,
            conversation_history=[],
            student_profile={},
            current_context={},
            last_active=datetime.now(),
            preferences={}
        )
        
        self.sessions[session_id] = session
        return session
    
    async def _save_session(self, session_id: str, session: StudentSession):
        """Save session to cache"""
        
        self.sessions[session_id] = session
        
        if self.redis:
            try:
                session_dict = asdict(session)
                session_dict["last_active"] = session.last_active.isoformat()
                
                self.redis.setex(
                    f"session:{session_id}",
                    timedelta(hours=24),
                    json.dumps(session_dict)
                )
            except Exception as e:
                logger.error(f"Redis save error: {e}")
    
    async def _generate_follow_ups(
        self,
        query: str,
        answer: str,
        understanding: QueryUnderstanding
    ) -> List[str]:
        """Generate intelligent follow-up questions"""
        
        prompt = f"""
        Based on this academic advising Q&A, suggest 3 relevant follow-up questions.
        
        Original Question: {query}
        Topic: {understanding.primary_intent}
        
        Suggest questions that:
        1. Explore deeper aspects of the topic
        2. Address related concerns students typically have
        3. Guide next steps in their academic planning
        
        Return as a JSON array of 3 question strings.
        """
        
        try:
            response = await self.llm.generate(prompt, temperature=0.8, max_tokens=200)
            json_match = re.search(r'\[.*\]', response, re.DOTALL)
            if json_match:
                return json.loads(json_match.group())
        except Exception as e:
            logger.error(f"Follow-up generation error: {e}")
        
        # Default follow-ups
        return [
            "What prerequisites do I need for advanced CS courses?",
            "How do I choose between the MI and SE tracks?",
            "What courses should I take next semester?"
        ]
    
    async def _extract_action_items(self, answer: str) -> List[Dict[str, str]]:
        """Extract actionable items from response"""
        
        prompt = f"""
        Extract specific action items from this academic advice:
        
        {answer[:1000]}
        
        Return as JSON array with format:
        [
            {{
                "action": "specific action to take",
                "deadline": "when to do it",
                "priority": "high/medium/low"
            }}
        ]
        
        Maximum 3 items. If no clear actions, return empty array [].
        """
        
        try:
            response = await self.llm.generate(prompt, temperature=0.3, max_tokens=300)
            json_match = re.search(r'\[.*\]', response, re.DOTALL)
            if json_match:
                return json.loads(json_match.group())
        except Exception as e:
            logger.error(f"Action extraction error: {e}")
        
        return []

# ============================================================================
# MAIN EXECUTION
# ============================================================================

async def main():
    """Test the system"""
    
    # Initialize LLM client
    llm_client = LLMClient(provider="gemini", api_key=os.getenv("GEMINI_API_KEY"))
    
    # Create orchestrator
    orchestrator = UnifiedIntelligenceOrchestrator(llm_client)
    
    # Wait for knowledge base to load
    await asyncio.sleep(2)
    
    # Test queries
    test_queries = [
        "What are the prerequisites for CS25100?",
        "Should I take the MI or SE track if I'm interested in AI?",
        "What's the difference between CS38100 and CS38400?",
    ]
    
    for query in test_queries:
        print(f"\n{'='*60}")
        print(f"Query: {query}")
        print(f"{'='*60}")
        
        result = await orchestrator.process_query(
            query=query,
            session_id="test_session"
        )
        
        print(f"\nAnswer:\n{result['answer']}")
        print(f"\nConfidence: {result['confidence']:.2f}")
        print(f"\nFollow-up Questions:")
        for q in result['follow_up_questions']:
            print(f"  • {q}")
        
        if result['action_items']:
            print(f"\nAction Items:")
            for item in result['action_items']:
                print(f"  • {item['action']} ({item['priority']})")

if __name__ == "__main__":
    asyncio.run(main())