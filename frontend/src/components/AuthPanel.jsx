import { useState } from 'react';
import { LogIn, UserPlus, LogOut, UserCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

export default function AuthPanel() {
  const { user, authReady, authLoading, isAuthenticated, login, register, logout } = useAuth();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();

    try {
      if (mode === 'register') {
        await register({ name, email, password });
        toast.success('Account created successfully');
      } else {
        await login({ email, password });
        toast.success('Logged in successfully');
      }

      setName('');
      setEmail('');
      setPassword('');
    } catch (error) {
      const message =
        error.response?.data?.error ||
        error.response?.data?.errors?.[0] ||
        'Authentication failed. Please try again.';
      toast.error(message);
    }
  }

  function handleLogout() {
    logout();
    toast.success('Logged out');
  }

  if (!authReady) {
    return (
      <div className="card">
        <p className="text-sm text-gray-600">Loading...</p>
      </div>
    );
  }

  if (isAuthenticated) {
    return (
      <div className="card">
        <p className="section-title mb-4">Account</p>
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0 flex items-center gap-3">
            <UserCircle2 className="h-8 w-8 flex-shrink-0 text-[#de6b90]" />
            <div>
              <p className="truncate font-semibold text-gray-900">{user.name}</p>
              <p className="truncate text-xs text-gray-500">{user.email}</p>
            </div>
          </div>
          <button type="button" onClick={handleLogout} className="btn-secondary inline-flex items-center gap-2">
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="mb-4 flex items-center justify-between gap-4">
        <p className="section-title mb-0">Account</p>
        <div className="flex rounded-2xl border-2 border-[#f4cad8] bg-[#fff3f8] p-1">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`rounded-xl px-3 py-1.5 text-sm font-semibold ${
              mode === 'login' ? 'bg-white text-[#4d2f3a] shadow-sm' : 'text-[#875e70]'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`rounded-xl px-3 py-1.5 text-sm font-semibold ${
              mode === 'register' ? 'bg-white text-[#4d2f3a] shadow-sm' : 'text-[#875e70]'
            }`}
          >
            Register
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {mode === 'register' && (
          <input
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="input-field"
            placeholder="Your name"
            required
          />
        )}
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="input-field"
          placeholder="you@example.com"
          required
        />
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="input-field"
          placeholder="Password"
          minLength={8}
          required
        />
        <button type="submit" className="btn-primary w-full flex items-center justify-center gap-2" disabled={authLoading}>
          {mode === 'register' ? <UserPlus className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
          {authLoading ? 'Please wait...' : mode === 'register' ? 'Create Account' : 'Sign In'}
        </button>
      </form>
    </div>
  );
}
