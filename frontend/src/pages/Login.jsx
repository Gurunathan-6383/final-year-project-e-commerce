import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Lock, Mail, ArrowRight, AlertCircle, Loader2 } from 'lucide-react';
import AuthShell from '../components/ui/AuthShell';
import { usePostAuthRedirect } from '../hooks/usePostAuthRedirect';
import { getPurchaseIntent } from '../utils/purchaseIntent';

const Login = () => {
  const { login, isAuthenticated, loading: authLoading } = useAuth();
  const location = useLocation();
  const { complete, redirecting, redirectError } = usePostAuthRedirect();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const displayedError = errorMsg || redirectError;

  const savedIntent = () => getPurchaseIntent() || location.state?.purchaseIntent;

  // A student who is already signed in (or returns to this page after login)
  // should never see the form — resume the saved purchase straight away.
  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      complete(savedIntent());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, isAuthenticated, complete]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!email || !password) {
      setErrorMsg('Please enter both email and password.');
      return;
    }
    setLoading(true);
    try {
      await login(email, password);
      await complete(savedIntent());
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.message || err.message || 'Login failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };
  return (
    <AuthShell
      title="Student Login"
      description="Sign in to access your IEEE project downloads, orders, receipts and research resources."
      footer={
        <>
          Don&apos;t have a student account?{' '}
          <Link to="/register" className="font-bold text-accent-600 hover:text-accent-700">
            Create an Account
          </Link>
        </>
      }
    >
      {displayedError && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            {displayedError}
            {redirectError && (
              <>
                {' '}
                <Link to="/projects" className="font-bold underline underline-offset-2">
                  Browse projects
                </Link>
              </>
            )}
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label className="label" htmlFor="login-email">Email Address</label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@example.com"
              className="input pl-9"
            />
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-bold text-brand-700" htmlFor="login-password">Password</label>
            <Link to="/forgot-password" className="text-[11px] font-bold text-accent-600 hover:text-accent-700">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="input pl-9"
            />
          </div>
        </div>
        <button type="submit" disabled={loading || redirecting || authLoading} className="btn-primary w-full">
          {loading || redirecting || authLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {redirecting ? ' Opening your checkout…' : ' Signing you in…'}
            </>
          ) : (
            <>
              Sign in & continue <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>
    </AuthShell>
  );
};
export default Login;
