import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Code2, Terminal, Users, Award, ShieldAlert, Sparkles, ArrowRight } from 'lucide-react';
import { useAuth } from '../store/authStore';

const Landing: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [joinCode, setJoinCode] = useState('');
  const [error, setError] = useState('');

  const handleJoinSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) {
      setError('Please enter a valid session code.');
      return;
    }
    
    // Check if logged in. If not, save join code in session storage and go to login/register.
    if (!user) {
      sessionStorage.setItem('pendingJoinCode', joinCode.trim());
      navigate('/login?redirect=join');
    } else {
      if (user.role === 'student') {
        navigate(`/student/dashboard?code=${joinCode.trim()}`);
      } else {
        setError('Only students can join coding sessions.');
      }
    }
  };

  return (
    <div className="min-h-screen bg-background text-slate-100 flex flex-col font-sans relative overflow-hidden">
      {/* Background Gradients */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-500/10 blur-[150px] -z-10" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] rounded-full bg-indigo-600/10 blur-[150px] -z-10" />

      {/* Header */}
      <header className="max-w-7xl mx-auto w-full px-6 py-6 flex items-center justify-between z-10">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-lg bg-indigo-600 flex items-center justify-center font-bold text-white shadow-[0_0_15px_rgba(99,102,241,0.6)]">
            C
          </div>
          <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-white via-indigo-200 to-indigo-400 bg-clip-text text-transparent">
            CRT Code
          </span>
        </div>
        <div className="flex items-center gap-4">
          {user ? (
            <Link 
              to="/dashboard" 
              className="btn-primary flex items-center gap-1 shadow-lg shadow-indigo-600/20"
            >
              Go to Dashboard <ArrowRight className="w-4 h-4" />
            </Link>
          ) : (
            <>
              <Link to="/login" className="text-slate-300 hover:text-white transition-colors duration-150 font-medium">
                Log In
              </Link>
              <Link to="/register" className="btn-primary shadow-lg shadow-indigo-600/20">
                Register
              </Link>
            </>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col items-center justify-center max-w-7xl mx-auto px-6 py-12 sm:py-20 z-10 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-xs font-semibold text-indigo-400 mb-6 animate-fade-in">
          <Sparkles className="w-3.5 h-3.5" />
          Transforming Campus Recruitment Training
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight mb-6 max-w-4xl leading-tight">
          Master Coding Practice For{' '}
          <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-purple-400 bg-clip-text text-transparent drop-shadow-sm">
            Campus Placements
          </span>
        </h1>

        <p className="text-slate-400 text-lg sm:text-xl max-w-2xl mb-10 leading-relaxed">
          An enterprise-grade practice workspace for colleges and universities to train students, build customized coding sessions, and analyze performance in real-time.
        </p>

        {/* Join Session Box */}
        <div className="w-full max-w-md bg-slate-900/80 backdrop-blur-md border border-border p-6 rounded-2xl shadow-2xl mb-16 animate-pulse-glow">
          <h3 className="text-base font-semibold text-slate-200 mb-2 flex items-center justify-center gap-2">
            <Terminal className="w-4 h-4 text-indigo-400" /> Have a Session Join Code?
          </h3>
          <p className="text-xs text-slate-400 mb-4">Enter the code provided by your instructor to begin practice.</p>
          <form onSubmit={handleJoinSession} className="space-y-3">
            <div className="flex gap-2">
              <input
                type="text"
                value={joinCode}
                onChange={(e) => {
                  setJoinCode(e.target.value);
                  setError('');
                }}
                placeholder="e.g. CRT-2026-X9Y"
                className="input-field uppercase tracking-wider text-center font-mono font-semibold"
              />
              <button type="submit" className="btn-primary whitespace-nowrap">
                Join
              </button>
            </div>
            {error && (
              <p className="text-xs text-rose-400 flex items-center gap-1 justify-center mt-1">
                <ShieldAlert className="w-3.5 h-3.5" /> {error}
              </p>
            )}
          </form>
        </div>

        {/* Features Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 w-full">
          <div className="bg-slate-900/50 border border-border/60 hover:border-indigo-500/40 p-6 rounded-2xl text-left transition-all duration-300 group">
            <div className="w-12 h-12 bg-indigo-500/10 rounded-xl flex items-center justify-center mb-4 text-indigo-400 group-hover:bg-indigo-600 group-hover:text-white transition-all duration-300">
              <Code2 className="w-6 h-6" />
            </div>
            <h4 className="text-lg font-bold text-slate-200 mb-2">Multi-Language Workspace</h4>
            <p className="text-slate-400 text-sm leading-relaxed">
              Write, compile, and execute code in Python, Java, C, C++, and JavaScript inside a high-speed Monaco environment.
            </p>
          </div>

          <div className="bg-slate-900/50 border border-border/60 hover:border-indigo-500/40 p-6 rounded-2xl text-left transition-all duration-300 group">
            <div className="w-12 h-12 bg-indigo-500/10 rounded-xl flex items-center justify-center mb-4 text-indigo-400 group-hover:bg-indigo-600 group-hover:text-white transition-all duration-300">
              <Users className="w-6 h-6" />
            </div>
            <h4 className="text-lg font-bold text-slate-200 mb-2">Live Coding Sessions</h4>
            <p className="text-slate-400 text-sm leading-relaxed">
              Join custom training tracks organized by college staff. Review progress rankings and build competition streaks.
            </p>
          </div>

          <div className="bg-slate-900/50 border border-border/60 hover:border-indigo-500/40 p-6 rounded-2xl text-left transition-all duration-300 group">
            <div className="w-12 h-12 bg-indigo-500/10 rounded-xl flex items-center justify-center mb-4 text-indigo-400 group-hover:bg-indigo-600 group-hover:text-white transition-all duration-300">
              <Award className="w-6 h-6" />
            </div>
            <h4 className="text-lg font-bold text-slate-200 mb-2">Analytics & Leaderboards</h4>
            <p className="text-slate-400 text-sm leading-relaxed">
              Get detailed performance analytics, track points, accuracy metrics, and benchmark coding skills against peers.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/40 py-8 bg-slate-950 mt-16 z-10 text-center">
        <p className="text-slate-500 text-xs">
          &copy; {new Date().getFullYear()} CRT Coding Practice Platform. All rights reserved.
        </p>
      </footer>
    </div>
  );
};

export default Landing;
