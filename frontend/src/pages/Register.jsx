import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Lock, Mail, User, Phone, School, ArrowRight, AlertCircle, Loader2 } from 'lucide-react';
import AuthShell from '../components/ui/AuthShell';
import { usePostAuthRedirect } from '../hooks/usePostAuthRedirect';

const Register = () => {
  const { register } = useAuth();
  const { complete, redirecting, redirectError } = usePostAuthRedirect();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    college: '',
    department: '',
    graduation_year: '2025',
  });

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (form.password !== form.confirmPassword) {
      setErrorMsg('Passwords do not match. Please re-enter.');
      return;
    }

    if (form.password.length < 6) {
      setErrorMsg('Password should be at least 6 characters long.');
      return;
    }

    setLoading(true);
    try {
      await register({
        name: form.name,
        email: form.email,
        phone: form.phone,
        password: form.password,
        college: form.college,
        department: form.department,
        graduation_year: form.graduation_year,
      });

      // New students who arrived via Buy Now resume the same project checkout.
      await complete();
    } catch (err) {
      console.error(err);
      setErrorMsg(err.response?.data?.message || err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      wide
      title="Create Student Account"
      description="Join engineering scholars acquiring verified IEEE projects, research guidance and career training."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-accent-600 hover:text-accent-700">
            Sign in here
          </Link>
        </>
      }
    >
      {(errorMsg || redirectError) && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            {errorMsg || redirectError}
            {redirectError && (
              <>
                {' '}
                <Link to="/projects" className="font-bold underline underline-offset-2">Browse projects</Link>
              </>
            )}
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label" htmlFor="reg-name">Full Name *</label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input id="reg-name" type="text" required value={form.name} onChange={update('name')} placeholder="e.g. Arun Kumar" className="input pl-9" />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="reg-email">Email Address *</label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input id="reg-email" type="email" required value={form.email} onChange={update('email')} placeholder="student@example.com" className="input pl-9" />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="reg-phone">Mobile Number *</label>
          <div className="relative">
            <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input id="reg-phone" type="tel" required value={form.phone} onChange={update('phone')} placeholder="9876543210" className="input pl-9" />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="reg-college">College / Institute</label>
          <div className="relative">
            <School className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input id="reg-college" type="text" value={form.college} onChange={update('college')} placeholder="e.g. Anna University" className="input pl-9" />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="reg-dept">Department / Branch</label>
          <input id="reg-dept" type="text" value={form.department} onChange={update('department')} placeholder="e.g. CSE / ECE / IT" className="input" />
        </div>

        <div>
          <label className="label" htmlFor="reg-year">Graduation Year</label>
          <select id="reg-year" value={form.graduation_year} onChange={update('graduation_year')} className="input">
            {['2024', '2025', '2026', '2027', '2028'].map((year) => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="label" htmlFor="reg-password">Password *</label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input id="reg-password" type="password" required value={form.password} onChange={update('password')} placeholder="Minimum 6 chars" className="input pl-9" />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="reg-confirm">Confirm Password *</label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input id="reg-confirm" type="password" required value={form.confirmPassword} onChange={update('confirmPassword')} placeholder="Re-type password" className="input pl-9" />
          </div>
        </div>

        <button type="submit" disabled={loading || redirecting} className="btn-primary sm:col-span-2">
          {loading || redirecting ? (
            <><Loader2 className="h-4 w-4 animate-spin" /> {redirecting ? 'Opening your checkout…' : 'Creating account…'}</>
          ) : (
            <>Complete registration <ArrowRight className="h-4 w-4" /></>
          )}
        </button>
      </form>
    </AuthShell>
  );
};

export default Register;
