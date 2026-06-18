import React, { useState, useEffect } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../store/authStore';
import { 
  Bell, 
  Menu, 
  X, 
  LogOut, 
  User as UserIcon, 
  BookOpen, 
  Layers, 
  Database, 
  LayoutDashboard, 
  Trophy, 
  ChevronDown,
  CheckCircle,
  AlertCircle,
  Info
} from 'lucide-react';
import { api } from '../lib/api';

interface Notification {
  id: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  type: 'info' | 'success' | 'warning';
}

const Layout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([
    {
      id: '1',
      title: 'Session Started',
      message: 'The CRT Session "TCS NQT Prep - Coding Round" is now active.',
      read: false,
      createdAt: new Date().toISOString(),
      type: 'info'
    },
    {
      id: '2',
      title: 'Question Published',
      message: 'New question "Find Prime Factors" has been published in your active session.',
      read: false,
      createdAt: new Date(Date.now() - 3600000).toISOString(),
      type: 'success'
    },
    {
      id: '3',
      title: 'System Update',
      message: 'Python compiler environment has been updated to version 3.11.',
      read: true,
      createdAt: new Date(Date.now() - 86400000).toISOString(),
      type: 'info'
    }
  ]);

  useEffect(() => {
    // Attempt to fetch notifications from backend if possible
    const fetchNotifications = async () => {
      try {
        const res = await api.get('/notifications');
        if (res.data && res.data.notifications) {
          setNotifications(res.data.notifications);
        }
      } catch (err) {
        console.log('Backend notifications not available, using default items');
      }
    };
    fetchNotifications();
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;

  const markAllAsRead = async () => {
    try {
      await api.put('/notifications/mark-all-read');
    } catch (err) {
      console.log('Skipping API mark-all-read');
    }
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const markAsRead = async (id: string) => {
    try {
      await api.put(`/notifications/${id}/read`);
    } catch (err) {
      console.log('Skipping API mark-read');
    }
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Define links based on user role
  const getSidebarLinks = () => {
    switch (user?.role) {
      case 'admin':
        return [
          { label: 'Admin Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
        ];
      case 'staff':
        return [
          { label: 'Dashboard', path: '/staff/dashboard', icon: LayoutDashboard },
          { label: 'Question Bank', path: '/staff/questions', icon: Database },
          { label: 'Collections', path: '/staff/collections', icon: Layers },
        ];
      case 'student':
        return [
          { label: 'Dashboard', path: '/student/dashboard', icon: LayoutDashboard },
          { label: 'My Profile', path: '/student/profile', icon: UserIcon },
        ];
      default:
        return [];
    }
  };

  const navLinks = getSidebarLinks();

  return (
    <div className="min-h-screen bg-background text-slate-100 flex flex-col">
      {/* Top Navbar */}
      <header className="bg-slate-900 border-b border-border/80 sticky top-0 z-40 h-16 flex items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 text-slate-400 hover:text-white rounded-lg focus:outline-none lg:hidden"
          >
            <Menu className="w-6 h-6" />
          </button>
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center font-bold text-white shadow-[0_0_10px_rgba(99,102,241,0.5)]">
              C
            </div>
            <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-white via-indigo-200 to-indigo-400 bg-clip-text text-transparent">
              CRT Code
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-4">
          {/* Notifications Trigger */}
          <div className="relative">
            <button 
              onClick={() => setNotifOpen(!notifOpen)}
              className="p-2 text-slate-400 hover:text-white rounded-lg relative hover:bg-slate-800 transition-colors duration-150"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-indigo-600 rounded-full text-[10px] font-bold text-white flex items-center justify-center animate-pulse">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Notifications Drawer */}
            {notifOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-card border border-border rounded-xl shadow-2xl z-50 py-2 animate-slide-up">
                  <div className="px-4 py-2 border-b border-border flex justify-between items-center">
                    <span className="font-semibold text-sm text-slate-200">Notifications ({unreadCount} unread)</span>
                    {unreadCount > 0 && (
                      <button 
                        onClick={markAllAsRead}
                        className="text-xs text-primary hover:underline hover:text-primary-hover"
                      >
                        Mark all as read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="px-4 py-8 text-center text-slate-500 text-sm">
                        No notifications yet.
                      </div>
                    ) : (
                      notifications.map((notif) => (
                        <div 
                          key={notif.id} 
                          onClick={() => {
                            if (!notif.read) markAsRead(notif.id);
                          }}
                          className={`px-4 py-3 border-b border-border/40 flex gap-3 hover:bg-slate-800/50 cursor-pointer transition-colors duration-150 ${!notif.read ? 'bg-slate-900/50' : ''}`}
                        >
                          <div className="mt-0.5">
                            {notif.type === 'success' ? (
                              <CheckCircle className="w-4 h-4 text-emerald-400" />
                            ) : notif.type === 'warning' ? (
                              <AlertCircle className="w-4 h-4 text-amber-400" />
                            ) : (
                              <Info className="w-4 h-4 text-sky-400" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-slate-200 truncate">{notif.title}</p>
                            <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{notif.message}</p>
                            <span className="text-[10px] text-slate-500 block mt-1">
                              {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          {!notif.read && (
                            <div className="w-2 h-2 bg-indigo-500 rounded-full self-center flex-shrink-0" />
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Profile Dropdown */}
          <div className="relative">
            <button 
              onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
              className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-800 transition-colors duration-150 text-slate-300 hover:text-white"
            >
              <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-xs font-bold text-slate-200 border border-slate-600">
                {user?.username?.substring(0, 2).toUpperCase() || 'US'}
              </div>
              <span className="hidden md:inline text-sm font-medium">{user?.username}</span>
              <ChevronDown className="w-4 h-4 text-slate-500 hidden md:block" />
            </button>

            {profileDropdownOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setProfileDropdownOpen(false)} />
                <div className="absolute right-0 mt-2 w-48 bg-card border border-border rounded-xl shadow-2xl z-50 py-1.5 animate-slide-up">
                  <div className="px-4 py-2 border-b border-border">
                    <p className="text-xs text-slate-400 capitalize">Role: {user?.role}</p>
                    <p className="text-sm font-semibold text-slate-200 truncate">{user?.email}</p>
                  </div>
                  {user?.role === 'student' && (
                    <Link
                      to="/student/profile"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="px-4 py-2 text-sm text-slate-300 hover:bg-slate-850 hover:text-white flex items-center gap-2 hover:bg-slate-800"
                    >
                      <UserIcon className="w-4 h-4" /> Profile
                    </Link>
                  )}
                  <button
                    onClick={() => {
                      setProfileDropdownOpen(false);
                      handleLogout();
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-slate-800 hover:text-red-300 flex items-center gap-2"
                  >
                    <LogOut className="w-4 h-4" /> Logout
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Page Layout */}
      <div className="flex flex-1 relative">
        {/* Sidebar for Desktop */}
        <aside className="hidden lg:flex flex-col w-64 bg-slate-900 border-r border-border/80 flex-shrink-0 min-h-[calc(100vh-4rem)] p-4 space-y-2">
          <div className="text-slate-500 text-xs font-semibold px-3 uppercase tracking-wider mb-2">Navigation</div>
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = location.pathname.startsWith(link.path);
            return (
              <Link
                key={link.path}
                to={link.path}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${isActive ? 'bg-primary text-white shadow-[0_0_15px_rgba(99,102,241,0.2)]' : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800'}`}
              >
                <Icon className="w-5 h-5" />
                {link.label}
              </Link>
            );
          })}
        </aside>

        {/* Sidebar drawer for mobile */}
        {sidebarOpen && (
          <>
            <div 
              className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40 lg:hidden" 
              onClick={() => setSidebarOpen(false)}
            />
            <aside className="fixed top-0 bottom-0 left-0 w-64 bg-slate-900 border-r border-border z-50 p-4 space-y-2 flex flex-col animate-slide-up">
              <div className="flex items-center justify-between mb-6">
                <span className="font-bold text-lg text-slate-200">Menu</span>
                <button onClick={() => setSidebarOpen(false)} className="p-1 text-slate-400 hover:text-white">
                  <X className="w-6 h-6" />
                </button>
              </div>
              <div className="text-slate-500 text-xs font-semibold px-3 uppercase tracking-wider mb-2">Navigation</div>
              {navLinks.map((link) => {
                const Icon = link.icon;
                const isActive = location.pathname.startsWith(link.path);
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${isActive ? 'bg-primary text-white' : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800'}`}
                  >
                    <Icon className="w-5 h-5" />
                    {link.label}
                  </Link>
                );
              })}
            </aside>
          </>
        )}

        {/* Content Area */}
        <main className="flex-1 bg-background p-4 sm:p-6 md:p-8 min-h-[calc(100vh-4rem)] max-w-full overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;
