import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../lib/api';
import { 
  Calendar, 
  Hash, 
  Users, 
  Check, 
  Clock, 
  ArrowLeft, 
  Search, 
  Filter, 
  BookOpen, 
  Award, 
  Trash2, 
  Play, 
  AlertCircle,
  Plus,
  Trophy,
  PieChart as PieIcon
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  CartesianGrid, 
  XAxis, 
  YAxis, 
  Tooltip, 
  BarChart, 
  Bar, 
  Cell, 
  Legend 
} from 'recharts';

interface Question {
  id: string;
  title: string;
  difficulty: 'easy' | 'medium' | 'hard' | 'very-hard';
  points: number;
  category: string;
  publishedAt?: string;
  scheduledAt?: string;
}

interface StudentProgress {
  id: string;
  username: string;
  email: string;
  solvedCount: number;
  score: number;
  accuracy: number;
  lastActive: string;
}

const SessionDetailsStaff: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [activeTab, setActiveTab] = useState<'published' | 'manage' | 'students' | 'analytics' | 'scheduled'>('published');
  
  const [session, setSession] = useState({
    id: sessionId || '',
    name: 'TCS NQT Prep - Coding Round 1',
    description: 'Practice session on basic sorting, searching, and array operations.',
    joinCode: 'CRT-TCSNQT',
    status: 'active',
    startTime: '2026-06-16T09:00',
    endTime: '2026-06-17T21:00'
  });

  const [publishedQuestions, setPublishedQuestions] = useState<Question[]>([]);
  const [scheduledQuestions, setScheduledQuestions] = useState<Question[]>([]);
  const [questionBank, setQuestionBank] = useState<Question[]>([]);
  const [students, setStudents] = useState<StudentProgress[]>([]);
  const [loading, setLoading] = useState(true);

  // Search/Filters in Manage tab
  const [searchTerm, setSearchTerm] = useState('');
  const [diffFilter, setDiffFilter] = useState('all');

  // Scheduling states
  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(null);
  const [scheduleTime, setScheduleTime] = useState('');
  const [schedulingError, setSchedulingError] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const defaultPublished: Question[] = [
        { id: 'q-1', title: 'Binary Search', difficulty: 'easy', points: 100, category: 'Arrays & Search', publishedAt: '2026-06-16T09:05' },
        { id: 'q-2', title: 'Merge Intervals', difficulty: 'medium', points: 200, category: 'Arrays', publishedAt: '2026-06-16T10:00' }
      ];

      const defaultScheduled: Question[] = [
        { id: 'q-3', title: 'Longest Common Subsequence', difficulty: 'hard', points: 300, category: 'Dynamic Programming', scheduledAt: '2026-06-17T12:00' }
      ];

      const defaultBank: Question[] = [
        { id: 'q-4', title: 'Two Sum', difficulty: 'easy', points: 100, category: 'Arrays' },
        { id: 'q-5', title: 'Valid Parentheses', difficulty: 'easy', points: 100, category: 'Stacks' },
        { id: 'q-6', title: 'Reverse Linked List', difficulty: 'easy', points: 100, category: 'Linked Lists' },
        { id: 'q-7', title: 'Kth Largest Element', difficulty: 'medium', points: 200, category: 'Heaps' },
        { id: 'q-8', title: 'Number of Islands', difficulty: 'hard', points: 300, category: 'Graphs' }
      ];

      const defaultStudents: StudentProgress[] = [
        { id: 's-1', username: 'amit_kumar', email: 'amit.k@student.edu', solvedCount: 2, score: 300, accuracy: 90, lastActive: '2026-06-16T18:30' },
        { id: 's-2', username: 'priya_das', email: 'priya.d@student.edu', solvedCount: 1, score: 100, accuracy: 70, lastActive: '2026-06-16T17:45' },
        { id: 's-3', username: 'rahul_sen', email: 'rahul.s@student.edu', solvedCount: 0, score: 0, accuracy: 0, lastActive: '2026-06-16T09:00' }
      ];

      try {
        const [sessionRes, pubRes, schedRes, bankRes, studRes] = await Promise.all([
          api.get(`/staff/sessions/${sessionId}`),
          api.get(`/staff/sessions/${sessionId}/questions/published`),
          api.get(`/staff/sessions/${sessionId}/questions/scheduled`),
          api.get('/staff/questions'),
          api.get(`/staff/sessions/${sessionId}/students`)
        ]);

        if (sessionRes.data.session) setSession(sessionRes.data.session);
        setPublishedQuestions(pubRes.data.questions || defaultPublished);
        setScheduledQuestions(schedRes.data.questions || defaultScheduled);
        setQuestionBank(bankRes.data.questions || defaultBank);
        setStudents(studRes.data.students || defaultStudents);
      } catch (apiErr) {
        console.log('Skipping API calls, loading mock session workspace datasets');
        setPublishedQuestions(defaultPublished);
        setScheduledQuestions(defaultScheduled);
        setQuestionBank(defaultBank);
        setStudents(defaultStudents);
      }
    } catch (err) {
      console.log('Error loading data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [sessionId]);

  const handlePublishNow = async (questionId: string) => {
    const question = questionBank.find(q => q.id === questionId);
    if (!question) return;

    try {
      await api.post(`/staff/sessions/${sessionId}/questions/publish`, { questionId });
    } catch (err) {
      console.log('API publish code skipped');
    }

    setPublishedQuestions(prev => [{ ...question, publishedAt: new Date().toISOString() }, ...prev]);
    setQuestionBank(prev => prev.filter(q => q.id !== questionId));
  };

  const handleScheduleQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setSchedulingError('');
    if (!selectedQuestionId || !scheduleTime) {
      setSchedulingError('Please select a question and specify publication date/time.');
      return;
    }

    const question = questionBank.find(q => q.id === selectedQuestionId);
    if (!question) return;

    try {
      await api.post(`/staff/sessions/${sessionId}/questions/schedule`, {
        questionId: selectedQuestionId,
        publishTime: scheduleTime
      });
    } catch (err) {
      console.log('API schedule code skipped');
    }

    setScheduledQuestions(prev => [{ ...question, scheduledAt: scheduleTime }, ...prev]);
    setQuestionBank(prev => prev.filter(q => q.id !== selectedQuestionId));
    setSelectedQuestionId(null);
    setScheduleTime('');
  };

  const handleUnpublish = async (questionId: string) => {
    try {
      await api.delete(`/staff/sessions/${sessionId}/questions/${questionId}`);
    } catch (err) {
      console.log('API unpublish code skipped');
    }

    const question = publishedQuestions.find(q => q.id === questionId);
    if (question) {
      const { publishedAt, ...cleanQ } = question;
      setQuestionBank(prev => [cleanQ, ...prev]);
      setPublishedQuestions(prev => prev.filter(q => q.id !== questionId));
    }
  };

  const handleCancelSchedule = async (questionId: string) => {
    try {
      await api.delete(`/staff/sessions/${sessionId}/questions/scheduled/${questionId}`);
    } catch (err) {
      console.log('API cancel schedule code skipped');
    }

    const question = scheduledQuestions.find(q => q.id === questionId);
    if (question) {
      const { scheduledAt, ...cleanQ } = question;
      setQuestionBank(prev => [cleanQ, ...prev]);
      setScheduledQuestions(prev => prev.filter(q => q.id !== questionId));
    }
  };

  // Recharts Analytics mock datasets
  const solveRateData = [
    { name: 'Easy', Solved: 18, Attempted: 24 },
    { name: 'Medium', Solved: 9, Attempted: 15 },
    { name: 'Hard', Solved: 2, Attempted: 8 },
    { name: 'Very Hard', Solved: 0, Attempted: 1 }
  ];

  const activityTimelineData = [
    { time: '09:00', submissions: 12 },
    { time: '11:00', submissions: 35 },
    { time: '13:00', submissions: 19 },
    { time: '15:00', submissions: 42 },
    { time: '17:00', submissions: 68 },
    { time: '19:00', submissions: 22 },
    { time: '21:00', submissions: 15 }
  ];

  const scoreDistributionData = [
    { scoreRange: '0-100', count: 12 },
    { scoreRange: '101-200', count: 22 },
    { scoreRange: '201-300', count: 8 },
    { scoreRange: '301-400', count: 4 },
    { scoreRange: '401-500', count: 2 }
  ];

  // Filters for manage tab
  const filteredBank = questionBank.filter(q => {
    const matchesSearch = q.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          q.category.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDiff = diffFilter === 'all' || q.difficulty === diffFilter;
    return matchesSearch && matchesDiff;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
        <div className="space-y-1">
          <Link to="/staff/dashboard" className="text-xs text-slate-400 hover:text-white flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Dashboard
          </Link>
          <h1 className="text-2xl font-bold text-slate-100 mt-1">{session.name}</h1>
          <p className="text-sm text-slate-400 max-w-xl">{session.description}</p>
        </div>

        <div className="flex flex-col items-end gap-2 text-xs text-slate-400 self-start sm:self-center">
          <span className="font-mono bg-indigo-600/10 text-indigo-400 border border-indigo-500/20 px-2.5 py-1 rounded-full font-bold flex items-center gap-1">
            <Hash className="w-3.5 h-3.5" /> {session.joinCode}
          </span>
          <span className="flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" /> 
            {new Date(session.startTime).toLocaleDateString()} - {new Date(session.endTime).toLocaleDateString()}
          </span>
        </div>
      </div>

      {/* Tabs list */}
      <div className="border-b border-border/80 flex gap-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('published')}
          className={`pb-3 px-4 font-semibold text-sm border-b-2 transition-colors duration-150 whitespace-nowrap ${
            activeTab === 'published' ? 'border-primary text-primary' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Published Questions ({publishedQuestions.length})
        </button>
        <button
          onClick={() => setActiveTab('manage')}
          className={`pb-3 px-4 font-semibold text-sm border-b-2 transition-colors duration-150 whitespace-nowrap ${
            activeTab === 'manage' ? 'border-primary text-primary' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Publish Questions
        </button>
        <button
          onClick={() => setActiveTab('scheduled')}
          className={`pb-3 px-4 font-semibold text-sm border-b-2 transition-colors duration-150 whitespace-nowrap ${
            activeTab === 'scheduled' ? 'border-primary text-primary' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Scheduled ({scheduledQuestions.length})
        </button>
        <button
          onClick={() => setActiveTab('students')}
          className={`pb-3 px-4 font-semibold text-sm border-b-2 transition-colors duration-150 whitespace-nowrap ${
            activeTab === 'students' ? 'border-primary text-primary' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Enrolled Students ({students.length})
        </button>
        <button
          onClick={() => setActiveTab('analytics')}
          className={`pb-3 px-4 font-semibold text-sm border-b-2 transition-colors duration-150 whitespace-nowrap ${
            activeTab === 'analytics' ? 'border-primary text-primary' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Session Analytics
        </button>
      </div>

      {/* Tab Panels */}
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* TAB 1: Published Questions */}
          {activeTab === 'published' && (
            <div className="bg-slate-900 border border-border rounded-xl p-5 space-y-4">
              <h3 className="font-bold text-lg text-slate-200">Active Questions in Session</h3>
              {publishedQuestions.length === 0 ? (
                <div className="text-center py-12 text-slate-500 text-sm">
                  No questions published yet. Go to the "Publish Questions" tab to add some.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-border/80 text-slate-400">
                        <th className="pb-3 font-semibold">Title</th>
                        <th className="pb-3 font-semibold">Category</th>
                        <th className="pb-3 font-semibold">Difficulty</th>
                        <th className="pb-3 font-semibold">Points</th>
                        <th className="pb-3 font-semibold">Published At</th>
                        <th className="pb-3 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/40">
                      {publishedQuestions.map((q) => (
                        <tr key={q.id} className="text-slate-300">
                          <td className="py-3 font-medium text-slate-200">{q.title}</td>
                          <td className="py-3">{q.category}</td>
                          <td className="py-3 capitalize">
                            <span className={
                              q.difficulty === 'easy' ? 'badge-easy' :
                              q.difficulty === 'medium' ? 'badge-medium' :
                              q.difficulty === 'hard' ? 'badge-hard' : 'badge-very-hard'
                            }>
                              {q.difficulty}
                            </span>
                          </td>
                          <td className="py-3 font-bold text-indigo-400">{q.points}</td>
                          <td className="py-3 font-mono text-xs text-slate-500">
                            {q.publishedAt ? new Date(q.publishedAt).toLocaleString([], { hour: '2-digit', minute: '2-digit', dateStyle: 'short' }) : '-'}
                          </td>
                          <td className="py-3 text-right">
                            <button
                              onClick={() => handleUnpublish(q.id)}
                              className="text-xs font-semibold px-3 py-1 text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20 rounded transition-colors duration-150"
                            >
                              Unpublish
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: Manage Questions (Publish from bank) */}
          {activeTab === 'manage' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Question list to publish */}
              <div className="lg:col-span-2 bg-slate-900 border border-border rounded-xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                  <h3 className="font-bold text-lg text-slate-200">Publish from Question Bank</h3>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        placeholder="Search bank..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="input-field pl-9 py-1.5 text-xs w-full sm:w-44"
                      />
                    </div>
                    <select
                      value={diffFilter}
                      onChange={(e) => setDiffFilter(e.target.value)}
                      className="input-field py-1.5 text-xs"
                    >
                      <option value="all">All Difficulties</option>
                      <option value="easy">Easy</option>
                      <option value="medium">Medium</option>
                      <option value="hard">Hard</option>
                      <option value="very-hard">Very Hard</option>
                    </select>
                  </div>
                </div>

                {filteredBank.length === 0 ? (
                  <div className="text-center py-12 text-slate-500 text-sm">
                    No available bank questions found.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm border-collapse">
                      <thead>
                        <tr className="border-b border-border/80 text-slate-400">
                          <th className="pb-3 font-semibold">Title</th>
                          <th className="pb-3 font-semibold">Category</th>
                          <th className="pb-3 font-semibold">Difficulty</th>
                          <th className="pb-3 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/40">
                        {filteredBank.map((q) => (
                          <tr key={q.id} className="text-slate-300">
                            <td className="py-3 font-medium text-slate-200">{q.title}</td>
                            <td className="py-3 text-xs">{q.category}</td>
                            <td className="py-3 capitalize">
                              <span className={
                                q.difficulty === 'easy' ? 'badge-easy' :
                                q.difficulty === 'medium' ? 'badge-medium' :
                                q.difficulty === 'hard' ? 'badge-hard' : 'badge-very-hard'
                              }>
                                {q.difficulty}
                              </span>
                            </td>
                            <td className="py-3 text-right flex items-center justify-end gap-2">
                              <button
                                onClick={() => {
                                  setSelectedQuestionId(q.id);
                                  setSchedulingError('');
                                }}
                                className="text-xs bg-slate-800 text-slate-300 hover:text-white px-2 py-1 rounded transition-colors"
                              >
                                Schedule
                              </button>
                              <button
                                onClick={() => handlePublishNow(q.id)}
                                className="text-xs btn-primary px-2.5 py-1 text-white flex items-center gap-0.5"
                              >
                                <Plus className="w-3.5 h-3.5" /> Publish Now
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Schedule Panel */}
              <div className="bg-slate-900 border border-border rounded-xl p-5 space-y-4 h-fit">
                <h3 className="font-bold text-base text-slate-200">Schedule Question Publication</h3>
                {selectedQuestionId ? (
                  <form onSubmit={handleScheduleQuestion} className="space-y-4">
                    <div className="bg-dark-200 p-3.5 border border-border rounded-lg">
                      <p className="text-xs text-slate-400">Selected Question:</p>
                      <p className="text-sm font-semibold text-slate-200 mt-1">
                        {questionBank.find(q => q.id === selectedQuestionId)?.title}
                      </p>
                    </div>

                    {schedulingError && (
                      <p className="text-xs text-rose-400 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5" /> {schedulingError}
                      </p>
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Publish Date & Time</label>
                      <input
                        type="datetime-local"
                        value={scheduleTime}
                        onChange={(e) => setScheduleTime(e.target.value)}
                        className="input-field text-sm"
                        required
                      />
                    </div>

                    <div className="flex gap-2 justify-end">
                      <button
                        type="button"
                        onClick={() => setSelectedQuestionId(null)}
                        className="btn-secondary text-xs"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="btn-primary text-xs"
                      >
                        Confirm Schedule
                      </button>
                    </div>
                  </form>
                ) : (
                  <p className="text-xs text-slate-500 leading-relaxed py-6 text-center">
                    Select a question from the table's "Schedule" option to plan a future release timing.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: Scheduled Publications */}
          {activeTab === 'scheduled' && (
            <div className="bg-slate-900 border border-border rounded-xl p-5 space-y-4">
              <h3 className="font-bold text-lg text-slate-200">Scheduled Publications</h3>
              {scheduledQuestions.length === 0 ? (
                <div className="text-center py-12 text-slate-500 text-sm">
                  No publications currently scheduled.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-border/80 text-slate-400">
                        <th className="pb-3 font-semibold">Title</th>
                        <th className="pb-3 font-semibold">Difficulty</th>
                        <th className="pb-3 font-semibold">Points</th>
                        <th className="pb-3 font-semibold">Release Timing</th>
                        <th className="pb-3 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/40">
                      {scheduledQuestions.map((q) => (
                        <tr key={q.id} className="text-slate-300">
                          <td className="py-3 font-medium text-slate-200">{q.title}</td>
                          <td className="py-3 capitalize">
                            <span className={
                              q.difficulty === 'easy' ? 'badge-easy' :
                              q.difficulty === 'medium' ? 'badge-medium' :
                              q.difficulty === 'hard' ? 'badge-hard' : 'badge-very-hard'
                            }>
                              {q.difficulty}
                            </span>
                          </td>
                          <td className="py-3 font-bold text-indigo-400">{q.points}</td>
                          <td className="py-3 font-mono text-xs text-slate-500">
                            {q.scheduledAt ? new Date(q.scheduledAt).toLocaleString() : '-'}
                          </td>
                          <td className="py-3 text-right">
                            <button
                              onClick={() => handleCancelSchedule(q.id)}
                              className="text-xs text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20 px-3 py-1 rounded"
                            >
                              Cancel Release
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: Students List */}
          {activeTab === 'students' && (
            <div className="bg-slate-900 border border-border rounded-xl p-5 space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-lg text-slate-200">Enrolled Students Performance</h3>
                <Link
                  to={`/student/leaderboard/${sessionId}`}
                  className="btn-primary text-xs flex items-center gap-1.5"
                >
                  <Trophy className="w-4 h-4" /> View Live Leaderboard
                </Link>
              </div>

              {students.length === 0 ? (
                <div className="text-center py-12 text-slate-500 text-sm">
                  No students have joined this session yet. Provide code <strong>{session.joinCode}</strong> to your classroom.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-border/80 text-slate-400">
                        <th className="pb-3 font-semibold">Student</th>
                        <th className="pb-3 font-semibold">Problems Solved</th>
                        <th className="pb-3 font-semibold">Accuracy</th>
                        <th className="pb-3 font-semibold">Score</th>
                        <th className="pb-3 font-semibold">Last Active</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/40">
                      {students.map((student) => (
                        <tr key={student.id} className="text-slate-300">
                          <td className="py-3">
                            <div className="font-medium text-slate-200">{student.username}</div>
                            <div className="text-xs text-slate-500">{student.email}</div>
                          </td>
                          <td className="py-3 font-semibold text-slate-200">{student.solvedCount} questions</td>
                          <td className="py-3">{student.accuracy}%</td>
                          <td className="py-3 font-bold text-indigo-400">{student.score} pts</td>
                          <td className="py-3 text-xs text-slate-500 font-mono">
                            {new Date(student.lastActive).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: Session Analytics */}
          {activeTab === 'analytics' && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {/* Solve rate */}
              <div className="bg-slate-900 border border-border p-5 rounded-xl space-y-4">
                <h3 className="font-bold text-sm text-slate-200 flex items-center gap-2">
                  <PieIcon className="w-4 h-4 text-indigo-400" /> Solving Performance by Difficulty
                </h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={solveRateData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#2a3550" />
                      <XAxis dataKey="name" stroke="#94a3b8" />
                      <YAxis stroke="#94a3b8" />
                      <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#2a3550', color: '#f8fafc' }} />
                      <Legend />
                      <Bar dataKey="Solved" fill="#6366f1" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Attempted" fill="#1e293b" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Submissions timeline */}
              <div className="bg-slate-900 border border-border p-5 rounded-xl space-y-4">
                <h3 className="font-bold text-sm text-slate-200 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-indigo-400" /> Submissions Activity Timeline
                </h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={activityTimelineData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#2a3550" />
                      <XAxis dataKey="time" stroke="#94a3b8" />
                      <YAxis stroke="#94a3b8" />
                      <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#2a3550', color: '#f8fafc' }} />
                      <Line type="monotone" dataKey="submissions" stroke="#6366f1" strokeWidth={2.5} dot={{ fill: '#6366f1' }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Score distribution */}
              <div className="bg-slate-900 border border-border p-5 rounded-xl space-y-4 xl:col-span-2">
                <h3 className="font-bold text-sm text-slate-200 flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-indigo-400" /> Student Score Distribution
                </h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={scoreDistributionData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#2a3550" />
                      <XAxis dataKey="scoreRange" stroke="#94a3b8" />
                      <YAxis stroke="#94a3b8" />
                      <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#2a3550', color: '#f8fafc' }} />
                      <Bar dataKey="count" fill="#4f46e5" radius={[4, 4, 0, 0]}>
                        {scoreDistributionData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#6366f1' : '#4f46e5'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SessionDetailsStaff;
