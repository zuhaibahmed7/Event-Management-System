import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, UserPlus } from 'lucide-react';
import { BRAND, USER_ROLES } from '../../config/brand.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { AuthScene3D } from '../../components/backgrounds/AuthScene3D.jsx';
import { FormInput, SelectField } from '../../components/ui/FormControls.jsx';

export default function Signup() {
  const { signup, loading } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [role, setRole] = useState(USER_ROLES.ATTENDEE);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('');
  const [organization, setOrganization] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await signup({
        name,
        email,
        password,
        role,
        department,
        organization: role === USER_ROLES.ORGANIZER ? organization : department,
      });
      showToast({
        title:
          role === USER_ROLES.ORGANIZER
            ? 'Organizer application submitted'
            : 'Account created',
        description:
          role === USER_ROLES.ORGANIZER
            ? 'An administrator will review your society access shortly.'
            : `Welcome to ${BRAND.name}, ${res.user.name}.`,
        emailSimulated: res.emailSimulated,
        type: 'success',
      });
      navigate(role === USER_ROLES.ORGANIZER ? '/organizer' : '/attendee', { replace: true });
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <main className="auth-split">
      <section className="auth-art-panel" aria-hidden="true">
        <div>
          <p style={{ color: 'var(--accent-highlight)', fontWeight: 700, marginBottom: 8 }}>
            Join {BRAND.name}
          </p>
          <h2 style={{ fontSize: 'var(--text-h1)', fontWeight: 800, maxWidth: '16ch' }}>
            Register as a student or society organizer.
          </h2>
        </div>
        <AuthScene3D />
        <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-label)', maxWidth: '42ch' }}>
          Organizer accounts require administrator verification before publishing public campus events.
        </p>
      </section>

      <section className="auth-form-panel">
        <div className="auth-form-card">
          <div style={{ marginBottom: 20 }}>
            <h1 style={{ fontSize: 'var(--text-h2)', fontWeight: 800 }}>Create account</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-label)', marginTop: 4 }}>
              Choose Attendee to register for events, or Organizer to host them.
            </p>
          </div>

          {error && (
            <div className="alert-banner alert-banner--error" role="alert" style={{ marginBottom: 16 }}>
              <AlertTriangle size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="stack-v" style={{ gap: 14 }}>
            <SelectField
              label="Account Role"
              required
              value={role}
              onChange={(e) => setRole(e.target.value)}
              options={[
                { value: USER_ROLES.ATTENDEE, label: 'Attendee (Student / Staff)' },
                { value: USER_ROLES.ORGANIZER, label: 'Organizer (Society / Department)' },
              ]}
            />

            <FormInput
              label="Full Name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Tariq Mehmood"
            />

            <FormInput
              label="Campus Email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tariq.mehmood@students.iba-suk.edu.pk"
            />

            <FormInput
              label="Department / Program"
              required
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="e.g. BS Computer Science"
            />

            {role === USER_ROLES.ORGANIZER && (
              <FormInput
                label="Society or Department Name"
                required
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder="e.g. SIBAU Innovation & Civic Society"
                hint="Shown as the event host once approved by an administrator."
              />
            )}

            <FormInput
              label="Password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
            />

            <button type="submit" className="btn btn-lg btn-primary" disabled={loading}>
              <UserPlus size={18} aria-hidden="true" />
              <span>{loading ? 'Creating account...' : 'Create account'}</span>
            </button>
          </form>

          <p
            style={{
              marginTop: 18,
              textAlign: 'center',
              fontSize: 'var(--text-label)',
              color: 'var(--text-secondary)',
            }}
          >
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--accent-highlight)', fontWeight: 700 }}>
              Sign in
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
