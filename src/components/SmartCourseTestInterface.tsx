import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Loader2 } from 'lucide-react';

interface SmartCourseMetrics {
  planScore: number;
  personalScore: number;
  lift: number;
  recall: number;
  contextMode: string;
  recommendationCount: number;
  outstandingRequirements: number;
  lowGradeCourses: number;
}

interface SmartCourseResponse {
  content: string;
  type: string;
  contextMode: string;
  metrics: SmartCourseMetrics;
  advisorNote: string;
}

const SmartCourseTestInterface: React.FC = () => {
  const [question, setQuestion] = useState('What elective courses should I choose next semester to strengthen my AI foundation?');
  const [contextMode, setContextMode] = useState('full_context');
  const [response, setResponse] = useState<SmartCourseResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sample student data for testing
  const sampleTranscript = {
    courses: [
      { course_id: 'CS18000', title: 'Problem Solving And Object-Oriented Programming', grade: 'A', credits: 4 },
      { course_id: 'CS18200', title: 'Foundations of Computer Science', grade: 'B+', credits: 3 },
      { course_id: 'CS24000', title: 'Programming in C', grade: 'A-', credits: 3 },
      { course_id: 'CS25000', title: 'Computer Architecture', grade: 'B-', credits: 4 }, // Low grade for retake suggestions
      { course_id: 'CS25100', title: 'Data Structures and Algorithms', grade: 'A', credits: 3 },
      { course_id: 'CS25200', title: 'Systems Programming', grade: 'B+', credits: 4 },
    ]
  };

  const handleSubmit = async () => {
    if (!question.trim()) return;

    setLoading(true);
    setError(null);
    setResponse(null);

    try {
      const requestBody = {
        question: question.trim(),
        userId: 'test-user',
        contextMode: contextMode,
        profile_json: contextMode.includes('transcript') ? sampleTranscript : null
      };

      const res = await fetch('/api/advisor/smartcourse', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-LLM-Provider': 'gemini',
          'X-LLM-Api-Key': 'test_key',
          'X-LLM-Model': 'gemini-2.0-flash-exp'
        },
        body: JSON.stringify(requestBody)
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'SmartCourse request failed');
      }

      if (data.success && data.data) {
        setResponse(data.data);
      } else {
        throw new Error('Invalid response format');
      }

    } catch (err) {
      console.error('SmartCourse test error:', err);
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const getContextModeDescription = (mode: string) => {
    switch (mode) {
      case 'full_context':
        return 'Uses both transcript and degree plan for maximum personalization';
      case 'no_transcript':
        return 'Uses degree plan only - cannot account for completed courses';
      case 'no_plan':
        return 'Uses transcript only - may miss degree requirements';
      case 'question_only':
        return 'Minimal context - generic advice without student-specific data';
      case 'legacy':
        return 'Original Knowledge Base Academic Advisor method';
      default:
        return 'Unknown mode';
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 0.7) return 'text-green-600';
    if (score >= 0.4) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            🧠 SmartCourse Contextual Advising Test Interface
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Question Input */}
          <div>
            <label className="block text-sm font-medium mb-2">Academic Question</label>
            <Textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask about courses, tracks, requirements, etc."
              className="min-h-20"
            />
          </div>

          {/* Context Mode Selection */}
          <div>
            <label className="block text-sm font-medium mb-2">SmartCourse Context Mode</label>
            <Select value={contextMode} onValueChange={setContextMode}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="full_context">Full Context (Transcript + Plan)</SelectItem>
                <SelectItem value="no_transcript">No Transcript (Plan Only)</SelectItem>
                <SelectItem value="no_plan">No Plan (Transcript Only)</SelectItem>
                <SelectItem value="question_only">Question Only (Minimal Context)</SelectItem>
                <SelectItem value="legacy">Legacy Method</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-sm text-gray-600 mt-1">
              {getContextModeDescription(contextMode)}
            </p>
          </div>

          {/* Sample Transcript Info */}
          {contextMode !== 'question_only' && contextMode !== 'no_transcript' && (
            <div className="bg-blue-50 p-3 rounded-lg">
              <h4 className="font-medium text-sm mb-2">Sample Transcript Data:</h4>
              <div className="text-xs space-y-1">
                {sampleTranscript.courses.map((course, index) => (
                  <div key={index} className="flex justify-between">
                    <span>{course.course_id}: {course.title}</span>
                    <Badge variant={course.grade === 'B-' ? 'destructive' : 'secondary'}>
                      {course.grade}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Submit Button */}
          <Button 
            onClick={handleSubmit} 
            disabled={loading || !question.trim()}
            className="w-full"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Processing SmartCourse Request...
              </>
            ) : (
              'Test SmartCourse Advising'
            )}
          </Button>

          {/* Error Display */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <h4 className="font-medium text-red-800">Error</h4>
              <p className="text-red-600 text-sm mt-1">{error}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Response Display */}
      {response && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              SmartCourse Response
              <Badge variant="outline" className="font-normal">
                Mode: {response.contextMode.replace('_', ' ').toUpperCase()}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* SmartCourse Metrics */}
            {response.metrics && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium mb-3">SmartCourse Evaluation Metrics</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <div className="font-medium">PlanScore</div>
                    <div className={`text-lg ${getScoreColor(response.metrics.planScore)}`}>
                      {(response.metrics.planScore * 100).toFixed(0)}%
                    </div>
                    <div className="text-xs text-gray-600">Meet requirements</div>
                  </div>
                  <div>
                    <div className="font-medium">PersonalScore</div>
                    <div className={`text-lg ${getScoreColor(response.metrics.personalScore)}`}>
                      {(response.metrics.personalScore * 100).toFixed(0)}%
                    </div>
                    <div className="text-xs text-gray-600">Personalized relevance</div>
                  </div>
                  <div>
                    <div className="font-medium">Lift</div>
                    <div className={`text-lg ${response.metrics.lift > 0 ? 'text-green-600' : 'text-gray-600'}`}>
                      {response.metrics.lift.toFixed(2)}
                    </div>
                    <div className="text-xs text-gray-600">Personalization gain</div>
                  </div>
                  <div>
                    <div className="font-medium">Recall</div>
                    <div className={`text-lg ${getScoreColor(response.metrics.recall)}`}>
                      {(response.metrics.recall * 100).toFixed(0)}%
                    </div>
                    <div className="text-xs text-gray-600">Coverage</div>
                  </div>
                </div>
                <div className="mt-3 text-sm text-gray-600">
                  {response.metrics.recommendationCount} recommendations • 
                  {response.metrics.outstandingRequirements} outstanding requirements • 
                  {response.metrics.lowGradeCourses} low grade courses
                </div>
              </div>
            )}

            {/* Response Content */}
            <div className="prose max-w-none">
              <div className="whitespace-pre-wrap text-sm">
                {response.content}
              </div>
            </div>

            {/* Advisor Note */}
            {response.advisorNote && (
              <div className="text-sm text-gray-600 italic">
                {response.advisorNote}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default SmartCourseTestInterface;