import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import { 
  Play, 
  Send, 
  ChevronLeft, 
  Terminal, 
  CheckCircle, 
  XCircle, 
  MessageSquare, 
  BookOpen, 
  Lightbulb, 
  Loader2, 
  ChevronRight,
  Pin,
  ThumbsUp,
  CornerDownRight
} from 'lucide-react';
import { api } from '../lib/api';
import toast from 'react-hot-toast';

// Language configuration details
const LANGUAGES = [
  { id: 'python', name: 'Python (3.8.1)', value: 'python', judgeId: 71, template: `def solve():\n    # Write your code here\n    pass\n\nif __name__ == '__main__':\n    solve()` },
  { id: 'javascript', name: 'JavaScript (Node.js)', value: 'javascript', judgeId: 63, template: `function solve() {\n    // Write your code here\n}\n\nsolve();` },
  { id: 'cpp', name: 'C++ (GCC 9.2.0)', value: 'cpp', judgeId: 54, template: `#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your code here\n    return 0;\n}` },
  { id: 'c', name: 'C (GCC 9.2.0)', value: 'c', judgeId: 50, template: `#include <stdio.h>\n\nint main() {\n    // Write your code here\n    return 0;\n}` },
  { id: 'java', name: 'Java (OpenJDK 13.0.1)', value: 'java', judgeId: 62, template: `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        // Write your code here\n    }\n}` }
];

interface TestCase {
  id: string;
  input: string;
  expected_output: string;
  explanation?: string;
}

interface Question {
  id: string;
  title: string;
  description: string;
  constraints: string;
  input_format: string;
  output_format: string;
  difficulty: 'easy' | 'medium' | 'hard' | 'very_hard';
  time_limit_ms: number;
  memory_limit_mb: number;
  visible_test_cases: TestCase[];
}

interface Thread {
  id: string;
  title: string;
  body: string;
  user_id: string;
  full_name: string;
  role: string;
  is_pinned: boolean;
  upvotes: number;
  created_at: string;
  replies?: Reply[];
}

interface Reply {
  id: string;
  thread_id: string;
  body: string;
  user_id: string;
  full_name: string;
  role: string;
  is_correct_answer: boolean;
  upvotes: number;
  created_at: string;
}

export default function CodeEditor() {
  const { sessionId, questionId } = useParams<{ sessionId: string; questionId: string }>();
  const navigate = useNavigate();
  
  const [activeTab, setActiveTab] = useState<'description' | 'discussion' | 'solution'>('description');
  const [question, setQuestion] = useState<Question | null>(null);
  const [selectedLang, setSelectedLang] = useState(LANGUAGES[0]);
  const [code, setCode] = useState(LANGUAGES[0].template);
  const [loading, setLoading] = useState(true);
  
  // Execution states
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [consoleOutput, setConsoleOutput] = useState<any[] | null>(null);
  const [consoleOpen, setConsoleOpen] = useState(true);
  const [submissionResult, setSubmissionResult] = useState<any | null>(null);

  // Discussion forum states
  const [threads, setThreads] = useState<Thread[]>([]);
  const [threadTitle, setThreadTitle] = useState('');
  const [threadBody, setThreadBody] = useState('');
  const [replyBody, setReplyBody] = useState<{ [threadId: string]: string }>({});
  const [loadingDiscussions, setLoadingDiscussions] = useState(false);

  // Solutions state
  const [solution, setSolution] = useState<any | null>(null);
  const [loadingSolution, setLoadingSolution] = useState(false);

  useEffect(() => {
    fetchQuestion();
  }, [questionId]);

  useEffect(() => {
    if (activeTab === 'discussion') {
      fetchDiscussions();
    } else if (activeTab === 'solution') {
      fetchSolution();
    }
  }, [activeTab, questionId]);

  const fetchQuestion = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/sessions/${sessionId}/questions/${questionId}`);
      if (res.data.success) {
        setQuestion(res.data.data);
      }
    } catch (err: any) {
      toast.error('Failed to load question details');
    } finally {
      setLoading(false);
    }
  };

  const fetchDiscussions = async () => {
    try {
      setLoadingDiscussions(true);
      const res = await api.get(`/questions/${questionId}/discussions?session_id=${sessionId}`);
      if (res.data.success) {
        setThreads(res.data.data);
      }
    } catch (err: any) {
      toast.error('Failed to load discussions');
    } finally {
      setLoadingDiscussions(false);
    }
  };

  const fetchSolution = async () => {
    try {
      setLoadingSolution(true);
      const res = await api.get(`/sessions/${sessionId}/questions/${questionId}/solution`);
      if (res.data.success) {
        setSolution(res.data.data);
      }
    } catch (err: any) {
      // Gracefully handle if no solution is published yet
      setSolution(null);
    } finally {
      setLoadingSolution(false);
    }
  };

  const handleLanguageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const lang = LANGUAGES.find(l => l.value === e.target.value);
    if (lang) {
      setSelectedLang(lang);
      setCode(lang.template);
    }
  };

  const handleRunCode = async () => {
    if (!code.trim()) return;
    setIsRunning(true);
    setConsoleOpen(true);
    setSubmissionResult(null);
    setConsoleOutput([{ status: 'Running tests...' }]);
    
    try {
      const res = await api.post('/execute/run', {
        code,
        language: selectedLang.value,
        questionId,
        sessionId
      });
      
      if (res.data.success) {
        setConsoleOutput(res.data.data.results);
      } else {
        setConsoleOutput([{ status: 'Compilation/Execution Error', error: res.data.error }]);
      }
    } catch (err: any) {
      setConsoleOutput([{ status: 'Execution Failed', error: err.response?.data?.error || 'Server error' }]);
    } finally {
      setIsRunning(false);
    }
  };

  const handleSubmitCode = async () => {
    if (!code.trim()) return;
    setIsSubmitting(true);
    setConsoleOpen(true);
    setConsoleOutput(null);
    setSubmissionResult({ status: 'Submitting to test servers...' });

    try {
      const res = await api.post('/execute/submit', {
        code,
        language: selectedLang.value,
        questionId,
        sessionId
      });

      if (res.data.success) {
        setSubmissionResult(res.data.data);
        if (res.data.data.status === 'accepted') {
          toast.success('Accepted! All test cases passed.');
        } else {
          toast.error(`Wrong Answer or Error: ${res.data.data.status}`);
        }
      } else {
        setSubmissionResult({ status: 'failed', error_message: res.data.error });
      }
    } catch (err: any) {
      setSubmissionResult({ status: 'failed', error_message: err.response?.data?.error || 'Server error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateThread = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!threadTitle.trim() || !threadBody.trim()) return;
    try {
      const res = await api.post(`/questions/${questionId}/discussions`, {
        title: threadTitle,
        body: threadBody,
        sessionId
      });
      if (res.data.success) {
        toast.success('Discussion thread posted');
        setThreadTitle('');
        setThreadBody('');
        fetchDiscussions();
      }
    } catch (err: any) {
      toast.error('Failed to post discussion');
    }
  };

  const handlePostReply = async (threadId: string) => {
    const body = replyBody[threadId];
    if (!body || !body.trim()) return;
    try {
      const res = await api.post(`/discussions/${threadId}/replies`, {
        body
      });
      if (res.data.success) {
        toast.success('Reply posted');
        setReplyBody(prev => ({ ...prev, [threadId]: '' }));
        fetchDiscussions();
      }
    } catch (err: any) {
      toast.error('Failed to reply');
    }
  };

  const handleUpvoteThread = async (threadId: string) => {
    try {
      await api.post(`/discussions/${threadId}/upvote`);
      fetchDiscussions();
    } catch (err) {}
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="animate-spin text-primary h-12 w-12" />
      </div>
    );
  }

  if (!question) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
        <h2 className="text-xl font-bold text-red-400 mb-2">Question Not Found</h2>
        <button onClick={() => navigate(-1)} className="btn-secondary">Go Back</button>
      </div>
    );
  }

  return (
    <div className="h-screen bg-background flex flex-col text-slate-100 overflow-hidden">
      {/* Header bar */}
      <div className="bg-card border-b border-border px-4 py-3 flex items-center justify-between shadow-md z-10">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate(`/student/session/${sessionId}`)} 
            className="p-1.5 bg-dark-300 hover:bg-dark-400 rounded-lg border border-border transition"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="font-bold text-lg leading-tight">{question.title}</h1>
            <p className="text-xs text-slate-400">CRT Session Portal</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <select 
            value={selectedLang.value}
            onChange={handleLanguageChange}
            className="bg-dark-200 border border-border rounded-lg px-3 py-1.5 text-sm text-slate-100 focus:outline-none focus:border-primary"
          >
            {LANGUAGES.map(l => (
              <option key={l.value} value={l.value}>{l.name}</option>
            ))}
          </select>
          <div className="flex items-center gap-2">
            <button 
              disabled={isRunning || isSubmitting}
              onClick={handleRunCode}
              className="btn-secondary text-sm px-3.5 py-2"
            >
              {isRunning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4 fill-current" />}
              Run Code
            </button>
            <button 
              disabled={isRunning || isSubmitting}
              onClick={handleSubmitCode}
              className="btn-primary text-sm px-3.5 py-2 shadow-lg shadow-primary/20"
            >
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Submit Code
            </button>
          </div>
        </div>
      </div>

      {/* Editor workspace split */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Panel: Tabs (Description, Discussion, Solutions) */}
        <div className="w-1/2 flex flex-col border-r border-border bg-card/50 overflow-hidden">
          {/* Tabs header */}
          <div className="bg-card border-b border-border flex text-sm">
            <button 
              onClick={() => setActiveTab('description')}
              className={`px-6 py-3 font-semibold border-b-2 transition flex items-center gap-2 ${activeTab === 'description' ? 'border-primary text-primary bg-background/30' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
            >
              <BookOpen className="h-4 w-4" />
              Description
            </button>
            <button 
              onClick={() => setActiveTab('discussion')}
              className={`px-6 py-3 font-semibold border-b-2 transition flex items-center gap-2 ${activeTab === 'discussion' ? 'border-primary text-primary bg-background/30' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
            >
              <MessageSquare className="h-4 w-4" />
              Discussion
            </button>
            <button 
              onClick={() => setActiveTab('solution')}
              className={`px-6 py-3 font-semibold border-b-2 transition flex items-center gap-2 ${activeTab === 'solution' ? 'border-primary text-primary bg-background/30' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
            >
              <Lightbulb className="h-4 w-4" />
              Solutions
            </button>
          </div>

          {/* Scrollable contents */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {activeTab === 'description' && (
              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <span className={`badge-${question.difficulty}`}>
                    {question.difficulty.toUpperCase().replace('_', ' ')}
                  </span>
                  <span className="text-xs text-slate-400">
                    Time Limit: {question.time_limit_ms / 1000}s | Memory Limit: {question.memory_limit_mb}MB
                  </span>
                </div>

                <div className="prose prose-invert max-w-none">
                  <h3 className="text-md font-bold text-slate-200 border-b border-border pb-1">Problem Description</h3>
                  <div className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">{question.description}</div>
                </div>

                <div className="space-y-4">
                  <div>
                    <h4 className="text-sm font-bold text-slate-200">Input Format</h4>
                    <p className="text-xs text-slate-400 mt-1 bg-dark-200 p-2.5 rounded-lg whitespace-pre-wrap">{question.input_format}</p>
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-200">Output Format</h4>
                    <p className="text-xs text-slate-400 mt-1 bg-dark-200 p-2.5 rounded-lg whitespace-pre-wrap">{question.output_format}</p>
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-200">Constraints</h4>
                    <p className="text-xs text-slate-400 mt-1 bg-dark-200 p-2.5 rounded-lg whitespace-pre-wrap">{question.constraints}</p>
                  </div>
                </div>

                {/* Visible sample test cases */}
                <div className="space-y-4">
                  <h3 className="text-md font-bold text-slate-200 border-b border-border pb-1">Sample Test Cases</h3>
                  {question.visible_test_cases?.slice(0, 3).map((tc, idx) => (
                    <div key={tc.id} className="bg-dark-200 border border-border/60 rounded-xl p-4 space-y-3">
                      <h4 className="text-xs font-extrabold text-indigo-400">Example {idx + 1}</h4>
                      <div className="grid grid-cols-2 gap-4 text-xs font-mono">
                        <div>
                          <p className="text-slate-400 mb-1">Input:</p>
                          <pre className="bg-dark-300 p-2 rounded border border-border/40 overflow-x-auto">{tc.input}</pre>
                        </div>
                        <div>
                          <p className="text-slate-400 mb-1">Output:</p>
                          <pre className="bg-dark-300 p-2 rounded border border-border/40 overflow-x-auto">{tc.expected_output}</pre>
                        </div>
                      </div>
                      {tc.explanation && (
                        <div className="text-xs text-slate-400 italic">
                          <strong className="text-slate-300 not-italic">Explanation: </strong>
                          {tc.explanation}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'discussion' && (
              <div className="space-y-6">
                <h3 className="text-md font-bold text-slate-200 border-b border-border pb-1">Question Discussion</h3>
                
                {/* Ask a question form */}
                <form onSubmit={handleCreateThread} className="bg-dark-200 border border-border p-4 rounded-xl space-y-3">
                  <h4 className="text-xs font-bold text-indigo-400">Ask a Question</h4>
                  <input 
                    type="text" 
                    placeholder="Thread Title"
                    value={threadTitle}
                    onChange={e => setThreadTitle(e.target.value)}
                    className="input-field text-xs bg-dark-300 border-border" 
                  />
                  <textarea 
                    placeholder="Describe your issue or question..."
                    value={threadBody}
                    onChange={e => setThreadBody(e.target.value)}
                    rows={3}
                    className="input-field text-xs bg-dark-300 border-border" 
                  />
                  <button type="submit" className="btn-primary text-xs w-full">Post Thread</button>
                </form>

                {loadingDiscussions ? (
                  <div className="flex justify-center p-6"><Loader2 className="animate-spin text-primary" /></div>
                ) : (
                  <div className="space-y-4">
                    {threads.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-4">No discussions yet. Be the first to start a thread!</p>
                    ) : (
                      threads.map(thread => (
                        <div key={thread.id} className="bg-dark-200 border border-border rounded-xl p-4 space-y-3">
                          <div className="flex items-start justify-between">
                            <div>
                              <h4 className="font-bold text-sm text-slate-200 flex items-center gap-1.5">
                                {thread.is_pinned && <Pin className="h-3.5 w-3.5 text-indigo-400 fill-current" />}
                                {thread.title}
                              </h4>
                              <p className="text-[10px] text-slate-500 mt-0.5">
                                Posted by {thread.full_name} ({thread.role}) · {new Date(thread.created_at).toLocaleDateString()}
                              </p>
                            </div>
                            <button 
                              onClick={() => handleUpvoteThread(thread.id)}
                              className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200 bg-dark-300 px-2 py-1 rounded"
                            >
                              <ThumbsUp className="h-3 w-3" />
                              {thread.upvotes}
                            </button>
                          </div>
                          <p className="text-xs text-slate-300 leading-relaxed">{thread.body}</p>

                          {/* Nested replies list */}
                          <div className="border-t border-border/50 pt-3 space-y-2">
                            {thread.replies?.map(reply => (
                              <div key={reply.id} className="flex gap-2 pl-4 text-xs">
                                <CornerDownRight className="h-4 w-4 text-slate-600 flex-shrink-0 mt-0.5" />
                                <div className="bg-dark-300 border border-border/40 p-2.5 rounded-lg flex-1">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="font-bold text-[10px] text-indigo-400">{reply.full_name} ({reply.role})</span>
                                    <span className="text-[9px] text-slate-500">{new Date(reply.created_at).toLocaleDateString()}</span>
                                  </div>
                                  <p className="text-slate-300 leading-tight">{reply.body}</p>
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* Post reply widget */}
                          <div className="flex gap-2 items-center pl-4 pt-1">
                            <input 
                              type="text" 
                              placeholder="Write a reply..."
                              value={replyBody[thread.id] || ''}
                              onChange={e => setReplyBody(prev => ({ ...prev, [thread.id]: e.target.value }))}
                              className="input-field text-xs bg-dark-300 border-border/60"
                            />
                            <button 
                              onClick={() => handlePostReply(thread.id)}
                              className="btn-primary text-xs py-2 px-3"
                            >
                              Reply
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'solution' && (
              <div className="space-y-6">
                <h3 className="text-md font-bold text-slate-200 border-b border-border pb-1">Official Solution</h3>
                {loadingSolution ? (
                  <div className="flex justify-center p-6"><Loader2 className="animate-spin text-primary" /></div>
                ) : !solution ? (
                  <div className="bg-dark-200 border border-border p-6 rounded-xl text-center">
                    <p className="text-xs text-slate-400">Official solution has not been published yet for this question by the course staff.</p>
                  </div>
                ) : (
                  <div className="space-y-6 text-sm">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-dark-200 p-3 rounded-lg border border-border/60">
                        <span className="text-xs text-slate-500 block">Time Complexity:</span>
                        <strong className="text-indigo-400 font-mono text-xs">{solution.time_complexity || 'O(N)'}</strong>
                      </div>
                      <div className="bg-dark-200 p-3 rounded-lg border border-border/60">
                        <span className="text-xs text-slate-500 block">Space Complexity:</span>
                        <strong className="text-indigo-400 font-mono text-xs">{solution.space_complexity || 'O(1)'}</strong>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="font-bold text-slate-200">Approach</h4>
                      <p className="text-xs text-slate-300 bg-dark-200 p-3 rounded-lg border border-border/40 leading-relaxed whitespace-pre-wrap">{solution.approach}</p>
                    </div>

                    <div className="space-y-2">
                      <h4 className="font-bold text-slate-200">Detailed Explanation</h4>
                      <p className="text-xs text-slate-300 bg-dark-200 p-3 rounded-lg border border-border/40 leading-relaxed whitespace-pre-wrap">{solution.explanation}</p>
                    </div>

                    <div className="space-y-4">
                      <h4 className="font-bold text-slate-200">Reference Codes</h4>
                      {solution.codes?.map((solCode: any) => (
                        <div key={solCode.id} className="bg-dark-200 border border-border rounded-xl overflow-hidden">
                          <div className="bg-dark-300 px-4 py-2 border-b border-border flex items-center justify-between">
                            <span className="text-xs font-bold text-indigo-400 uppercase">{solCode.language}</span>
                          </div>
                          <pre className="p-4 text-xs font-mono text-emerald-400 overflow-x-auto bg-dark-300/30 whitespace-pre">{solCode.code}</pre>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Panel: Editor + Outputs Console */}
        <div className="w-1/2 flex flex-col overflow-hidden bg-[#1e1e1e]">
          {/* Editor Container */}
          <div className="flex-1 overflow-hidden relative">
            <Editor 
              height="100%"
              language={selectedLang.value === 'cpp' || selectedLang.value === 'c' ? 'cpp' : selectedLang.value === 'javascript' ? 'javascript' : selectedLang.value === 'java' ? 'java' : 'python'}
              theme="vs-dark"
              value={code}
              onChange={val => setCode(val || '')}
              options={{
                fontSize: 14,
                minimap: { enabled: false },
                scrollbar: { vertical: 'visible', horizontal: 'visible' },
                automaticLayout: true,
                padding: { top: 12 }
              }}
            />
          </div>

          {/* Console Output Panel */}
          <div className={`border-t border-border flex flex-col transition-all duration-300 ${consoleOpen ? 'h-1/3' : 'h-11'} bg-card overflow-hidden`}>
            {/* Console header */}
            <div 
              onClick={() => setConsoleOpen(!consoleOpen)}
              className="bg-card px-4 py-3 border-b border-border flex items-center justify-between cursor-pointer hover:bg-dark-300 transition"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-indigo-400 uppercase">
                <Terminal className="h-4 w-4" />
                Execution Panel
              </div>
              <ChevronRight className={`h-4 w-4 transform transition-transform duration-200 ${consoleOpen ? 'rotate-90' : 'rotate-0'}`} />
            </div>

            {/* Console body */}
            <div className="flex-1 overflow-y-auto p-4 font-mono text-xs text-slate-300 bg-dark-300/50 space-y-4">
              {/* Submission results */}
              {submissionResult && (
                <div className="bg-dark-200 p-4 border border-border rounded-xl space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-border/50">
                    <span className="font-extrabold text-sm text-slate-200">Submission Result</span>
                    <span className={`px-3 py-1 rounded text-xs font-bold uppercase ${submissionResult.status === 'accepted' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                      {submissionResult.status || 'PROCESSING'}
                    </span>
                  </div>
                  {submissionResult.status === 'accepted' ? (
                    <div className="space-y-1">
                      <p className="text-emerald-400 flex items-center gap-2">
                        <CheckCircle className="h-4 w-4" />
                        Success! All {submissionResult.total || 0} test cases passed.
                      </p>
                      <p className="text-slate-400 text-[10px]">Points Awarded: {submissionResult.score || 0}</p>
                      {submissionResult.executionTime && <p className="text-slate-400 text-[10px]">Avg Execution Time: {submissionResult.executionTime}ms</p>}
                      {submissionResult.memoryUsed && <p className="text-slate-400 text-[10px]">Max Memory: {submissionResult.memoryUsed}KB</p>}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-red-400 flex items-center gap-2">
                        <XCircle className="h-4 w-4" />
                        Status: {submissionResult.status?.replace('_', ' ')}
                      </p>
                      <p className="text-slate-400">Passed: {submissionResult.passed || 0} / {submissionResult.total || 0} test cases.</p>
                      {submissionResult.error_message && (
                        <pre className="bg-dark-300 p-3 border border-red-500/20 rounded text-red-300 overflow-x-auto text-[10px] leading-tight whitespace-pre-wrap">{submissionResult.error_message}</pre>
                      )}
                      {submissionResult.failedTestCase && (
                        <div className="bg-dark-300 p-3 border border-border/40 rounded space-y-1">
                          <p className="text-amber-400 font-bold text-[10px]">First Failed Test Case Details:</p>
                          <p className="text-slate-400 text-[10px]">Test Case Number: {submissionResult.failedTestCase.number}</p>
                          {submissionResult.failedTestCase.isHidden ? (
                            <p className="text-slate-500 italic text-[10px]">This is a hidden testcase. Input/output details are masked.</p>
                          ) : (
                            <div className="grid grid-cols-2 gap-2 text-[10px] mt-1">
                              <div>
                                <span className="text-slate-500 block">Input:</span>
                                <pre className="bg-dark-200 p-1.5 rounded">{submissionResult.failedTestCase.input}</pre>
                              </div>
                              <div>
                                <span className="text-slate-500 block">Expected:</span>
                                <pre className="bg-dark-200 p-1.5 rounded">{submissionResult.failedTestCase.expected}</pre>
                              </div>
                              <div className="col-span-2">
                                <span className="text-slate-500 block">Actual Output:</span>
                                <pre className="bg-dark-200 p-1.5 rounded text-red-300">{submissionResult.failedTestCase.actual}</pre>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* General run execution results */}
              {consoleOutput && !submissionResult && consoleOutput.map((res, index) => (
                <div key={index} className="space-y-3">
                  {res.status === 'Running tests...' || res.status === 'Execution Failed' ? (
                    <p className="text-indigo-400 italic">{res.status}</p>
                  ) : (
                    <div className="bg-dark-200 p-3 rounded-lg border border-border/40 space-y-2">
                      <div className="flex items-center justify-between pb-1 border-b border-border/30">
                        <span className="font-bold text-slate-300">Test Case {index + 1}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${res.status === 'accepted' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-red-500/15 text-red-400'}`}>
                          {res.status.toUpperCase()}
                        </span>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-3 text-[10px]">
                        <div>
                          <span className="text-slate-500">Input:</span>
                          <pre className="bg-dark-300 p-1.5 rounded border border-border/20 overflow-x-auto">{res.input}</pre>
                        </div>
                        <div>
                          <span className="text-slate-500">Expected:</span>
                          <pre className="bg-dark-300 p-1.5 rounded border border-border/20 overflow-x-auto">{res.expected}</pre>
                        </div>
                      </div>

                      {res.status !== 'accepted' && res.actual && (
                        <div className="text-[10px]">
                          <span className="text-slate-500">Your Output:</span>
                          <pre className="bg-dark-300 p-1.5 rounded border border-red-500/25 text-red-300 overflow-x-auto">{res.actual}</pre>
                        </div>
                      )}
                      
                      {res.error_message && (
                        <pre className="bg-dark-300 p-2.5 rounded text-red-300 overflow-x-auto text-[9px] border border-red-500/20 leading-tight">{res.error_message}</pre>
                      )}

                      <div className="flex gap-4 text-[9px] text-slate-500">
                        <span>Time: {res.execution_time_ms || 0}ms</span>
                        <span>Memory: {res.memory_used_kb || 0}KB</span>
                      </div>
                    </div>
                  )}
                  {res.error && (
                    <pre className="bg-dark-200 p-3 border border-red-500/20 text-red-400 rounded text-[10px] leading-tight whitespace-pre-wrap">{res.error}</pre>
                  )}
                </div>
              ))}

              {!consoleOutput && !submissionResult && (
                <p className="text-slate-500 italic text-center py-6">No execution logs. Click "Run Code" or "Submit Code" above to check execution output.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
