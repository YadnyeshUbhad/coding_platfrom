import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { useAuth } from '../store/authStore';
import { 
  User as UserIcon, 
  Mail, 
  Phone, 
  Building, 
  Trophy, 
  Flame, 
  Award, 
  Calendar, 
  CheckCircle2, 
  Loader2, 
  Save 
} from 'lucide-react';
import toast from 'react-hot-toast';

interface Achievement {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  points: number;
  unlocked: boolean;
  earned_at?: string;
}

interface ActivityDay {
  date: string;
  count: number;
}

export default function Profile() {
  const { user, setUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Edit fields
  const [fullName, setFullName] = useState('');
  const [bio, setBio] = useState('');
  const [institution, setInstitution] = useState('');
  const [phone, setPhone] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');

  // Stats
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [activityData, setActivityData] = useState<ActivityDay[]>([]);
  const [stats, setStats] = useState({
    solvedCount: 0,
    totalAttempts: 0,
    streak: 0,
    accuracy: 0
  });

  useEffect(() => {
    fetchProfileData();
  }, []);

  const fetchProfileData = async () => {
    try {
      setLoading(true);
      
      // Fetch profile data
      const profileRes = await api.get('/profile');
      if (profileRes.data.success) {
        const p = profileRes.data.data.user;
        setFullName(p.full_name || '');
        setBio(p.bio || '');
        setInstitution(p.institution || '');
        setPhone(p.phone || '');
        setAvatarUrl(p.avatar_url || '');

        setStats({
          solvedCount: parseInt(profileRes.data.data.stats.solvedCount) || 0,
          totalAttempts: parseInt(profileRes.data.data.stats.totalAttempts) || 0,
          streak: parseInt(profileRes.data.data.stats.streak) || 0,
          accuracy: parseFloat(profileRes.data.data.stats.accuracy) || 0
        });
      }

      // Fetch achievements
      const achRes = await api.get(`/users/${user?.id}/achievements`);
      if (achRes.data.success) {
        setAchievements(achRes.data.data);
      }

      // Fetch activity calendar
      const calRes = await api.get('/profile/activity-calendar');
      if (calRes.data.success) {
        setActivityData(calRes.data.data);
      }
    } catch (err: any) {
      toast.error('Failed to load profile details');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.put('/profile', {
        fullName,
        bio,
        institution,
        phone,
        avatarUrl
      });

      if (res.data.success) {
        toast.success('Profile updated successfully');
        if (user) {
          const updatedUser = { ...user, full_name: fullName, avatar_url: avatarUrl };
          setUser(updatedUser);
          localStorage.setItem('user', JSON.stringify(updatedUser));
        }
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to update profile');
    } finally {
      setSubmitting(false);
    }
  };

  // Helper to color calendar squares based on submission count
  const getContributionColor = (count: number) => {
    if (count === 0) return 'bg-dark-400';
    if (count <= 2) return 'bg-indigo-900/60';
    if (count <= 4) return 'bg-indigo-700/80';
    if (count <= 7) return 'bg-indigo-500';
    return 'bg-violet-400 shadow-sm shadow-violet-400/25';
  };

  // Helper to select icon based on slug
  const getBadgeIcon = (slug: string) => {
    switch (slug) {
      case 'first_solve':
        return <Trophy className="h-6 w-6" />;
      case 'solve_10':
      case 'solve_50':
      case 'solve_100':
        return <Award className="h-6 w-6" />;
      case 'streak_7':
      case 'streak_30':
        return <Flame className="h-6 w-6" />;
      default:
        return <Award className="h-6 w-6" />;
    }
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
      {/* Top Header Card */}
      <div className="glass-card p-6 flex flex-col md:flex-row items-center gap-6 relative overflow-hidden">
        <div className="absolute top-[-50px] right-[-50px] w-40 h-40 bg-indigo-600/10 rounded-full blur-2xl pointer-events-none" />
        
        <div className="relative group">
          <div className="w-24 h-24 rounded-2xl bg-indigo-900/60 border border-indigo-500/20 flex items-center justify-center overflow-hidden">
            {avatarUrl ? (
              <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
            ) : (
              <UserIcon className="h-12 w-12 text-indigo-400" />
            )}
          </div>
        </div>

        <div className="text-center md:text-left space-y-1 flex-1">
          <h2 className="text-2xl font-bold text-slate-100">{fullName || user?.username}</h2>
          <p className="text-sm text-indigo-400 font-medium capitalize">{user?.role} Portal</p>
          <p className="text-xs text-slate-400 max-w-lg mt-2 leading-relaxed">{bio || 'No bio provided.'}</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 w-full md:w-auto">
          <div className="bg-dark-300 border border-border/60 p-4 rounded-xl text-center">
            <span className="text-xs text-slate-500 block">Solved</span>
            <strong className="text-lg font-bold text-slate-200">{stats.solvedCount}</strong>
          </div>
          <div className="bg-dark-300 border border-border/60 p-4 rounded-xl text-center">
            <span className="text-xs text-slate-500 block">Accuracy</span>
            <strong className="text-lg font-bold text-slate-200">{stats.accuracy}%</strong>
          </div>
          <div className="bg-dark-300 border border-border/60 p-4 rounded-xl text-center">
            <span className="text-xs text-slate-500 block">Streak</span>
            <strong className="text-lg font-bold text-slate-200 flex items-center justify-center gap-1">
              <Flame className="h-4 w-4 text-orange-400 fill-current" />
              {stats.streak}d
            </strong>
          </div>
          <div className="bg-dark-300 border border-border/60 p-4 rounded-xl text-center">
            <span className="text-xs text-slate-500 block">Attempts</span>
            <strong className="text-lg font-bold text-slate-200">{stats.totalAttempts}</strong>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Edit Settings Form */}
        <div className="glass-card p-6 space-y-4 col-span-1 lg:col-span-2">
          <h3 className="text-md font-bold text-slate-200 border-b border-border pb-2 flex items-center gap-2">
            <UserIcon className="h-4 w-4 text-indigo-400" />
            Profile Settings
          </h3>
          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs text-slate-400 font-semibold">Full Name</label>
                <input 
                  type="text" 
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  placeholder="Enter full name"
                  className="input-field bg-dark-300 border-border"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-400 font-semibold">Avatar Image URL</label>
                <input 
                  type="text" 
                  value={avatarUrl}
                  onChange={e => setAvatarUrl(e.target.value)}
                  placeholder="https://example.com/avatar.jpg"
                  className="input-field bg-dark-300 border-border"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs text-slate-400 font-semibold">Phone Number</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                  <input 
                    type="text" 
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="Enter phone"
                    className="input-field pl-9 bg-dark-300 border-border"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-400 font-semibold">Institution / College</label>
                <div className="relative">
                  <Building className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                  <input 
                    type="text" 
                    value={institution}
                    onChange={e => setInstitution(e.target.value)}
                    placeholder="Enter college name"
                    className="input-field pl-9 bg-dark-300 border-border"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-slate-400 font-semibold">Short Bio</label>
              <textarea 
                value={bio}
                onChange={e => setBio(e.target.value)}
                placeholder="Tell us about yourself..."
                rows={3}
                className="input-field bg-dark-300 border-border"
              />
            </div>

            <div className="flex justify-end">
              <button 
                type="submit" 
                disabled={submitting}
                className="btn-primary text-sm px-6 py-2 hover:shadow-lg shadow-indigo-600/20"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save Settings
              </button>
            </div>
          </form>
        </div>

        {/* Right: Achievements Drawer */}
        <div className="glass-card p-6 space-y-4">
          <h3 className="text-md font-bold text-slate-200 border-b border-border pb-2 flex items-center gap-2">
            <Trophy className="h-4 w-4 text-indigo-400" />
            Achievements
          </h3>
          <div className="space-y-3.5 max-h-[380px] overflow-y-auto pr-1">
            {achievements.map((badge) => (
              <div 
                key={badge.id} 
                className={`p-3 rounded-xl border flex items-center gap-3.5 transition-all ${
                  badge.unlocked 
                    ? 'bg-indigo-950/20 border-indigo-500/20 text-indigo-300' 
                    : 'bg-dark-300/40 border-border/40 opacity-40 text-slate-500'
                }`}
              >
                <div className={`p-2 rounded-lg ${badge.unlocked ? 'bg-indigo-600 text-white' : 'bg-dark-400 text-slate-500'}`}>
                  {getBadgeIcon(badge.slug)}
                </div>
                <div className="flex-1 space-y-0.5">
                  <h4 className="text-xs font-bold text-slate-200 flex items-center justify-between">
                    {badge.name}
                    {badge.unlocked && <CheckCircle2 className="h-3.5 w-3.5 text-indigo-400" />}
                  </h4>
                  <p className="text-[10px] text-slate-400 leading-tight">{badge.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom: Activity Contribution Calendar */}
      <div className="glass-card p-6 space-y-4">
        <h3 className="text-md font-bold text-slate-200 border-b border-border pb-2 flex items-center gap-2">
          <Calendar className="h-4 w-4 text-indigo-400" />
          Activity Heatmap (Submissions)
        </h3>
        
        <div className="overflow-x-auto pb-2">
          <div className="flex flex-col gap-1 min-w-[760px] select-none">
            {/* Days columns grid - mock GitHub contribution calendar */}
            <div className="grid grid-flow-col grid-rows-7 gap-1">
              {Array.from({ length: 364 }).map((_, idx) => {
                // Determine mock/real submission count for this slot index
                const dayActivity = activityData[idx] || { count: 0 };
                return (
                  <div 
                    key={idx}
                    title={`${dayActivity.date || 'No Date'}: ${dayActivity.count} submissions`}
                    className={`w-3.5 h-3.5 rounded-sm transition-colors duration-150 ${getContributionColor(dayActivity.count)}`}
                  />
                );
              })}
            </div>
            
            <div className="flex justify-between items-center text-[10px] text-slate-500 px-1 pt-2">
              <span>Less</span>
              <div className="flex gap-1 items-center">
                <div className="w-3 h-3 rounded-sm bg-dark-400" />
                <div className="w-3 h-3 rounded-sm bg-indigo-900/60" />
                <div className="w-3 h-3 rounded-sm bg-indigo-700/80" />
                <div className="w-3 h-3 rounded-sm bg-indigo-500" />
                <div className="w-3 h-3 rounded-sm bg-violet-400" />
              </div>
              <span>More</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
