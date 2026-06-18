import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { 
  Trophy, 
  Search, 
  Flame, 
  TrendingUp, 
  User as UserIcon, 
  ChevronLeft,
  Loader2,
  Medal
} from 'lucide-react';
import toast from 'react-hot-toast';

interface LeaderboardEntry {
  id: string;
  rank: number;
  user_id: string;
  full_name: string;
  avatar_url: string;
  solved_count: number;
  total_points: number;
  accuracy: number;
  streak: number;
}

export default function Leaderboard() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [sessionTitle, setSessionTitle] = useState('');

  useEffect(() => {
    fetchLeaderboard();
  }, [sessionId]);

  const fetchLeaderboard = async () => {
    try {
      setLoading(true);
      
      // Fetch session info
      const sessionRes = await api.get(`/sessions/${sessionId}`);
      if (sessionRes.data.success) {
        setSessionTitle(sessionRes.data.data.title);
      }

      // Fetch leaderboard entries
      const res = await api.get(`/sessions/${sessionId}/leaderboard`);
      if (res.data.success) {
        setEntries(res.data.data);
      }
    } catch (err: any) {
      toast.error('Failed to load session leaderboard standings');
    } finally {
      setLoading(false);
    }
  };

  const filteredEntries = entries.filter(entry => 
    entry.full_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getRankBadge = (rank: number) => {
    if (rank === 1) return <Trophy className="h-5 w-5 text-yellow-400 fill-current" />;
    if (rank === 2) return <Medal className="h-5 w-5 text-slate-300 fill-current" />;
    if (rank === 3) return <Medal className="h-5 w-5 text-amber-600 fill-current" />;
    return <span className="font-mono text-sm text-slate-500">{rank}</span>;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="animate-spin text-primary h-12 w-12" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto w-full">
      {/* Header with back navigation */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate(-1)} 
            className="p-1.5 bg-dark-300 hover:bg-dark-400 rounded-lg border border-border transition"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div>
            <h2 className="text-xl font-bold text-slate-100">Leaderboard standings</h2>
            <p className="text-xs text-slate-400 mt-0.5">{sessionTitle || 'Session Standings'}</p>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
          <input 
            type="text" 
            placeholder="Search student..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="input-field pl-9 bg-dark-300 border-border"
          />
        </div>
      </div>

      {/* Top 3 podium display */}
      {filteredEntries.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
          {/* First place */}
          {filteredEntries[0] && (
            <div className="glass-card p-6 border-yellow-500/20 bg-gradient-to-br from-yellow-500/5 via-card to-card flex flex-col items-center text-center relative order-1 md:order-2 md:scale-105">
              <div className="absolute top-3 right-3 p-1 bg-yellow-500/15 rounded-full">
                <Trophy className="h-5 w-5 text-yellow-400 fill-current" />
              </div>
              <div className="w-16 h-16 rounded-full bg-yellow-500/10 border border-yellow-500/30 flex items-center justify-center overflow-hidden mb-4">
                {filteredEntries[0].avatar_url ? (
                  <img src={filteredEntries[0].avatar_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <UserIcon className="h-8 w-8 text-yellow-400" />
                )}
              </div>
              <h3 className="font-extrabold text-slate-100">{filteredEntries[0].full_name}</h3>
              <p className="text-xs text-slate-400 font-semibold mt-0.5">Rank 1</p>
              <div className="flex gap-4 mt-4 text-xs font-mono">
                <div>
                  <span className="text-[10px] text-slate-500 block uppercase">Points</span>
                  <strong className="text-yellow-400 font-bold text-sm">{filteredEntries[0].total_points}</strong>
                </div>
                <div className="border-r border-border" />
                <div>
                  <span className="text-[10px] text-slate-500 block uppercase">Solved</span>
                  <strong className="text-slate-200 font-bold text-sm">{filteredEntries[0].solved_count}</strong>
                </div>
              </div>
            </div>
          )}

          {/* Second place */}
          {filteredEntries[1] && (
            <div className="glass-card p-6 border-slate-300/10 bg-gradient-to-br from-slate-300/5 via-card to-card flex flex-col items-center text-center relative order-2 md:order-1">
              <div className="absolute top-3 right-3 p-1 bg-slate-300/15 rounded-full">
                <Medal className="h-5 w-5 text-slate-300 fill-current" />
              </div>
              <div className="w-14 h-14 rounded-full bg-slate-300/10 border border-slate-300/30 flex items-center justify-center overflow-hidden mb-4">
                {filteredEntries[1].avatar_url ? (
                  <img src={filteredEntries[1].avatar_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <UserIcon className="h-7 w-7 text-slate-300" />
                )}
              </div>
              <h3 className="font-extrabold text-slate-100">{filteredEntries[1].full_name}</h3>
              <p className="text-xs text-slate-400 font-semibold mt-0.5">Rank 2</p>
              <div className="flex gap-4 mt-4 text-xs font-mono">
                <div>
                  <span className="text-[10px] text-slate-500 block uppercase">Points</span>
                  <strong className="text-slate-300 font-bold text-sm">{filteredEntries[1].total_points}</strong>
                </div>
                <div className="border-r border-border" />
                <div>
                  <span className="text-[10px] text-slate-500 block uppercase">Solved</span>
                  <strong className="text-slate-200 font-bold text-sm">{filteredEntries[1].solved_count}</strong>
                </div>
              </div>
            </div>
          )}

          {/* Third place */}
          {filteredEntries[2] && (
            <div className="glass-card p-6 border-amber-600/10 bg-gradient-to-br from-amber-600/5 via-card to-card flex flex-col items-center text-center relative order-3">
              <div className="absolute top-3 right-3 p-1 bg-amber-600/15 rounded-full">
                <Medal className="h-5 w-5 text-amber-600 fill-current" />
              </div>
              <div className="w-14 h-14 rounded-full bg-amber-600/10 border border-amber-600/30 flex items-center justify-center overflow-hidden mb-4">
                {filteredEntries[2].avatar_url ? (
                  <img src={filteredEntries[2].avatar_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <UserIcon className="h-7 w-7 text-amber-600" />
                )}
              </div>
              <h3 className="font-extrabold text-slate-100">{filteredEntries[2].full_name}</h3>
              <p className="text-xs text-slate-400 font-semibold mt-0.5">Rank 3</p>
              <div className="flex gap-4 mt-4 text-xs font-mono">
                <div>
                  <span className="text-[10px] text-slate-500 block uppercase">Points</span>
                  <strong className="text-amber-500 font-bold text-sm">{filteredEntries[2].total_points}</strong>
                </div>
                <div className="border-r border-border" />
                <div>
                  <span className="text-[10px] text-slate-500 block uppercase">Solved</span>
                  <strong className="text-slate-200 font-bold text-sm">{filteredEntries[2].solved_count}</strong>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main standings table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="bg-dark-300 border-b border-border/80 text-slate-400 font-semibold text-xs uppercase">
                <th className="px-6 py-4 w-20 text-center">Rank</th>
                <th className="px-6 py-4">Student</th>
                <th className="px-6 py-4 text-center">Solved Count</th>
                <th className="px-6 py-4 text-center">Accuracy</th>
                <th className="px-6 py-4 text-center">Active Streak</th>
                <th className="px-6 py-4 text-center">Total Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50 bg-card/10">
              {filteredEntries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500 italic">
                    No matching student standings found.
                  </td>
                </tr>
              ) : (
                filteredEntries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-dark-200/40 transition-colors">
                    <td className="px-6 py-4 text-center flex justify-center items-center">
                      {getRankBadge(entry.rank)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-indigo-950 border border-indigo-500/10 flex items-center justify-center overflow-hidden">
                          {entry.avatar_url ? (
                            <img src={entry.avatar_url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <UserIcon className="h-4 w-4 text-indigo-400" />
                          )}
                        </div>
                        <span className="font-bold text-slate-200">{entry.full_name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center font-semibold text-slate-300">
                      {entry.solved_count}
                    </td>
                    <td className="px-6 py-4 text-center text-slate-400 font-mono text-xs">
                      {entry.accuracy}%
                    </td>
                    <td className="px-6 py-4 text-center">
                      {entry.streak > 0 ? (
                        <span className="inline-flex items-center gap-1 bg-orange-500/10 text-orange-400 border border-orange-500/20 px-2 py-0.5 rounded-full text-xs font-semibold">
                          <Flame className="h-3 w-3 fill-current" />
                          {entry.streak}d
                        </span>
                      ) : (
                        <span className="text-slate-600">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="font-mono font-bold text-indigo-400 bg-indigo-500/5 border border-indigo-500/10 px-2.5 py-1 rounded">
                        {entry.total_points}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
