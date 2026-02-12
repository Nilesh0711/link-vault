import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import {
  FileText,
  Download,
  Copy,
  Check,
  Lock,
  AlertCircle,
  Clock,
  Loader,
  Shield,
  LogIn,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getUpload, checkPassword, getDownloadUrl, getAuthToken } from '../services/api';
import { copyToClipboard, formatDate, getTimeRemaining, formatFileSize } from '../utils/helpers';
import { useAuth } from '../context/AuthContext';

export default function ViewContent() {
  const { id } = useParams();
  const { login, authLoading, isAuthenticated } = useAuth();

  const [loading, setLoading] = useState(true);
  const [upload, setUpload] = useState(null);
  const [error, setError] = useState(null);
  const [requiresPassword, setRequiresPassword] = useState(false);
  const [requiresAuth, setRequiresAuth] = useState(false);
  const [password, setPassword] = useState('');
  const [copied, setCopied] = useState(false);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');

  useEffect(() => {
    checkUpload();
  }, [id]);

  const checkUpload = async () => {
    try {
      setLoading(true);
      setError(null);
      setRequiresAuth(false);

      const result = await checkPassword(id);
      if (!result.success) {
        setError('Failed to load content');
        return;
      }

      setRequiresPassword(result.data.requiresPassword);
      if (!result.data.requiresPassword) {
        await fetchUpload();
      } else {
        setLoading(false);
      }
    } catch (err) {
      if (err.response?.data?.requiresAuth) {
        setRequiresAuth(true);
        setError(null);
      } else {
        setError(err.response?.data?.error || 'Failed to load content');
      }
      setLoading(false);
    }
  };

  const fetchUpload = async (pwd = null) => {
    try {
      setLoading(true);
      setError(null);
      const result = await getUpload(id, pwd);

      if (result.success) {
        setUpload(result.data);
        setRequiresPassword(false);
        setRequiresAuth(false);
      }
    } catch (err) {
      if (err.response?.data?.requiresPassword) {
        setRequiresPassword(true);
        setError('Invalid password');
      } else if (err.response?.data?.requiresAuth) {
        setRequiresAuth(true);
        setError(null);
      } else {
        setError(err.response?.data?.error || 'Failed to load content');
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSubmit = (event) => {
    event.preventDefault();
    if (password.trim()) {
      fetchUpload(password);
    }
  };

  const handleAuthSubmit = async (event) => {
    event.preventDefault();
    try {
      await login({
        email: authEmail,
        password: authPassword,
      });
      toast.success('Authenticated successfully');
      setAuthPassword('');
      await checkUpload();
    } catch (err) {
      const message =
        err.response?.data?.error ||
        err.response?.data?.errors?.[0] ||
        'Authentication failed';
      toast.error(message);
    }
  };

  const handleCopy = async () => {
    const success = await copyToClipboard(upload.content);
    if (success) {
      setCopied(true);
      toast.success('Text copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error('Failed to copy text');
    }
  };

  const handleDownload = () => {
    const token = upload.accessLevel === 'owner' ? getAuthToken() : null;
    const downloadUrl = getDownloadUrl(id, password || null, token);
    window.location.href = downloadUrl;
  };

  if (loading) {
    return (
      <div className="soft-shell min-h-screen flex items-center justify-center px-4">
        <div className="text-center">
          <Loader className="mx-auto mb-4 h-12 w-12 animate-spin text-pink-500" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (error && !requiresPassword && !requiresAuth) {
    return (
      <div className="soft-shell min-h-screen flex items-center justify-center px-4">
        <div className="card max-w-md text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Content Unavailable</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <a href="/" className="btn-primary inline-block">
            Go to Home
          </a>
        </div>
      </div>
    );
  }

  if (requiresAuth) {
    return (
      <div className="soft-shell min-h-screen flex items-center justify-center px-4">
        <div className="card max-w-md w-full">
          <div className="text-center mb-6">
            <Shield className="w-12 h-12 text-amber-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Owner Access</h2>
            {isAuthenticated && <p className="text-xs text-gray-500 mt-2">Different account required.</p>}
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-3">
            <input
              type="email"
              value={authEmail}
              onChange={(event) => setAuthEmail(event.target.value)}
              placeholder="you@example.com"
              className="input-field"
              required
            />
            <input
              type="password"
              value={authPassword}
              onChange={(event) => setAuthPassword(event.target.value)}
              placeholder="Password"
              className="input-field"
              required
            />
            <button
              type="submit"
              className="btn-primary w-full flex items-center justify-center gap-2"
              disabled={authLoading}
            >
              <LogIn className="w-4 h-4" />
              {authLoading ? 'Authenticating...' : 'Login'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (requiresPassword) {
    return (
      <div className="soft-shell min-h-screen flex items-center justify-center px-4">
        <div className="card max-w-md w-full">
          <div className="text-center mb-6">
            <Lock className="w-12 h-12 text-pink-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Password</h2>
          </div>

          <form onSubmit={handlePasswordSubmit}>
            <div className="mb-4">
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Password"
                className="input-field"
                autoFocus
              />
              {error && <p className="text-sm text-red-600 mt-2">{error}</p>}
            </div>
            <button type="submit" className="btn-primary w-full">
              Open
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (!upload) {
    return null;
  }

  return (
    <div className="soft-shell min-h-screen py-8 px-4 sm:py-10">
      <div className="relative z-10 max-w-4xl mx-auto">
        <div className="card">
          <div className="flex items-start justify-between mb-6">
            <div>
              <h1 className="display-title text-3xl font-bold text-gray-900 mb-2">
                {upload.type === 'text' ? 'Shared Text' : 'Shared File'}
              </h1>
              <div className="flex items-center gap-4 text-sm text-gray-600 flex-wrap">
                <span className="flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  {getTimeRemaining(upload.expiresAt)}
                </span>
                <span>•</span>
                <span>Created {formatDate(upload.createdAt)}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <Shield className="w-4 h-4" />
                  {upload.accessLevel === 'owner' ? 'Owner-only' : 'Link-based'}
                </span>
              </div>
            </div>
            {upload.type === 'text' ? (
              <FileText className="w-8 h-8 text-pink-500 flex-shrink-0" />
            ) : (
              <Download className="w-8 h-8 text-pink-500 flex-shrink-0" />
            )}
          </div>

          {upload.type === 'text' ? (
            <>
              <div className="mb-4">
                <div className="bg-gray-50 rounded-lg p-6 border-2 border-gray-200">
                  <pre className="whitespace-pre-wrap font-mono text-sm text-gray-800 max-h-[500px] overflow-y-auto">
                    {upload.content}
                  </pre>
                </div>
              </div>
              <button
                onClick={handleCopy}
                className="btn-primary w-full flex items-center justify-center gap-2"
              >
                {copied ? (
                  <>
                    <Check className="w-5 h-5" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-5 h-5" />
                    Copy
                  </>
                )}
              </button>
            </>
          ) : (
            <div className="bg-gray-50 rounded-lg p-8 border-2 border-gray-200 mb-4 text-center">
              <Download className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2 break-all">{upload.fileName}</h3>
              <p className="text-sm text-gray-600 mb-6">
                Size: {formatFileSize(upload.fileSize)}
                {upload.mimeType && ` • Type: ${upload.mimeType}`}
              </p>
              <button
                onClick={handleDownload}
                className="btn-primary inline-flex items-center gap-2"
              >
                <Download className="w-5 h-5" />
                Download File
              </button>
            </div>
          )}

          <div className="mt-6 p-4 bg-pink-50 border-2 border-pink-200 rounded-lg">
            <p className="text-sm text-pink-700">{formatDate(upload.expiresAt)}</p>
          </div>

          <div className="mt-6 text-center">
            <a href="/" className="text-primary-600 hover:text-primary-700 font-medium text-sm">
              Back to Home
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
