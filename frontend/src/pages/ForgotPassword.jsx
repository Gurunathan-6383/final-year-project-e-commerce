import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { authAPI } from '../services/api';
import { Mail, ArrowRight, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import AuthShell from '../components/ui/AuthShell';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordResetSuccess, setPasswordResetSuccess] = useState(false);

  const handleRequestToken = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!email) {
      setErrorMsg('Please enter your registered email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await authAPI.forgotPassword({ email });
      if (res.data.success) {
        setSuccessMsg(res.data.message || 'Password reset instructions sent.');
        if (res.data.resetToken) {
          setResetToken(res.data.resetToken);
        }
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Error processing request.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!resetToken || !newPassword) {
      setErrorMsg('Token and new password are required.');
      return;
    }

    setLoading(true);
    try {
      const res = await authAPI.resetPassword({ resetToken, newPassword });
      if (res.data.success) {
        setPasswordResetSuccess(true);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Error resetting password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Reset Password"
      description="Recover access to your S3-PRZ student account securely."
      footer={
        <>
          Remembered your password?{' '}
          <Link to="/login" className="font-bold text-accent-600 hover:text-accent-700">Sign in</Link>
        </>
      }
    >
      {errorMsg && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {passwordResetSuccess ? (
        <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
          <CheckCircle className="mx-auto h-10 w-10 text-emerald-600" />
          <h3 className="text-sm font-black text-emerald-900">Password updated successfully</h3>
          <p className="text-xs text-emerald-700">You can now sign in with your new password.</p>
          <Link to="/login" className="btn-primary mt-2 w-full">Go to login</Link>
        </div>
      ) : !resetToken ? (
        <form onSubmit={handleRequestToken} className="space-y-4">
          <div>
            <label className="label" htmlFor="reset-email">Your Registered Email</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input id="reset-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="student@example.com" className="input pl-9" />
            </div>
          </div>
          {successMsg && <p className="rounded-lg bg-accent-50 p-3 text-xs text-accent-800">{successMsg}</p>}
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Send reset instructions <ArrowRight className="h-4 w-4" /></>}
          </button>
        </form>
      ) : (
        <form onSubmit={handleResetSubmit} className="space-y-4">
          <div className="rounded-xl border border-accent-200 bg-accent-50 p-3 text-xs text-accent-900">
            <p className="font-bold">Reset token ready</p>
            <p className="mt-0.5 text-[11px] text-accent-800">Enter your new password below to finish.</p>
          </div>
          <div>
            <label className="label" htmlFor="new-password">New Password *</label>
            <input id="new-password" type="password" required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="At least 6 characters" className="input" />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Update password'}
          </button>
        </form>
      )}
    </AuthShell>
  );
};

export default ForgotPassword;
