"""
Pure RAG Service - Context-only retrieval without hardcoded responses
====================================================================

Provides only relevant context for AI generation without any hardcoded 
academic advice or templated responses. The AI generates all content 
dynamically based on retrieved context.
"""

import asyncio
import json
import logging
import os
from typing import Dict, List, Any, Optional, Tuple
from dataclasses import dataclass
from pathlib import Path

from rag.retriever import create_retriever

logger = logging.getLogger(__name__)

@dataclass
class ContextResult:
    """Pure context result without any hardcoded responses"""
    relevant_context: str
    source_documents: List[Dict[str, Any]]
    confidence_score: float
    search_query_used: str
    retrieval_metadata: Dict[str, Any]

class PureRAGService:
    """Pure RAG service that only provides context for AI generation"""
    
    def __init__(self, database_url: str, vector_config: Dict[str, Any]):
        self.database_url = database_url
        self.vector_config = vector_config
        self.retriever = None
        
    async def initialize(self):
        """Initialize the retriever"""
        try:
            self.retriever = create_retriever(
                database_url=self.database_url,
                vector_backend=self.vector_config.get('vector_backend', 'qdrant'),
                qdrant_url=self.vector_config.get('qdrant_url', 'http://localhost:6333')
            )
            logger.info("Pure RAG service initialized successfully")
        except Exception as e:
            logger.error(f"Failed to initialize Pure RAG service: {e}")
            raise
    
    async def get_context_only(self, query: str, top_k: int = 5, filters: Optional[Dict[str, Any]] = None) -> ContextResult:
        """
        Retrieve relevant context without any hardcoded responses.
        Returns only raw context for AI to generate responses from.
        """
        try:
            if not self.retriever:
                await self.initialize()
            
            # Retrieve relevant documents
            retrieval_result = await self.retriever.retrieve(
                query=query,
                top_k=top_k,
                filters=filters
            )
            
            # Combine retrieved text into pure context (no interpretation)
            context_chunks = []
            source_docs = []
            
            for chunk in retrieval_result.chunks:
                context_chunks.append(chunk.text)
                source_docs.append({
                    'id': chunk.id,
                    'doc_id': chunk.doc_id,
                    'score': chunk.score,
                    'metadata': chunk.metadata,
                    'retrieval_method': chunk.retrieval_method
                })
            
            # Raw context without any processing or hardcoded additions
            relevant_context = '\n\n'.join(context_chunks)
            
            # Calculate confidence based on retrieval scores
            if retrieval_result.chunks:
                avg_score = sum(chunk.score for chunk in retrieval_result.chunks) / len(retrieval_result.chunks)
                confidence_score = min(avg_score, 1.0)
            else:
                confidence_score = 0.0
            
            return ContextResult(
                relevant_context=relevant_context,
                source_documents=source_docs,
                confidence_score=confidence_score,
                search_query_used=query,
                retrieval_metadata={
                    'chunks_found': len(retrieval_result.chunks),
                    'citations_available': len(retrieval_result.citations),
                    'top_k_requested': top_k,
                    'filters_applied': filters or {}
                }
            )
            
        except Exception as e:
            logger.error(f"Context retrieval failed: {e}")
            # Return empty context rather than hardcoded fallback
            return ContextResult(
                relevant_context="",
                source_documents=[],
                confidence_score=0.0,
                search_query_used=query,
                retrieval_metadata={
                    'error': str(e),
                    'chunks_found': 0,
                    'citations_available': 0
                }
            )
    
    async def get_multi_context(self, queries: List[str], top_k_per_query: int = 3) -> Dict[str, ContextResult]:
        """
        Retrieve context for multiple related queries.
        Useful for complex questions that might need multiple perspectives.
        """
        results = {}
        
        for query in queries:
            results[query] = await self.get_context_only(query, top_k_per_query)
        
        return results
    
    async def get_adaptive_context(self, main_query: str, student_profile: Optional[Dict[str, Any]] = None) -> ContextResult:
        """
        Adaptively retrieve context based on query and student profile.
        No hardcoded logic - lets AI determine relevance.
        """
        # Build search queries dynamically based on the main query
        search_queries = [main_query]
        
        # Add profile-based context queries if profile available
        if student_profile:
            # Extract potential additional search terms from profile
            completed_courses = student_profile.get('completed_courses', [])
            track = student_profile.get('track', '')
            
            if completed_courses:
                # Look for courses that build on completed ones
                search_queries.append(f"courses after {' '.join(completed_courses[:5])}")
            
            if track:
                # Look for track-specific information
                search_queries.append(f"{track} track requirements")
        
        # Retrieve context for all queries
        all_contexts = await self.get_multi_context(search_queries, top_k_per_query=3)
        
        # Combine all context without interpretation
        combined_context_parts = []
        all_source_docs = []
        total_confidence = 0
        
        for query, result in all_contexts.items():
            if result.relevant_context:
                combined_context_parts.append(f"Context for '{query}':\n{result.relevant_context}")
                all_source_docs.extend(result.source_documents)
                total_confidence += result.confidence_score
        
        # Calculate average confidence
        avg_confidence = total_confidence / len(all_contexts) if all_contexts else 0.0
        
        return ContextResult(
            relevant_context='\n\n---\n\n'.join(combined_context_parts),
            source_documents=all_source_docs,
            confidence_score=avg_confidence,
            search_query_used=f"Multi-query: {', '.join(search_queries)}",
            retrieval_metadata={
                'queries_used': search_queries,
                'total_chunks_found': len(all_source_docs),
                'adaptive_retrieval': True
            }
        )
    
    def get_health_status(self) -> Dict[str, Any]:
        """Get health status of the pure RAG service"""
        return {
            'service': 'pure_rag_service',
            'retriever_initialized': self.retriever is not None,
            'database_url': self.database_url.split('@')[-1] if '@' in self.database_url else 'configured',
            'vector_backend': self.vector_config.get('vector_backend', 'unknown'),
            'pure_context_only': True,
            'no_hardcoded_responses': True
        }

# Factory function for easy integration
def create_pure_rag_service(database_url: str, vector_config: Dict[str, Any]) -> PureRAGService:
    """Create and return a pure RAG service instance"""
    return PureRAGService(database_url, vector_config)

# Async context manager for automatic cleanup
class PureRAGServiceManager:
    """Context manager for Pure RAG service"""
    
    def __init__(self, database_url: str, vector_config: Dict[str, Any]):
        self.service = PureRAGService(database_url, vector_config)
    
    async def __aenter__(self):
        await self.service.initialize()
        return self.service
    
    async def __aexit__(self, exc_type, exc_val, exc_tb):
        # Cleanup if needed
        pass