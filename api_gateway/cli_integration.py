#!/usr/bin/env python3
"""
CLI Integration Module for BoilerAI
Integrates with external CLI from clitest1-main folder
Handles all AI processing through CLI - server acts as simple bridge
"""

import sys
import os
import logging
import json
from typing import Dict, Any, Optional

logger = logging.getLogger(__name__)

class CLIIntegration:
    """Integration with external CLI AI assistant - handles all AI processing"""
    
    def __init__(self):
        self.cli_path = r"C:\Users\raoro\OneDrive\Desktop\clitest1-main\my_cli_bot"
        self.cli_agent = None
        self._setup_cli_path()
    
    def _setup_cli_path(self):
        """Add CLI path to Python path"""
        if self.cli_path not in sys.path:
            sys.path.insert(0, self.cli_path)
            logger.info(f"Added CLI path: {self.cli_path}")
    
    def _get_cli_agent(self):
        """Get or create CLI agent instance"""
        if self.cli_agent is None:
            try:
                from simple_boiler_ai import SimpleBoilerAI
                self.cli_agent = SimpleBoilerAI()
                logger.info("Successfully imported SimpleBoilerAI")
            except ImportError as e:
                logger.error(f"Failed to import SimpleBoilerAI: {e}")
                # Try alternative CLI agents
                try:
                    from intelligent_academic_advisor import IntelligentAcademicAdvisor
                    self.cli_agent = IntelligentAcademicAdvisor()
                    logger.info("Successfully imported IntelligentAcademicAdvisor")
                except ImportError as e2:
                    logger.error(f"Failed to import IntelligentAcademicAdvisor: {e2}")
                    raise ImportError(f"Could not import any CLI agent: {e}, {e2}")
        return self.cli_agent
    
    def process_query(self, query: str, user_id: str = "anonymous") -> Dict[str, Any]:
        """Process query using external CLI - handles all AI processing"""
        try:
            logger.info(f"Processing query through CLI: {query[:100]}...")
            cli_agent = self._get_cli_agent()
            
            # Process query through CLI
            result = cli_agent.process_query(query)
            
            # Ensure result is a dictionary
            if not isinstance(result, dict):
                result = {"response": str(result)}
            
            # Extract relevant information from CLI response
            response_text = result.get("response", result.get("answer", ""))
            thinking_text = result.get("thinking", result.get("reasoning", ""))
            sources = result.get("sources", result.get("source_documents", []))
            confidence = result.get("confidence", result.get("confidence_score", 0.8))
            
            logger.info(f"CLI processing successful. Response length: {len(response_text)}")
            
            return {
                "success": True,
                "response": response_text,
                "thinking": thinking_text,
                "sources": sources,
                "confidence": confidence,
                "cli_processed": True,
                "mode": "cli_ai_assistant"
            }
            
        except Exception as e:
            logger.error(f"CLI processing failed: {e}")
            return {
                "success": False,
                "error": f"CLI processing failed: {str(e)}",
                "cli_processed": False,
                "response": "I'm having trouble connecting to the AI system. Please try again.",
                "thinking": "CLI connection error",
                "confidence": 0.1
            }
    
    def get_system_status(self) -> Dict[str, Any]:
        """Get CLI system status"""
        try:
            cli_agent = self._get_cli_agent()
            if hasattr(cli_agent, 'get_system_health_status'):
                status = cli_agent.get_system_health_status()
                return {"status": "healthy", "details": status}
            else:
                return {"status": "healthy", "details": "CLI agent loaded successfully"}
        except Exception as e:
            return {"status": "error", "details": str(e)}

# Global instance
cli_integration = CLIIntegration()
