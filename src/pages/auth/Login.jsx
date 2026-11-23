import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Clock,
  GraduationCap,
  LogIn,
  ShieldCheck,
} from 'lucide-react';
import { BRAND, USER_ROLES } from '../../config/brand.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { errorShakeVariants } from '../../motion/presets.js';
import { AuthScene3D } from '../../components/backgrounds/AuthScene3D.jsx';
import { FormInput } from '../../components/ui/FormControls.jsx';

export default function Login() {
  const { login, switchDemoRole, loading } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const returnTo = location.state?.from
    ? `${location.state.from.pathname || ''}${location.state.from.search || ''}`
    : null;

  const [email, setEmail] = useState('ayesha.tariq@students.iba-suk.edu.pk');
  const [password, setPassword] = useState('campus2026');
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);

  const navigateAfterLogin = (user) => {
    if (returnTo && !returnTo.startsWith('/login')) {
      navigate(returnTo, { replace: true });
      return;
    }
    if (user.role === USER_ROLES.ADMIN) navigate('/admin', { replace: true });
    else if (user.role === USER_ROLES.ORGANIZER) navigate('/organizer', { replace: true });
    else navigate('/attendee', { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const user = await login({ email, password });
      showToast({
        title: `Welcome back, ${user.name.split(' ')[0]}`,
        description: `Signed in as ${user.role}.`,
        type: 'success',
      });
      navigateAfterLogin(user);
    } catch (err) {
      setError(err.message);
      setShakeKey((k) => k + 1);
    }
  };

  const handleQuickDemo = async (presetKey) => {
    const user = await switchDemoRole(presetKey);
    showToast({ title: `Signed in as ${user.name}`, type: 'info' });
    navigateAfterLogin(user);
  };

  return (
    <main className="auth-split">
      <section className="auth-art-panel" aria-hidden="true">
        <div>
          <p style={{ color: 'var(--accent-highlight)', fontWeight: 700, marginBottom: 8 }}>
            {BRAND.name} Campus Portal
          </p>
          <h2 style={{ fontSize: 'var(--text-h1)', fontWeight: 600, maxWidth: '16ch' }}>
            Every campus moment in one place.
          </h2>
        </div>

        <AuthScene3D />

        <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-label)', maxWidth: '42ch' }}>
          Sign in with your university email or switch roles instantaneously using the demo presets.
        </p>
      </section>

      <section className="auth-form-panel">
        <motion.div
          key={shakeKey}
          className="auth-form-card"
          variants={errorShakeVariants}
          initial="idle"
          animate={error ? 'shake' : 'idle'}
        >
          <div style={{ marginBottom: 22 }}>
            <h1 style={{ fontSize: 'var(--text-h2)', fontWeight: 600 }}>Sign in</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-label)', marginTop: 4 }}>
              {returnTo
                ? 'Sign in to continue to your event registration.'
                : `Access your ${BRAND.name} dashboard.`}
            </p>
          </div>

          {error && (
            <div className="alert-banner alert-banner--error" role="alert" style={{ marginBottom: 16 }}>
              <AlertTriangle size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="stack-v" style={{ gap: 16 }}>
            <FormInput
              label="University Email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@students.iba-suk.edu.pk"
            />
            <FormInput
              label="Password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              hint="Demo accounts accept any password (e.g., campus2026)."
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Link
                to="/forgot-password"
                style={{ fontSize: 'var(--text-caption)', color: 'var(--accent-highlight)', fontWeight: 600 }}
              >
                Forgot password?
              </Link>
            </div>

            <button type="submit" className="btn btn-lg btn-primary" disabled={loading}>
              <LogIn size={18} aria-hidden="true" />
              <span>{loading ? 'Signing in...' : 'Sign in'}</span>
            </button>
          </form>

          <div
            style={{
              marginTop: 22,
              paddingTop: 18,
              borderTop: '1px solid var(--border-subtle)',
            }}
          >
            <div
              style={{
                fontSize: 'var(--text-caption)',
                color: 'var(--text-secondary)',
                fontWeight: 700,
                marginBottom: 10,
              }}
            >
              One-click Demo Sign-In
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={() => handleQuickDemo('attendee')}
              >
                <GraduationCap size={14} aria-hidden="true" />
                <span>Attendee</span>
              </button>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={() => handleQuickDemo('organizer')}
              >
                <Calendar size={14} aria-hidden="true" />
                <span>Organizer</span>
              </button>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={() => handleQuickDemo('pending-organizer')}
              >
                <Clock size={14} aria-hidden="true" />
                <span>Pending Org</span>
              </button>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={() => handleQuickDemo('admin')}
              >
                <ShieldCheck size={14} aria-hidden="true" />
                <span>Admin</span>
              </button>
            </div>
          </div>

          <p
            style={{
              marginTop: 20,
              textAlign: 'center',
              fontSize: 'var(--text-label)',
              color: 'var(--text-secondary)',
            }}
          >
            New to {BRAND.name}?{' '}
            <Link to="/signup" style={{ color: 'var(--accent-highlight)', fontWeight: 700 }}>
              Create an account <ArrowRight size={13} style={{ display: 'inline' }} aria-hidden="true" />
            </Link>
          </p>
        </motion.div>
      </section>
    </main>
  );
}
