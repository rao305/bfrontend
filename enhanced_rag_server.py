#!/usr/bin/env python3
"""
Enhanced RAG Server with Full Knowledge Base Integration
Loads complete Purdue CS knowledge base for comprehensive academic advising
"""

import asyncio
import json
import csv
import os
from pathlib import Path
from typing import Optional, List, Dict, Any
import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import re
from collections import defaultdict

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="Enhanced RAG Server", version="2.0.0")

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ContextRequest(BaseModel):
    query: str
    top_k: Optional[int] = 5
    student_profile: Optional[Dict[str, Any]] = None
    adaptive: Optional[bool] = False

class ContextResponse(BaseModel):
    relevant_context: str
    source_documents: List[Dict[str, Any]]
    confidence_score: float
    retrieval_metadata: Dict[str, Any]

class KnowledgeBase:
    def __init__(self):
        self.courses = {}
        self.tracks = {}
        self.requirements = {}
        self.prereqs = {}
        self.course_descriptions = {}
        self.policies = {}
        self.loaded = False
        
    async def load_knowledge_base(self):
        """Load complete knowledge base from all sources"""
        try:
            base_path = Path(".")
            kb_path = base_path / "BOILERAI_KNOWLEDGE_BASE.json"
            packs_path = base_path / "packs" / "CS"
            
            logger.info(f"Loading knowledge base from {kb_path} and {packs_path}")
            
            # Load main knowledge base JSON
            if kb_path.exists():
                with open(kb_path, 'r') as f:
                    kb_data = json.load(f)
                    if 'courses' in kb_data:
                        self.courses.update(kb_data['courses'])
                    if 'tracks' in kb_data:
                        self.tracks.update(kb_data.get('tracks', {}))
                    if 'requirements' in kb_data:
                        self.requirements.update(kb_data.get('requirements', {}))
                logger.info(f"Loaded main KB: {len(self.courses)} courses")
            
            # Load packs data
            if packs_path.exists():
                await self._load_packs_data(packs_path)
            
            # Load course documentation
            docs_path = packs_path / "docs"
            if docs_path.exists():
                await self._load_course_docs(docs_path)
            
            self.loaded = True
            logger.info(f"Knowledge base loaded successfully: {len(self.courses)} courses, {len(self.tracks)} tracks, {len(self.course_descriptions)} descriptions")
            
        except Exception as e:
            logger.error(f"Failed to load knowledge base: {e}")
            self.loaded = False
    
    async def _load_packs_data(self, packs_path: Path):
        """Load data from packs directory"""
        # Load courses.csv
        courses_csv = packs_path / "courses.csv"
        if courses_csv.exists():
            with open(courses_csv, 'r') as f:
                reader = csv.DictReader(f)
                for row in reader:
                    course_id = row.get('id', '')
                    if course_id:
                        self.courses[course_id] = {
                            'title': row.get('title', ''),
                            'credits': int(row.get('credits', 0)) if row.get('credits', '').isdigit() else 0,
                            'level': row.get('level', ''),
                            'department': row.get('department', ''),
                        }
        
        # Load tracks.json
        tracks_json = packs_path / "tracks.json"
        if tracks_json.exists():
            with open(tracks_json, 'r') as f:
                tracks_data = json.load(f)
                self.tracks.update(tracks_data)
        
        # Load requirements.json
        requirements_json = packs_path / "requirements.json"
        if requirements_json.exists():
            with open(requirements_json, 'r') as f:
                req_data = json.load(f)
                self.requirements.update(req_data)
        
        # Load prereqs.jsonl
        prereqs_jsonl = packs_path / "prereqs.jsonl"
        if prereqs_jsonl.exists():
            with open(prereqs_jsonl, 'r') as f:
                for line in f:
                    if line.strip():
                        prereq_data = json.loads(line)
                        dst_course = prereq_data.get('dst_course', '')
                        if dst_course:
                            self.prereqs[dst_course] = prereq_data
        
        # Load policies.json
        policies_json = packs_path / "policies.json"
        if policies_json.exists():
            with open(policies_json, 'r') as f:
                self.policies = json.load(f)
    
    async def _load_course_docs(self, docs_path: Path):
        """Load course documentation from docs directory"""
        # Load course pages
        course_pages_path = docs_path / "course_pages"
        if course_pages_path.exists():
            for md_file in course_pages_path.glob("*.md"):
                if md_file.name.startswith('_'):
                    continue
                    
                course_id = md_file.stem.upper()
                with open(md_file, 'r') as f:
                    content = f.read()
                    self.course_descriptions[course_id] = content
        
        # Load general docs
        for md_file in docs_path.glob("*.md"):
            doc_name = md_file.stem
            with open(md_file, 'r') as f:
                content = f.read()
                self.course_descriptions[f"doc_{doc_name}"] = content
    
    def search_courses(self, query: str, top_k: int = 5) -> List[Dict[str, Any]]:
        """Search courses using text matching"""
        query_lower = query.lower()
        results = []
        
        # Extract course codes from query
        course_codes = re.findall(r'\b(CS|MA|STAT|MATH)\s*(\d{3,5})\b', query_lower.upper())
        found_course_codes = []
        for prefix, number in course_codes:
            # Handle both 3-digit and 5-digit formats
            if len(number) == 3:
                full_code = f"{prefix}{number}00"
            else:
                full_code = f"{prefix}{number}"
            found_course_codes.append(full_code)
        
        # Direct course matches get highest priority
        for course_code in found_course_codes:
            if course_code in self.courses:
                results.append({
                    'id': f"course_{course_code}",
                    'doc_id': course_code,
                    'score': 0.95,
                    'content': self._format_course_info(course_code),
                    'metadata': {
                        'source': f"{course_code}.md",
                        'type': "course_page",
                        'course_id': course_code
                    }
                })
        
        # Search in course descriptions
        for doc_id, content in self.course_descriptions.items():
            score = self._calculate_relevance_score(query_lower, content.lower())
            if score > 0.3:
                results.append({
                    'id': f"doc_{doc_id}",
                    'doc_id': doc_id,
                    'score': score,
                    'content': content[:1000] + "..." if len(content) > 1000 else content,
                    'metadata': {
                        'source': f"{doc_id}.md",
                        'type': "documentation"
                    }
                })
        
        # Search in course titles and descriptions
        for course_id, course_data in self.courses.items():
            if course_id not in found_course_codes:  # Don't duplicate direct matches
                course_text = f"{course_data.get('title', '')} {course_data.get('description', '')}".lower()
                score = self._calculate_relevance_score(query_lower, course_text)
                if score > 0.2:
                    results.append({
                        'id': f"course_{course_id}",
                        'doc_id': course_id,
                        'score': score,
                        'content': self._format_course_info(course_id),
                        'metadata': {
                            'source': f"{course_id}.md",
                            'type': "course_info",
                            'course_id': course_id
                        }
                    })
        
        # Search in tracks
        for track_id, track_data in self.tracks.items():
            track_text = json.dumps(track_data).lower()
            score = self._calculate_relevance_score(query_lower, track_text)
            if score > 0.25:
                results.append({
                    'id': f"track_{track_id}",
                    'doc_id': track_id,
                    'score': score,
                    'content': json.dumps(track_data, indent=2),
                    'metadata': {
                        'source': f"track_{track_id}.json",
                        'type': "track_info"
                    }
                })
        
        # Sort by score and return top results
        results.sort(key=lambda x: x['score'], reverse=True)
        return results[:top_k]
    
    def _calculate_relevance_score(self, query: str, text: str) -> float:
        """Calculate relevance score between query and text"""
        query_terms = set(re.findall(r'\b\w+\b', query.lower()))
        text_terms = set(re.findall(r'\b\w+\b', text.lower()))
        
        if not query_terms:
            return 0.0
        
        # Basic term overlap
        overlap = len(query_terms.intersection(text_terms))
        base_score = overlap / len(query_terms)
        
        # Boost for course codes
        course_code_pattern = r'\b(CS|MA|STAT|MATH)\s*\d{3,5}\b'
        query_courses = set(re.findall(course_code_pattern, query.upper()))
        text_courses = set(re.findall(course_code_pattern, text.upper()))
        if query_courses and text_courses and query_courses.intersection(text_courses):
            base_score += 0.4
        
        # Boost for exact phrase matches
        for term in query_terms:
            if len(term) > 3 and term in text:
                base_score += 0.1
        
        return min(base_score, 1.0)
    
    def _format_course_info(self, course_id: str) -> str:
        """Format course information for display"""
        if course_id not in self.courses:
            return f"Course {course_id} not found"
        
        course = self.courses[course_id]
        info = f"## {course_id}: {course.get('title', 'Unknown Title')}\n\n"
        info += f"**Credits:** {course.get('credits', 'Unknown')}\n"
        info += f"**Level:** {course.get('level', 'Unknown')}\n"
        info += f"**Department:** {course.get('department', 'Unknown')}\n"
        
        if course.get('description'):
            info += f"\n**Description:** {course['description']}\n"
        
        # Add prerequisites if available
        if course_id in self.prereqs:
            prereq_info = self.prereqs[course_id]
            info += f"\n**Prerequisites:** {prereq_info.get('expr', 'See catalog')}\n"
        
        return info

# Global knowledge base instance
kb = KnowledgeBase()

@app.on_event("startup")
async def startup_event():
    """Initialize knowledge base on startup"""
    logger.info("Starting Enhanced RAG Server - loading knowledge base...")
    await kb.load_knowledge_base()
    if kb.loaded:
        logger.info(f"Knowledge base loaded: {len(kb.courses)} courses, {len(kb.tracks)} tracks")
    else:
        logger.error("Failed to load knowledge base")

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "service": "enhanced_rag_server",
        "knowledge_base_loaded": kb.loaded,
        "total_courses": len(kb.courses),
        "total_tracks": len(kb.tracks),
        "total_docs": len(kb.course_descriptions),
        "version": "2.0.0"
    }

@app.get("/healthz")
async def healthz_check():
    """Health check endpoint (alternative spelling for backend compatibility)"""
    return await health_check()

@app.post("/context", response_model=ContextResponse)
async def get_context(request: ContextRequest):
    """Get relevant context for a query using full knowledge base"""
    try:
        if not kb.loaded:
            logger.warning("Knowledge base not loaded, using fallback")
            return ContextResponse(
                relevant_context="Knowledge base not available",
                source_documents=[],
                confidence_score=0.0,
                retrieval_metadata={
                    "error": "knowledge_base_not_loaded",
                    "chunks_found": 0
                }
            )
        
        # Search the knowledge base
        search_results = kb.search_courses(request.query, request.top_k)
        
        if not search_results:
            return ContextResponse(
                relevant_context=f"No relevant information found for: {request.query}",
                source_documents=[],
                confidence_score=0.0,
                retrieval_metadata={
                    "query_processed": request.query,
                    "chunks_found": 0,
                    "search_method": "enhanced_kb_search"
                }
            )
        
        # Combine relevant context
        context_parts = []
        for result in search_results:
            context_parts.append(result['content'])
        
        combined_context = "\n\n---\n\n".join(context_parts)
        
        # Calculate average confidence
        avg_confidence = sum(r['score'] for r in search_results) / len(search_results)
        
        # Format source documents for response
        source_docs = []
        for result in search_results:
            source_docs.append({
                "id": result['id'],
                "doc_id": result['doc_id'],
                "score": result['score'],
                "metadata": result['metadata'],
                "retrieval_method": "enhanced_kb_search"
            })
        
        return ContextResponse(
            relevant_context=combined_context,
            source_documents=source_docs,
            confidence_score=avg_confidence,
            retrieval_metadata={
                "query_processed": request.query,
                "chunks_found": len(search_results),
                "adaptive_retrieval": request.adaptive,
                "search_method": "enhanced_kb_search",
                "knowledge_base_stats": {
                    "total_courses": len(kb.courses),
                    "total_tracks": len(kb.tracks),
                    "total_docs": len(kb.course_descriptions)
                }
            }
        )
        
    except Exception as e:
        logger.error(f"Context retrieval failed: {e}")
        return ContextResponse(
            relevant_context="",
            source_documents=[],
            confidence_score=0.0,
            retrieval_metadata={
                "error": str(e),
                "chunks_found": 0
            }
        )

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv('RAG_PORT', 8000))
    logger.info(f"Starting Enhanced RAG server on port {port}")
    uvicorn.run(app, host="127.0.0.1", port=port)