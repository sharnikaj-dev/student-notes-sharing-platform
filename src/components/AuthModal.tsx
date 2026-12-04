import { useState, FormEvent } from 'react';
import { User, UserRole } from '../types';
import { X, Mail, Lock, User as UserIcon, AlertCircle, BookOpen } from 'lucide-react';

interface AuthModalProps {
  onClose: () => void;
  onAuthSuccess: (user: User, token: string) => void;
}

export default function AuthModal({ onClose, onAuthSuccess }: AuthModalProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const [bio, setBio] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
    const payload = isLogin
      ? { email: email.trim(), password }
      : { username: username.trim(), email: email.trim(), password, role, bio: bio.trim() };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Authentication failed. Please check your details.');
      }

      onAuthSuccess(data.user, data.token);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to connect to the server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-xs sm:p-4"
    >
      <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl overflow-hidden border border-slate-200 shadow-2xl max-h-[92vh] flex flex-col">
        {/* Mobile drag affordance */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center bg-slate-900">
          <div className="w-10 h-1 rounded-full bg-slate-600" />
        </div>

        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-5 relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="absolute top-4 right-4 min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
          <div className="flex items-center gap-2.5 mb-2">
            <div className="bg-blue-600 p-1.5 rounded-lg text-white">
              <BookOpen size={18} />
            </div>
            <span className="font-display font-bold text-base tracking-tight">EduNotes AI</span>
          </div>
          <h3 id="auth-modal-title" className="text-xl font-display font-bold">
            {isLogin ? 'Sign in to your account' : 'Create your scholar account'}
          </h3>
          <p className="text-slate-300 text-xs mt-1 leading-relaxed">
            {isLogin
              ? 'Upload notes, track reads, and rate peer study guides.'
              : 'Join peers sharing notes and studying with Gemini AI.'}
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4 overflow-y-auto pb-safe">
          {error && (
            <div
              role="alert"
              className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl flex items-start gap-2.5 text-xs"
            >
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {!isLogin && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="auth-username" className="text-xs font-semibold text-slate-700">
                Full name or handle
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-3 text-slate-400">
                  <UserIcon size={16} />
                </span>
                <input
                  id="auth-username"
                  type="text"
                  required
                  minLength={2}
                  maxLength={40}
                  placeholder="e.g. Jane Smith"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full min-h-[44px] pl-10 pr-4 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 text-slate-900"
                />
              </div>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="auth-email" className="text-xs font-semibold text-slate-700">
              Email address
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-3 text-slate-400">
                <Mail size={16} />
              </span>
              <input
                id="auth-email"
                type="email"
                required
                placeholder="you@university.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[44px] pl-10 pr-4 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 text-slate-900"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="auth-password" className="text-xs font-semibold text-slate-700">
              Password
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-3 text-slate-400">
                <Lock size={16} />
              </span>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-h-[44px] pl-10 pr-4 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 text-slate-900"
              />
            </div>
          </div>

          {!isLogin && (
            <>
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-slate-700">Academic role</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole('student')}
                    className={`min-h-[44px] px-3 py-2 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap cursor-pointer ${
                      role === 'student'
                        ? 'bg-blue-50 border-blue-600 text-blue-700'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Student
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('instructor')}
                    className={`min-h-[44px] px-3 py-2 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap cursor-pointer ${
                      role === 'instructor'
                        ? 'bg-blue-50 border-blue-600 text-blue-700'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Instructor
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="auth-bio" className="text-xs font-semibold text-slate-700">
                  Short bio (optional)
                </label>
                <textarea
                  id="auth-bio"
                  maxLength={300}
                  placeholder="Subjects you study or teach..."
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 text-slate-900 resize-none h-20"
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] mt-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold px-4 py-2.5 rounded-xl text-sm transition-colors cursor-pointer"
          >
            {loading ? 'Please wait...' : isLogin ? 'Sign In' : 'Create Account'}
          </button>

          <div className="text-center pt-1">
            <button
              type="button"
              onClick={() => {
                setIsLogin(!isLogin);
                setError('');
              }}
              className="min-h-[44px] px-3 text-xs text-blue-600 font-semibold hover:underline cursor-pointer"
            >
              {isLogin ? 'Need an account? Register here' : 'Already have an account? Sign in'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
