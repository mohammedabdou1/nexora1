'use client';

import { useState } from 'react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/v1/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'فشل تسجيل الدخول');
        return;
      }
      window.location.href = '/';
    } catch {
      setError('تعذر الاتصال بالخادم');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 space-y-5 shadow-xl"
      >
        <div className="text-center">
          <div className="text-3xl font-extrabold text-blue-600">Nexora ERP</div>
          <p className="text-xs text-slate-500 mt-1">تسجيل الدخول إلى المنصة</p>
        </div>

        {error && <div className="p-2.5 rounded-xl bg-rose-500/10 text-rose-500 text-xs font-bold">{error}</div>}

        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-bold mb-1">البريد الإلكتروني</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className="w-full rounded-xl px-3 py-2.5 bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700 font-mono"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">كلمة المرور</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl px-3 py-2.5 bg-slate-100 dark:bg-navy-950 border border-slate-300 dark:border-slate-700"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold text-sm"
        >
          {loading ? 'جاري تسجيل الدخول...' : 'دخول إلى المنصة'}
        </button>
      </form>
    </main>
  );
}
