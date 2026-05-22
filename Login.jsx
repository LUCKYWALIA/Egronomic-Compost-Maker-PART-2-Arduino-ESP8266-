import { useState } from 'react';
import { Activity, Gauge, Leaf, LogIn, ShieldCheck, UserPlus, Wifi } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

export default function Login() {
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', deviceId: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const update = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const payload = mode === 'login'
        ? { email: form.email, password: form.password }
        : form;
      const { data } = await api.post(endpoint, payload);

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      navigate(data.user.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="hero-bg min-h-screen px-4 py-8">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-7xl items-center">
        <div className="grid w-full gap-8 lg:grid-cols-[1fr_430px] lg:items-center">
          <section className="text-white">
            <div className="inline-flex h-14 w-14 items-center justify-center rounded-lg bg-white/15 ring-1 ring-white/25 backdrop-blur">
              <Leaf className="h-7 w-7" />
            </div>
            <h1 className="mt-6 max-w-2xl text-4xl font-bold leading-tight md:text-6xl">
              Soil Monitor
            </h1>
            <p className="mt-4 max-w-2xl text-lg leading-8 text-white/82">
              Live NPK intelligence, crop suitability, recovery plans, and fertilizer guidance from connected soil samples.
            </p>

            <div className="mt-8 grid max-w-3xl gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-white/18 bg-white/12 p-4 backdrop-blur">
                <Wifi className="h-5 w-5 text-mint" />
                <p className="mt-3 text-2xl font-bold">5 sec</p>
                <p className="text-sm text-white/70">ESP ingest cycle</p>
              </div>
              <div className="rounded-lg border border-white/18 bg-white/12 p-4 backdrop-blur">
                <Gauge className="h-5 w-5 text-[#f5dfc6]" />
                <p className="mt-3 text-2xl font-bold">100</p>
                <p className="text-sm text-white/70">soil health score</p>
              </div>
              <div className="rounded-lg border border-white/18 bg-white/12 p-4 backdrop-blur">
                <Activity className="h-5 w-5 text-skysoft" />
                <p className="mt-3 text-2xl font-bold">10</p>
                <p className="text-sm text-white/70">reading trend line</p>
              </div>
            </div>
          </section>

          <section className="card-surface rounded-lg p-6">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-mint text-forest">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-stone-950">{mode === 'login' ? 'Welcome back' : 'Connect a device'}</h2>
                <p className="text-sm text-stone-500">Role-based secure access</p>
              </div>
            </div>

            <div className="flex rounded-lg bg-stone-100 p-1">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`flex-1 rounded-md px-3 py-2 text-sm font-semibold transition ${mode === 'login' ? 'bg-white text-stone-950 shadow-sm' : 'text-stone-600 hover:text-stone-950'}`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`flex-1 rounded-md px-3 py-2 text-sm font-semibold transition ${mode === 'register' ? 'bg-white text-stone-950 shadow-sm' : 'text-stone-600 hover:text-stone-950'}`}
              >
                Register
              </button>
            </div>

            <form className="mt-6 space-y-4" onSubmit={submit}>
              {mode === 'register' && (
                <label className="block">
                  <span className="text-sm font-medium text-stone-700">Name</span>
                  <input className="field mt-1 w-full rounded-md px-3 py-2" name="name" value={form.name} onChange={update} required />
                </label>
              )}
              <label className="block">
                <span className="text-sm font-medium text-stone-700">Email</span>
                <input className="field mt-1 w-full rounded-md px-3 py-2" type="email" name="email" value={form.email} onChange={update} required />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-stone-700">Password</span>
                <input className="field mt-1 w-full rounded-md px-3 py-2" type="password" name="password" value={form.password} onChange={update} required />
              </label>
              {mode === 'register' && (
                <label className="block">
                  <span className="text-sm font-medium text-stone-700">Device / sample ID</span>
                  <input className="field mt-1 w-full rounded-md px-3 py-2" name="deviceId" value={form.deviceId} onChange={update} required />
                </label>
              )}
              {error && <p className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
              <button className="primary-button inline-flex w-full items-center justify-center gap-2 rounded-md px-4 py-2.5 font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-70" disabled={loading}>
                {mode === 'login' ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                {loading ? 'Please wait...' : mode === 'login' ? 'Login' : 'Create account'}
              </button>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}
