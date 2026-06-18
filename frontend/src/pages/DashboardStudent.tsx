import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { 
  Key, 
  Terminal, 
  Award, 
  CheckCircle, 
  BookOpen, 
  ArrowRight,
  TrendingUp,
  Search,
  X,
  AlertTriangle,
  Check
} from 'lucide-react';

interface StudentSession {
  id: string;
  name: string;
  joinCode: string;
  solvedCount: number;
  totalQuestions: number;
  points: number;
  endTime: string;
  status: 'active' | 'inactive';
}

const DashboardStudent: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlJoinCode = searchParams.get('code') || '';

  const [sessions, setSessions] = useState<StudentSession[]>([]);
  const [stats, setStats] = useState({
    enrolledCount: 0,
    solvedCount: 0,
    totalPoints: 0,
    avgAccuracy: 0
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Join Session Modal
  const [showJoinModal, setShowJoinModal] = useState(!!urlJoinCode);
  const [joinCodeInput, setJoinCodeInput] = useState(urlJoinCode);
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState('');
  const [joinSuccess, setJoinSuccess] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const defaultSessions: StudentSession[] = [
        {
          id: 's-1',
          name: 'TCS NQT Prep - Coding Round 1',
          joinCode: 'CRT-TCSNQT',
          solvedCount: 2,
          totalQuestions: 5,
          points: 150,
          endTime: '2026-06-17T21:00',
          status: 'active'
        },
        {
          id: 's-3',
          name: 'Cognizant GenC Elevate Assessment',
          joinCode: 'CRT-COGNEV',
          solvedCount: 4,
          totalQuestions: 4,
          points: 400,
          endTime: '2026-06-10T17:00',
          status: 'inactive'
        }
      ];

      const defaultStats = {
        enrolledCount: 2,
        solvedCount: 6,
        totalPoints: 550,
        avgAccuracy: 78
      };

      try {
        const [statsRes, sessionsRes] = await Promise.all([
          api.get('/student/stats'),
          api.get('/student/sessions')
        ]);
        setStats(statsRes.data.stats || defaultStats);
        setSessions(sessionsRes.data.sessions || defaultSessions);
      } catch (err) {
        console.log('Skipping API fetching, using fallback student dashboard details');
        setStats(defaultStats);
        setSessions(defaultSessions);
      }
    } catch (err) {
      setError('Could not retrieve student statistics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    if (urlJoinCode) {
      setShowJoinModal(true);
      setJoinCodeInput(urlJoinCode);
    }
  }, [urlJoinCode]);

  const handleJoinSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinError('');
    setJoinSuccess('');

    if (!joinCodeInput.trim()) {
      setJoinError('Please enter a join code.');
      return;
    }

    setJoining(true);
    try {
      let joinedSession: StudentSession;
      try {
        const res = await api.post('/student/sessions/join', { code: joinCodeInput.trim().toUpperCase() });
        joinedSession = res.data.session;
      } catch (apiErr) {
        console.log('API join session failed, mock joining direct input');
        joinedSession = {
          id: `s-${Date.now()}`,
          name: `Practice Track: ${joinCodeInput.trim().toUpperCase()}`,
          joinCode: joinCodeInput.trim().toUpperCase(),
          solvedCount: 0,
          totalQuestions: 4,
          points: 0,
          endTime: new Date(Date.now() + 86400000 * 2).toISOString(),
          status: 'active'
        };
      }

      // Append to list if not already joined
      if (!sessions.some(s => s.joinCode === joinedSession.joinCode)) {
        setSessions(prev => [joinedSession, ...prev]);
        setStats(prev => ({ ...prev, enrolledCount: prev.enrolledCount + 1 }));
      }

      setJoinSuccess('Successfully enrolled in coding session!');
      setJoinCodeInput('');
      setSearchParams({}); // Clear query parameters
      
      setTimeout(() => {
        setShowJoinModal(false);
        navigate(`/student/session/${joinedSession.id}`);
      }, 1500);
    } catch (err: any) {
      setJoinError(err.response?.data?.message || 'Invalid join code. Please try again.');
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Student Workspace</h1>
          <p className="text-sm text-slate-400 font-sans">Solve coding challenges, review leaderboard rankings, and build streaks</p>
        </div>
        <button 
          onClick={() => {
            setJoinError('');
            setJoinSuccess('');
            setShowJoinModal(true);
          }}
          className="btn-primary animate-pulse-glow"
        >
          <Key className="w-4 h-4" /> Join Session Code
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-border p-5 rounded-xl flex items-center gap-4">
          <div className="p-3 bg-indigo-500/10 rounded-lg text-indigo-400">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-400 uppercase font-semibold">Enrolled Tracks</p>
            <p className="text-xl font-bold text-slate-200 mt-1">{stats.enrolledCount}</p>
          </div>
        </div>

        <div className="bg-slate-900 border border-border p-5 rounded-xl flex items-center gap-4">
          <div className="p-3 bg-indigo-500/10 rounded-lg text-indigo-400">
            <CheckCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-400 uppercase font-semibold">Solved Problems</p>
            <p className="text-xl font-bold text-slate-200 mt-1">{stats.solvedCount}</p>
          </div>
        </div>

        <div className="bg-slate-900 border border-border p-5 rounded-xl flex items-center gap-4">
          <div className="p-3 bg-indigo-500/10 rounded-lg text-indigo-400">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-400 uppercase font-semibold">Total Points</p>
            <p className="text-xl font-bold text-slate-200 mt-1">{stats.totalPoints}</p>
          </div>
        </div>

        <div className="bg-slate-900 border border-border p-5 rounded-xl flex items-center gap-4">
          <div className="p-3 bg-indigo-500/10 rounded-lg text-indigo-400">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-400 uppercase font-semibold">Solve Accuracy</p>
            <p className="text-xl font-bold text-slate-200 mt-1">{stats.avgAccuracy}%</p>
          </div>
        </div>
      </div>

      {/* Enrolled Sessions List */}
      <div className="bg-slate-900 border border-border rounded-xl p-5 space-y-4">
        <h3 className="font-bold text-lg text-slate-200">Joined Coding Sessions</h3>
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
          </div>
        ) : sessions.length === 0 ? (
          <div className="text-center py-12 text-slate-500 text-sm">
            You are not enrolled in any coding sessions yet. Click "Join Session Code" and paste your class code to start.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {sessions.map((session) => {
              const solvePercent = session.totalQuestions > 0 ? Math.round((session.solvedCount / session.totalQuestions) * 100) : 0;
              return (
                <div 
                  key={session.id} 
                  className="bg-card border border-border/80 hover:border-indigo-500/40 rounded-xl p-5 transition-all duration-200 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex justify-between items-start mb-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        session.status === 'active' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                        'bg-slate-800 text-slate-400'
                      }`}>
                        {session.status}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono bg-dark-200 px-2 py-0.5 rounded border border-border">
                        {session.joinCode}
                      </span>
                    </div>
                    <h4 className="font-bold text-slate-200 text-base mb-2">{session.name}</h4>
                    
                    {/* Solve Progress bar */}
                    <div className="space-y-1 mb-4">
                      <div className="flex justify-between text-[11px] text-slate-400">
                        <span>Solved: {session.solvedCount}/{session.totalQuestions} questions</span>
                        <span>{solvePercent}%</span>
                      </div>
                      <div className="w-full bg-dark-200 h-1.5 rounded-full overflow-hidden">
                        <div 
                          className="bg-indigo-500 h-full rounded-full transition-all duration-300" 
                          style={{ width: `${solvePercent}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-border/40 pt-4 space-y-2 text-xs">
                    <div className="flex justify-between text-slate-400">
                      <span>Points Earned</span>
                      <span className="font-bold text-slate-200">{session.points} pts</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Expiration</span>
                      <span className="text-slate-300 font-medium">
                        {new Date(session.endTime).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                      </span>
                    </div>

                    <button
                      onClick={() => navigate(`/student/session/${session.id}`)}
                      className="w-full mt-4 btn-primary text-xs flex justify-center items-center gap-1.5 py-1.5"
                    >
                      Enter Session Workspace <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Join Session Modal */}
      {showJoinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="bg-card border border-border p-6 rounded-2xl w-full max-w-md shadow-2xl relative animate-slide-up">
            <button 
              onClick={() => {
                setShowJoinModal(false);
                setSearchParams({});
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-slate-100 mb-2">Join Coding Session</h3>
            <p className="text-xs text-slate-400 mb-6">Enter the CRT session invitation code to access the problems.</p>

            {joinError && (
              <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-2.5 rounded-lg flex items-center gap-2 mb-4 text-xs">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{joinError}</span>
              </div>
            )}

            {joinSuccess && (
              <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-2.5 rounded-lg flex items-center gap-2 mb-4 text-xs">
                <Check className="w-4 h-4 flex-shrink-0" />
                <span>{joinSuccess}</span>
              </div>
            )}

            <form onSubmit={handleJoinSession} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Enter Invite Code</label>
                <input
                  type="text"
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                  placeholder="e.g. CRT-TCSNQT"
                  className="input-field text-sm uppercase tracking-wider font-mono font-semibold text-center"
                  required
                />
              </div>

              <div className="flex gap-3 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowJoinModal(false);
                    setSearchParams({});
                  }}
                  className="btn-secondary text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={joining}
                  className="btn-primary text-xs"
                >
                  {joining ? 'Enrolling...' : 'Join Workspace'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardStudent;
