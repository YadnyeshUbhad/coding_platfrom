import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { 
  ArrowLeft, 
  Trophy, 
  Clock, 
  CheckCircle, 
  HelpCircle, 
  Play, 
  ChevronRight,
  TrendingUp,
  AlertCircle
} from 'lucide-react';

interface QuestionItem {
  id: string;
  title: string;
  category: string;
  difficulty: 'easy' | 'medium' | 'hard' | 'very-hard';
  points: number;
  status: 'solved' | 'attempted' | 'unsolved';
}

const SessionDetailsStudent: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  
  const [session, setSession] = useState({
    id: sessionId || '',
    name: 'TCS NQT Prep - Coding Round 1',
    description: 'Practice session on basic sorting, searching, and array operations.',
    endTime: '2026-06-17T21:00',
    currentScore: 150,
    solvedCount: 2,
    totalQuestions: 5,
    rank: 4
  });

  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeLeft, setTimeLeft] = useState('');

  const calculateTimeLeft = (endTimeStr: string) => {
    const difference = +new Date(endTimeStr) - +new Date();
    if (difference <= 0) {
      return 'Session Completed';
    }

    const hours = Math.floor((difference / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((difference / 1000 / 60) % 60);
    const seconds = Math.floor((difference / 1000) % 60);
    
    const days = Math.floor(difference / (1000 * 60 * 60 * 24));
    const dayStr = days > 0 ? `${days}d ` : '';

    return `${dayStr}${hours.toString().padStart(2, '0')}h ${minutes.toString().padStart(2, '0')}m ${seconds.toString().padStart(2, '0')}s`;
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const defaultQuestions: QuestionItem[] = [
        { id: 'q-1', title: 'Binary Search', category: 'Arrays & Search', difficulty: 'easy', points: 100, status: 'solved' },
        { id: 'q-2', title: 'Merge Intervals', category: 'Arrays', difficulty: 'medium', points: 200, status: 'attempted' },
        { id: 'q-3', title: 'Longest Common Subsequence', category: 'Dynamic Programming', difficulty: 'hard', points: 300, status: 'unsolved' },
        { id: 'q-4', title: 'Two Sum', category: 'Arrays', difficulty: 'easy', points: 100, status: 'solved' },
        { id: 'q-5', title: 'Number of Islands', category: 'Graphs', difficulty: 'hard', points: 300, status: 'unsolved' }
      ];

      try {
        const [sessionRes, questionsRes] = await Promise.all([
          api.get(`/student/sessions/${sessionId}`),
          api.get(`/student/sessions/${sessionId}/questions`)
        ]);

        if (sessionRes.data.session) setSession(sessionRes.data.session);
        setQuestions(questionsRes.data.questions || defaultQuestions);
      } catch (apiErr) {
        console.log('Skipping API calls, loading mock student session detailed list');
        setQuestions(defaultQuestions);
      }
    } catch (err) {
      console.log('Failed to fetch details', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [sessionId]);

  useEffect(() => {
    if (!session.endTime) return;
    
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft(session.endTime));
    }, 1000);

    return () => clearInterval(timer);
  }, [session.endTime]);

  const solvedPercent = session.totalQuestions > 0 ? Math.round((session.solvedCount / session.totalQuestions) * 100) : 0;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Navigation header */}
      <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
        <div>
          <Link to="/student/dashboard" className="text-xs text-slate-400 hover:text-white flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Dashboard
          </Link>
          <h1 className="text-2xl font-bold text-slate-100 mt-1">{session.name}</h1>
          <p className="text-sm text-slate-400 max-w-xl mt-0.5">{session.description}</p>
        </div>

        <Link
          to={`/student/leaderboard/${sessionId}`}
          className="btn-primary text-xs flex items-center gap-1.5 self-start sm:self-center"
        >
          <Trophy className="w-4 h-4 text-amber-300" /> Session Leaderboard
        </Link>
      </div>

      {/* Overview/Score Metrics banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-slate-900 border border-border p-5 rounded-xl flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs text-slate-400 uppercase font-semibold">Session Score</p>
            <p className="text-2xl font-black text-indigo-400">{session.currentScore} <span className="text-xs font-normal text-slate-400">pts</span></p>
          </div>
          <div className="p-3 bg-indigo-500/10 rounded-lg text-indigo-400">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-slate-900 border border-border p-5 rounded-xl flex items-center justify-between">
          <div className="space-y-1.5 flex-1 mr-4">
            <p className="text-xs text-slate-400 uppercase font-semibold">Completion Status</p>
            <div className="flex justify-between text-xs text-slate-300 font-bold mb-1">
              <span>{session.solvedCount} / {session.totalQuestions} Solved</span>
              <span>{solvedPercent}%</span>
            </div>
            <div className="w-full bg-dark-200 h-1.5 rounded-full overflow-hidden">
              <div 
                className="bg-indigo-500 h-full rounded-full transition-all duration-300" 
                style={{ width: `${solvedPercent}%` }}
              />
            </div>
          </div>
          <div className="p-3 bg-indigo-500/10 rounded-lg text-indigo-400">
            <CheckCircle className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-slate-900 border border-border p-5 rounded-xl flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs text-slate-400 uppercase font-semibold">Time Remaining</p>
            <p className="text-xl font-bold text-slate-200 mt-1 font-mono tracking-tight">{timeLeft || 'Loading...'}</p>
          </div>
          <div className="p-3 bg-indigo-500/10 rounded-lg text-indigo-400">
            <Clock className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Coding Problems list */}
      <div className="bg-slate-900 border border-border rounded-xl p-5 space-y-4">
        <h3 className="font-bold text-lg text-slate-200">Practice Challenges</h3>
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
          </div>
        ) : (
          <div className="space-y-3">
            {questions.map((question) => (
              <div 
                key={question.id}
                className="bg-card border border-border/80 hover:border-indigo-500/30 p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all duration-150"
              >
                <div className="flex items-center gap-3.5">
                  {/* Status icon badge */}
                  <div>
                    {question.status === 'solved' ? (
                      <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400" title="Solved">
                        <CheckCircle className="w-5 h-5" />
                      </div>
                    ) : question.status === 'attempted' ? (
                      <div className="w-8 h-8 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400" title="Attempted">
                        <AlertCircle className="w-5 h-5" />
                      </div>
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-500" title="Not Attempted">
                        <HelpCircle className="w-5 h-5" />
                      </div>
                    )}
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-200 hover:text-primary transition-colors cursor-pointer" onClick={() => navigate(`/student/editor/${sessionId}/${question.id}`)}>
                      {question.title}
                    </h4>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-slate-400">{question.category}</span>
                      <span className="text-slate-600 text-xs">•</span>
                      <span className={
                        question.difficulty === 'easy' ? 'badge-easy' :
                        question.difficulty === 'medium' ? 'badge-medium' :
                        question.difficulty === 'hard' ? 'badge-hard' : 'badge-very-hard'
                      }>
                        {question.difficulty}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-6 border-t sm:border-0 border-border/40 pt-3 sm:pt-0">
                  <div className="text-right">
                    <p className="text-[10px] text-slate-500 uppercase font-semibold">Points Weight</p>
                    <p className="text-sm font-bold text-indigo-400">{question.points} pts</p>
                  </div>

                  <button
                    onClick={() => navigate(`/student/editor/${sessionId}/${question.id}`)}
                    className={`btn-primary px-4 py-1.5 text-xs flex items-center gap-1 ${
                      question.status === 'solved' ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-600/30' : ''
                    }`}
                  >
                    {question.status === 'solved' ? 'Re-attempt' : 'Attempt'} <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}

            {questions.length === 0 && (
              <p className="text-center text-slate-500 py-8 text-sm">No coding tasks available in this session yet.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SessionDetailsStudent;
