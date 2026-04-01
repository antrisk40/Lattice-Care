import { useState } from 'react';
import { gqlRequest } from '../../lib/api';
import { FieldError } from '../ui/FieldError';

export function Login({ onLogin }) {
  const [email, setEmail] = useState('doctor1@lattice.care');
  const [password, setPassword] = useState('Admin@123');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  const handle = async e => {
    e.preventDefault();
    setLoading(true); setErr('');
    try {
      const data = await gqlRequest(
        `mutation Login($email:String!,$password:String!){
          login(email:$email,password:$password){
            accessToken user{id email role ward isActive}
          }
        }`,
        { email, password }
      );
      onLogin(data.login);
    } catch (err) {
      setErr(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-light to-gray-light">
      <div className="bg-surface border border-border rounded-xl p-10 w-full max-w-md shadow-lg text-center">
        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-1">
          <div className="w-9 h-9 bg-primary text-white rounded-lg flex items-center justify-center text-xl font-bold">+</div>
          <h1 className="text-2xl font-bold text-text">Lattice<span className="text-primary">Care</span></h1>
        </div>
        <p className="text-muted text-sm mb-8">Clinical real-time backend portal</p>

        <form onSubmit={handle} className="flex flex-col gap-4 text-left">
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="Email address"
            className="w-full p-3 border border-border rounded-lg text-sm bg-gray-light focus:bg-surface focus:border-primary focus:outline-none transition-colors"
            required
            autoComplete="username"
          />
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full p-3 border border-border rounded-lg text-sm bg-gray-light focus:bg-surface focus:border-primary focus:outline-none transition-colors"
            required
            autoComplete="current-password"
          />
          <FieldError msg={err} />
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-primary text-white rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        {/* Demo credentials */}
        <div className="mt-8 pt-6 border-t border-border text-left flex flex-col gap-1.5">
          <p className="text-xs font-bold uppercase tracking-widest text-muted">Demo accounts</p>
          <code className="text-xs text-text">doctor1@lattice.care</code>
          <code className="text-xs text-text">nurse1@lattice.care · ICU_A</code>
          <code className="text-xs text-text">admin@lattice.care · SYSTEM</code>
          <small className="text-xs text-muted">password: <code className="text-xs">Admin@123</code></small>
        </div>
      </div>
    </div>
  );
}
