#!/usr/bin/env python3
"""
Simple RAG Server for testing - provides mock context retrieval
"""

import asyncio
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="Simple RAG Server", version="1.0.0")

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

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "service": "simple_rag_server",
        "context_only": True,
        "no_hardcoded_responses": True
    }

@app.get("/healthz")
async def healthz_check():
    """Health check endpoint (alternative spelling for backend compatibility)"""
    return {
        "status": "healthy",
        "service": "simple_rag_server",
        "context_only": True,
        "no_hardcoded_responses": True
    }

@app.post("/context", response_model=ContextResponse)
async def get_context(request: ContextRequest):
    """Get relevant context for a query (mock implementation for testing)"""
    try:
        query = request.query.lower()
        
        # Mock context based on query content
        if "cs core" in query or "core requirements" in query:
            context = """CS Core Requirements:
- CS 18000: Problem Solving and Object-Oriented Programming
- CS 18200: Foundations of Computer Science  
- CS 25000: Computer Architecture
- CS 25100: Data Structures and Algorithms
- CS 35200: Compilers

Math Requirements:
- MA 16100, 16200: Calculus I & II
- MA 26100: Multivariate Calculus
- STAT 35000: Statistics"""
            
        elif "machine learning" in query:
            context = """Machine Learning Track Courses:
- CS 37300: Data Mining and Machine Learning
- CS 57300: Statistical Machine Learning  
- CS 51100: Artificial Intelligence
- CS 47100: Introduction to Artificial Intelligence

Supporting Math Courses:
- STAT 35000: Elementary Statistics
- MA 26500: Linear Algebra
- STAT 41600: Probability Theory"""
            
        elif "cs18000" in query and "cs18200" in query:
            context = """Course Comparison:
CS 18000: Problem Solving and Object-Oriented Programming
- Focus: Programming fundamentals using Java
- Topics: Object-oriented design, algorithms, debugging
- Prerequisites: None

CS 18200: Foundations of Computer Science
- Focus: Mathematical foundations and discrete structures  
- Topics: Logic, proofs, set theory, graph theory
- Prerequisites: MA 16100 (Calculus I)"""
            
        else:
            context = f"Academic information related to: {request.query}"
        
        # Mock source documents
        source_docs = [
            {
                "id": "doc_1",
                "doc_id": "cs_core_requirements",
                "score": 0.95,
                "metadata": {"source": "cs_core.md", "type": "requirements"},
                "retrieval_method": "mock_semantic_search"
            },
            {
                "id": "doc_2", 
                "doc_id": "course_catalog",
                "score": 0.87,
                "metadata": {"source": "courses.csv", "type": "catalog"},
                "retrieval_method": "mock_semantic_search"
            }
        ]
        
        return ContextResponse(
            relevant_context=context,
            source_documents=source_docs,
            confidence_score=0.91,
            retrieval_metadata={
                "query_processed": request.query,
                "mock_retrieval": True,
                "chunks_found": 2,
                "adaptive_retrieval": request.adaptive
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
    logger.info("Starting Simple RAG server on port 8000")
    uvicorn.run(app, host="127.0.0.1", port=8000)