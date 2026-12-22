import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ShieldCheck, Lock, Mail, ArrowRight, AlertCircle, Loader2 } from 'lucide-react';
import AuthShell from '../components/ui/AuthShell';

const AdminLogin = () => {
  const { adminLogin } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!email || !password) {
      setErrorMsg('Please enter both admin email and password.');
      return;
    }

    setLoading(true);
    try {
      await adminLogin(email, password);
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.message || err.message || 'Invalid administrator credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      dark
      eyebrow="Administrator access"
      title="Administrator Gateway"
      description="S3-PRZ project, publication and student-management console."
      footer={<span>Authorized research &amp; publications staff only.</span>}
    >
      <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-slate-200">
        <p className="flex items-center gap-1.5 font-bold text-accent-300">
          <ShieldCheck className="h-4 w-4" /> Default admin credentials
        </p>
        <p className="mt-1 text-[11px] text-slate-400">
          Email: <strong className="font-mono text-white">admin@s3przresearch.com</strong><br />
          Password: <strong className="font-mono text-white">admin123</strong>
        </p>
      </div>

      {errorMsg && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-200" htmlFor="admin-email">Admin Email Address</label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              id="admin-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@s3przresearch.com"
              className="w-full rounded-xl border border-white/10 bg-brand-950 py-2.5 pl-9 pr-3.5 text-sm text-white placeholder:text-slate-600 focus:border-accent-400 focus:outline-none focus:ring-2 focus:ring-accent-500/20"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-200" htmlFor="admin-password">Admin Password</label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              id="admin-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-white/10 bg-brand-950 py-2.5 pl-9 pr-3.5 text-sm text-white placeholder:text-slate-600 focus:border-accent-400 focus:outline-none focus:ring-2 focus:ring-accent-500/20"
            />
          </div>
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin text-white" />
          ) : (
            <>Authenticate &amp; open console <ArrowRight className="h-4 w-4" /></>
          )}
        </button>
      </form>
    </AuthShell>
  );
};

export default AdminLogin;
