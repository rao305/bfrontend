"""
FastAPI Application for LLM-Centric Academic Advisor
Production-ready API with all endpoints
"""

import os
import json
import logging
from typing import Optional, List, Dict, Any
from datetime import datetime
import asyncio
from pathlib import Path
import tempfile

from fastapi import FastAPI, HTTPException, UploadFile, File, Request, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, JSONResponse
from pydantic import BaseModel
import uvicorn
import redis

from llm_advisor import (
    UnifiedIntelligenceOrchestrator,
    LLMClient,
    StudentSession
)

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ============================================================================
# FASTAPI APP
# ============================================================================

app = FastAPI(
    title="BoilerAI Intelligent Academic Advisor",
    description="LLM-powered CS academic advising with personalization",
    version="2.0.0"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
        "*"  # For development - restrict in production
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============================================================================
# REQUEST/RESPONSE MODELS
# ============================================================================

class ChatRequest(BaseModel):
    message: str
    session_id: Optional[str] = None
    include_reasoning: bool = False
    provider: Optional[str] = "gemini"
    api_key: Optional[str] = None

class StreamChatRequest(BaseModel):
    message: str
    session_id: Optional[str] = None
    provider: Optional[str] = "gemini"
    api_key: Optional[str] = None

class ChatResponse(BaseModel):
    answer: str
    follow_up_questions: List[str]
    action_items: List[Dict[str, str]]
    confidence: float
    reasoning: Optional[Dict] = None
    sources: Optional[List[Dict]] = None

class TranscriptUploadResponse(BaseModel):
    success: bool
    message: str
    analysis: Optional[Dict] = None
    recommendations: Optional[List[Dict]] = None

class SessionContextResponse(BaseModel):
    student_profile: Dict[str, Any]
    conversation_length: int
    last_active: str
    track: Optional[str] = None
    completed_courses: List[str]
    gpa: Optional[float] = None

class FeedbackRequest(BaseModel):
    session_id: str
    message_id: Optional[str] = None
    helpful: bool
    feedback: Optional[str] = None

# ============================================================================
# GLOBAL STATE
# ============================================================================

orchestrator: Optional[UnifiedIntelligenceOrchestrator] = None
redis_client: Optional[redis.Redis] = None

# ============================================================================
# STARTUP/SHUTDOWN
# ============================================================================

@app.on_event("startup")
async def startup_event():
    """Initialize services on startup"""
    global orchestrator, redis_client
    
    logger.info("Starting BoilerAI Intelligent Advisor...")
    
    # Initialize Redis (optional)
    try:
        redis_client = redis.Redis(
            host=os.getenv("REDIS_HOST", "localhost"),
            port=int(os.getenv("REDIS_PORT", 6379)),
            decode_responses=True
        )
        redis_client.ping()
        logger.info("Redis connected successfully")
    except Exception as e:
        logger.warning(f"Redis not available: {e}. Using in-memory sessions.")
        redis_client = None
    
    # Initialize LLM client
    provider = os.getenv("LLM_PROVIDER", "gemini")
    api_key = os.getenv("GEMINI_API_KEY" if provider == "gemini" else "OPENAI_API_KEY")
    
    if not api_key:
        logger.warning("No API key found in environment. API key must be provided with requests.")
    
    llm_client = LLMClient(provider=provider, api_key=api_key)
    
    # Initialize orchestrator
    orchestrator = UnifiedIntelligenceOrchestrator(llm_client, redis_client)
    
    # Wait for knowledge base to load
    await asyncio.sleep(2)
    
    logger.info("BoilerAI Intelligent Advisor ready!")

@app.on_event("shutdown")
async def shutdown_event():
    """Cleanup on shutdown"""
    if redis_client:
        redis_client.close()

# ============================================================================
# MAIN ENDPOINTS
# ============================================================================

@app.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    """
    Main chat endpoint for academic advising
    """
    
    if not orchestrator:
        raise HTTPException(500, "Service not initialized")
    
    # Use provided session ID or generate one
    session_id = request.session_id or f"session_{datetime.now().timestamp()}"
    
    # Process with optional API key override
    if request.api_key:
        # Create temporary orchestrator with provided key
        llm_client = LLMClient(provider=request.provider, api_key=request.api_key)
        temp_orchestrator = UnifiedIntelligenceOrchestrator(llm_client, redis_client)
        result = await temp_orchestrator.process_query(
            query=request.message,
            session_id=session_id
        )
    else:
        result = await orchestrator.process_query(
            query=request.message,
            session_id=session_id
        )
    
    # Build response
    response = ChatResponse(
        answer=result["answer"],
        follow_up_questions=result.get("follow_up_questions", []),
        action_items=result.get("action_items", []),
        confidence=result.get("confidence", 0.8),
        sources=result.get("sources")
    )
    
    if request.include_reasoning:
        response.reasoning = result.get("understanding")
    
    return response

@app.post("/chat/stream")
async def stream_chat(request: StreamChatRequest):
    """
    Streaming chat endpoint for real-time responses
    """
    
    async def generate():
        """Generate streaming response"""
        
        session_id = request.session_id or f"session_{datetime.now().timestamp()}"
        
        # Process query
        result = await orchestrator.process_query(
            query=request.message,
            session_id=session_id
        )
        
        # Stream the answer in chunks
        answer = result["answer"]
        chunk_size = 50  # Characters per chunk
        
        for i in range(0, len(answer), chunk_size):
            chunk = answer[i:i + chunk_size]
            yield f"data: {json.dumps({'chunk': chunk})}\n\n"
            await asyncio.sleep(0.05)  # Small delay for streaming effect
        
        # Send completion signal with metadata
        completion_data = {
            "done": True,
            "follow_up_questions": result.get("follow_up_questions", []),
            "action_items": result.get("action_items", []),
            "confidence": result.get("confidence", 0.8)
        }
        yield f"data: {json.dumps(completion_data)}\n\n"
    
    return StreamingResponse(generate(), media_type="text/event-stream")

# ============================================================================
# TRANSCRIPT ENDPOINTS
# ============================================================================

@app.post("/transcript/upload", response_model=TranscriptUploadResponse)
async def upload_transcript(
    session_id: str,
    file: UploadFile = File(...),
    background_tasks: BackgroundTasks = BackgroundTasks()
):
    """
    Upload and parse student transcript
    """
    
    if not file.filename.endswith('.pdf'):
        raise HTTPException(400, "Only PDF transcripts are supported")
    
    # Save uploaded file
    with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
        content = await file.read()
        tmp.write(content)
        temp_path = tmp.name
    
    try:
        # Process transcript
        result = await orchestrator.process_query(
            query="Please analyze my transcript and provide insights about my academic progress",
            session_id=session_id,
            transcript_path=temp_path
        )
        
        # Get session to extract parsed data
        session = await orchestrator._get_or_create_session(session_id)
        
        # Extract analysis
        analysis = session.student_profile.get("analysis", {})
        
        # Generate recommendations
        recommendations = []
        if analysis.get("remaining_core"):
            for course in analysis["remaining_core"]:
                recommendations.append({
                    "action": f"Complete {course} (core requirement)",
                    "priority": "high",
                    "deadline": "Next available semester"
                })
        
        return TranscriptUploadResponse(
            success=True,
            message="Transcript processed successfully",
            analysis=analysis,
            recommendations=recommendations
        )
        
    finally:
        # Clean up temp file
        if os.path.exists(temp_path):
            os.remove(temp_path)

@app.get("/transcript/status/{session_id}")
async def transcript_status(session_id: str):
    """
    Check if session has transcript data
    """
    
    session = await orchestrator._get_or_create_session(session_id)
    
    has_transcript = bool(session.student_profile.get("transcript_parsed"))
    
    return {
        "has_transcript": has_transcript,
        "completed_courses": len(session.student_profile.get("completed_courses", [])),
        "gpa": session.student_profile.get("student_info", {}).get("gpa"),
        "track": session.student_profile.get("track", "undecided")
    }

# ============================================================================
# SESSION ENDPOINTS
# ============================================================================

@app.get("/session/{session_id}/context", response_model=SessionContextResponse)
async def get_session_context(session_id: str):
    """
    Get current session context and student profile
    """
    
    session = await orchestrator._get_or_create_session(session_id)
    
    completed_courses = [
        c.get("code", "") 
        for c in session.student_profile.get("completed_courses", [])
    ]
    
    return SessionContextResponse(
        student_profile=session.student_profile,
        conversation_length=len(session.conversation_history),
        last_active=session.last_active.isoformat(),
        track=session.student_profile.get("track"),
        completed_courses=completed_courses,
        gpa=session.student_profile.get("student_info", {}).get("gpa")
    )

@app.get("/session/{session_id}/history")
async def get_conversation_history(session_id: str, limit: int = 10):
    """
    Get conversation history for a session
    """
    
    session = await orchestrator._get_or_create_session(session_id)
    
    history = session.conversation_history[-limit:] if limit > 0 else session.conversation_history
    
    return {
        "session_id": session_id,
        "history": history,
        "total_messages": len(session.conversation_history)
    }

@app.delete("/session/{session_id}")
async def clear_session(session_id: str):
    """
    Clear session data
    """
    
    # Remove from orchestrator cache
    if session_id in orchestrator.sessions:
        del orchestrator.sessions[session_id]
    
    # Remove from Redis if available
    if redis_client:
        redis_client.delete(f"session:{session_id}")
    
    return {"message": "Session cleared successfully"}

# ============================================================================
# FEEDBACK ENDPOINTS
# ============================================================================

@app.post("/feedback")
async def submit_feedback(request: FeedbackRequest):
    """
    Collect user feedback for continuous improvement
    """
    
    feedback_data = {
        "session_id": request.session_id,
        "message_id": request.message_id,
        "helpful": request.helpful,
        "feedback": request.feedback,
        "timestamp": datetime.now().isoformat()
    }
    
    # Store in Redis if available
    if redis_client:
        feedback_key = f"feedback:{datetime.now().strftime('%Y%m%d')}:{request.session_id}"
        redis_client.rpush(feedback_key, json.dumps(feedback_data))
        redis_client.expire(feedback_key, 30 * 24 * 3600)  # Keep for 30 days
    
    logger.info(f"Feedback received: {feedback_data}")
    
    return {"message": "Thank you for your feedback!"}

# ============================================================================
# COMPATIBILITY ENDPOINTS (for existing frontend)
# ============================================================================

@app.post("/api/advisor/chat")
async def advisor_chat_compat(request: Request):
    """
    Compatibility endpoint for existing frontend
    """
    
    try:
        body = await request.json()
        message = body.get("message", "")
        
        # Extract headers
        provider = request.headers.get("X-LLM-Provider", "gemini")
        api_key = request.headers.get("X-LLM-Api-Key")
        
        # Create chat request
        chat_request = ChatRequest(
            message=message,
            session_id=body.get("session_id", f"compat_{datetime.now().timestamp()}"),
            provider=provider,
            api_key=api_key
        )
        
        # Process
        response = await chat(chat_request)
        
        # Format for compatibility
        return {
            "success": True,
            "data": {
                "content": response.answer,
                "advisorNote": "",
                "advisor": {
                    "name": "BoilerAI",
                    "title": "CS Academic Advisor"
                },
                "followUpQuestions": response.follow_up_questions,
                "actionItems": response.action_items
            }
        }
        
    except Exception as e:
        logger.error(f"Compatibility endpoint error: {e}")
        return JSONResponse(
            status_code=500,
            content={"success": False, "error": str(e)}
        )

@app.get("/api/transcript-context/status")
async def transcript_status_compat():
    """
    Compatibility endpoint for transcript status
    """
    return {
        "data": {
            "hasTranscript": False,
            "message": "Use /transcript/upload to add your transcript"
        }
    }

# ============================================================================
# UTILITY ENDPOINTS
# ============================================================================

@app.get("/health")
async def health_check():
    """
    Health check endpoint
    """
    
    health_status = {
        "status": "healthy",
        "service": "BoilerAI Intelligent Advisor",
        "version": "2.0.0",
        "timestamp": datetime.now().isoformat(),
        "components": {
            "orchestrator": orchestrator is not None,
            "redis": redis_client is not None and redis_client.ping()
        }
    }
    
    return health_status

@app.get("/")
async def root():
    """
    Root endpoint with API information
    """
    return {
        "service": "BoilerAI Intelligent Academic Advisor",
        "version": "2.0.0",
        "description": "LLM-powered CS academic advising with personalization",
        "endpoints": {
            "chat": "/chat",
            "stream": "/chat/stream",
            "transcript": "/transcript/upload",
            "session": "/session/{session_id}/context",
            "health": "/health",
            "docs": "/docs"
        }
    }

# ============================================================================
# MAIN
# ============================================================================

if __name__ == "__main__":
    # Run with uvicorn
    uvicorn.run(
        "llm_advisor_api:app",
        host="0.0.0.0",
        port=8000,
        reload=True,  # For development
        log_level="info"
    )