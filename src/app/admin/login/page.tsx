'use client';

import { FormEvent, Suspense, useState } from 'react';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, LockKeyhole, LogIn } from 'lucide-react';

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<main className="admin-auth-shell"><div className="admin-auth-card" role="status">Loading sign-in…</div></main>}>
      <AdminLoginForm />
    </Suspense>
  );
}

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const queryError = searchParams.get('error') === 'not-approved'
    ? 'Sign-in succeeded, but this account is not approved for the admin dashboard.'
    : '';
  const displayedError = error || queryError;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 15000);
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, password }),
        signal: controller.signal,
      });
      window.clearTimeout(timeout);
      const result = await response.json() as { error?: string };
      if (!response.ok) {
        setError(result.error || 'The email or password is incorrect.');
        setIsLoading(false);
        return;
      }
      router.replace('/admin');
      router.refresh();
    } catch (error) {
      setError(error instanceof DOMException && error.name === 'AbortError'
        ? 'The login request timed out. Check your connection and try again.'
        : 'Unable to reach the authentication service. Check your connection and try again.');
      setIsLoading(false);
    }
  }

  return (
    <main className="admin-auth-shell">
      <div className="admin-auth-card">
        <div className="admin-auth-brand">
          <Image src="/logo-Photoroom.png" alt="Jamia Suffa International Academy" width={150} height={56} priority />
          <span>Content administration</span>
        </div>
        <div className="admin-auth-heading">
          <div>
            <p className="admin-eyebrow"><LockKeyhole size={15} aria-hidden="true" /> Restricted access</p>
            <h1>Sign in to the dashboard</h1>
            <p>Manage content and enquiries securely.</p>
          </div>
        </div>
        <form className="admin-form" onSubmit={handleSubmit}>
          <label>
            Email address
            <input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </label>
          <label>
            Password
            <span className="admin-password-field">
              <input type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
              <button className="admin-password-toggle" type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </span>
          </label>
          {displayedError && <p className="admin-form-error" role="alert">{displayedError}</p>}
          <button className="admin-primary-button" type="submit" disabled={isLoading}>
            {isLoading ? 'Signing in...' : 'Sign in'}
            <LogIn size={17} />
          </button>
        </form>
        <p className="admin-auth-note">Only academy-approved administrators can access this area.</p>
      </div>
    </main>
  );
}
