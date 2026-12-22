import { useState, FormEvent } from 'react';
import { User, UserRole } from '../types';
import { X, Mail, Lock, User as UserIcon, AlertCircle, GraduationCap } from 'lucide-react';

interface AuthModalProps {
  initialMode?: 'login' | 'register';
  onClose: () => void;
  onAuthSuccess: (user: User, token: string) => void;
}

export default function AuthModal({ initialMode = 'login', onClose, onAuthSuccess }: AuthModalProps) {
  const [isLogin, setIsLogin] = useState(initialMode === 'login');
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
      const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Authentication failed. Please check your details.');
      onAuthSuccess(data.user, data.token);
    } catch (err: any) {
      setError(err.message || 'Unable to connect to the server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="auth-modal-title" className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#16284c]/45 backdrop-blur-sm sm:p-4">
      <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl overflow-hidden border border-[var(--border)] shadow-2xl max-h-[94vh] flex flex-col">
        <div className="sm:hidden pt-3 pb-1 flex justify-center bg-[var(--navy)]"><div className="w-10 h-1 rounded-full bg-white/25" /></div>
        <div className="bg-[var(--navy)] text-white px-6 py-6 relative">
          <button type="button" onClick={onClose} aria-label="Close dialog" className="absolute top-4 right-4 w-10 h-10 flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 rounded-lg transition-colors">
            <X size={20} />
          </button>
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-9 h-9 rounded-xl bg-[var(--amber)] flex items-center justify-center text-[var(--navy)]"><GraduationCap size={18} /></div>
            <span className="font-display font-bold text-base tracking-tight">EduNova</span>
          </div>
          <h3 id="auth-modal-title" className="text-2xl font-display font-bold text-white">{isLogin ? 'Welcome back' : 'Create your account'}</h3>
          <p className="text-white/70 text-sm mt-1.5 leading-relaxed">{isLogin ? 'Sign in to access your dashboard, bookmarks, and AI study tools.' : 'Join EduNova to share notes and study smarter with AI.'}</p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4 overflow-y-auto pb-safe">
          {error && (
            <div role="alert" className="bg-[#fdecec] border border-[#f2d6d6] text-[#b83a3a] p-3 rounded-xl flex items-start gap-2.5 text-sm">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {!isLogin && (
            <div>
              <label htmlFor="auth-username" className="label">Full name</label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9a948c]"><UserIcon size={16} /></span>
                <input id="auth-username" type="text" required minLength={2} maxLength={40} placeholder="e.g. Alex Morgan" value={username} onChange={(e) => setUsername(e.target.value)} className="input !pl-10" />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="label">Email address</label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9a948c]"><Mail size={16} /></span>
              <input id="auth-email" type="email" required placeholder="you@university.edu" value={email} onChange={(e) => setEmail(e.target.value)} className="input !pl-10" />
            </div>
          </div>

          <div>
            <label htmlFor="auth-password" className="label">Password</label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9a948c]"><Lock size={16} /></span>
              <input id="auth-password" type="password" required minLength={6} placeholder="Minimum 6 characters" value={password} onChange={(e) => setPassword(e.target.value)} className="input !pl-10" />
            </div>
          </div>

          {!isLogin && (
            <>
              <div>
                <span className="label">I am a</span>
                <div className="grid grid-cols-2 gap-2">
                  {(['student', 'instructor'] as const).map(r => (
                    <button key={r} type="button" onClick={() => setRole(r)}
                      className={`min-h-[44px] px-3 py-2 text-sm font-semibold rounded-xl border transition-colors capitalize ${role === r ? 'bg-[var(--amber-soft)] border-[var(--amber)] text-[#8a5a00]' : 'border-[var(--border-strong)] text-[var(--text-muted)] hover:bg-[#faf7f2]'}`}>
                      {r}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor="auth-bio" className="label">Bio <span className="text-[var(--text-muted)] font-normal">(optional)</span></label>
                <textarea id="auth-bio" maxLength={300} placeholder="What do you study or teach?" value={bio} onChange={(e) => setBio(e.target.value)} className="input !min-h-[80px] py-2.5 resize-none" />
              </div>
            </>
          )}

          <button type="submit" disabled={loading} className="btn btn-primary w-full !min-h-[48px] mt-1">
            {loading ? 'Please wait...' : isLogin ? 'Sign in' : 'Create account'}
          </button>

          <div className="text-center pt-1">
            <button type="button" onClick={() => { setIsLogin(!isLogin); setError(''); }} className="text-sm text-[var(--navy)] font-semibold hover:underline underline-offset-2">
              {isLogin ? "New here? Create an account" : 'Already have an account? Sign in'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
