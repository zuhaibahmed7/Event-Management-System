import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import { useToast } from '../../context/ToastContext.jsx';
import { api } from '../../services/api.js';
import { AuthScene3D } from '../../components/backgrounds/AuthScene3D.jsx';
import { FormInput } from '../../components/ui/FormControls.jsx';

export default function ForgotPassword() {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [sentInfo, setSentInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.requestPasswordReset({ email });
      setSentInfo(res.emailSimulated);
      showToast({
        title: 'Reset instructions ready',
        description: 'Check your campus inbox for a recovery link.',
        emailSimulated: res.emailSimulated,
        type: 'success',
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-split">
      <section className="auth-art-panel" aria-hidden="true">
        <div>
          <p style={{ color: 'var(--accent-highlight)', fontWeight: 700, marginBottom: 8 }}>
            Account Recovery
          </p>
          <h2 style={{ fontSize: 'var(--text-h1)', fontWeight: 800, maxWidth: '16ch' }}>
            Regain access to your campus passes.
          </h2>
        </div>
        <AuthScene3D />
        <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-label)' }}>
          Reset links expire automatically after 30 minutes.
        </p>
      </section>

      <section className="auth-form-panel">
        <div className="auth-form-card">
          <Link to="/login" className="btn btn-sm btn-ghost" style={{ marginBottom: 18 }}>
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Back to sign in</span>
          </Link>

          <h1 style={{ fontSize: 'var(--text-h2)', fontWeight: 800, marginBottom: 6 }}>
            Forgot password
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-label)', marginBottom: 20 }}>
            Enter your university email and we will simulate sending a reset link.
          </p>

          {error && (
            <div className="alert-banner alert-banner--error" role="alert" style={{ marginBottom: 16 }}>
              <AlertTriangle size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          {sentInfo ? (
            <div className="alert-banner alert-banner--success">
              <CheckCircle2 size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
              <div>
                <strong>Reset link queued</strong>
                <p style={{ marginTop: 4 }}>{sentInfo}</p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="stack-v" style={{ gap: 16 }}>
              <FormInput
                label="Campus Email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@students.iba-suk.edu.pk"
              />
              <button type="submit" className="btn btn-lg btn-primary" disabled={loading}>
                <Mail size={18} aria-hidden="true" />
                <span>{loading ? 'Sending...' : 'Send reset link'}</span>
              </button>
            </form>
          )}
        </div>
      </section>
    </main>
  );
}
