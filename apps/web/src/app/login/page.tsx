'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Music2 } from 'lucide-react';
import { login } from '@/services/auth.service';
import { getRememberPreference } from '@/services/sessionRefresh';
import { useAuthStore } from '@/store/authStore';
import { getApiErrorMessage } from '@/lib/apiErrors';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

function isSafeNext(next: string | null): next is string {
  return Boolean(next && next.startsWith('/') && !next.startsWith('//'));
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginPageInner />
    </Suspense>
  );
}

function LoginPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const setSession = useAuthStore((s) => s.setSession);
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(() =>
    typeof window !== 'undefined' ? getRememberPreference() : false,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const nextParam = searchParams.get('next');
  const target = isSafeNext(nextParam) ? nextParam : '/dashboard';

  useEffect(() => {
    if (hydrated && user) {
      router.replace(target);
    }
  }, [hydrated, user, target, router]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!email || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setLoading(true);
    const normalizedEmail = email.trim().toLowerCase();
    try {
      const res = await login({ email: normalizedEmail, password, rememberMe: remember });
      if (!res.success) throw new Error(res.message);
      setSession(res.data.accessToken, res.data.user, remember);
      toast.success('Welcome back');
      router.push(target);
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Login failed');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  const inputCls = 'w-full rounded-lg border bg-transparent px-3 py-2.5 text-sm outline-none transition-colors focus:ring-2 focus:ring-[var(--accent-400)]/40';

  return (
    <main className="min-h-screen grid grid-cols-1 lg:grid-cols-[55%_45%]">
      {/* Left Panel */}
      <section className="hidden lg:flex relative bg-[var(--primary-900)] text-white p-12 overflow-hidden items-end">
        <div className="absolute inset-0 opacity-20 [background:radial-gradient(circle_at_20%_10%,rgba(245,158,11,.35),transparent_45%),radial-gradient(circle_at_80%_40%,rgba(96,165,250,.25),transparent_45%),radial-gradient(circle_at_40%_90%,rgba(139,92,246,.18),transparent_45%)]" />

        {/* Floating music notes */}
        {[...Array(5)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute text-white/10"
            initial={{ y: '110vh', x: `${15 + i * 18}%`, rotate: 0 }}
            animate={{ y: '-10vh', rotate: 360 }}
            transition={{ duration: 12 + i * 3, repeat: Infinity, ease: 'linear', delay: i * 2.5 }}
          >
            <Music2 className="h-8 w-8" />
          </motion.div>
        ))}

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="relative z-10 max-w-xl"
        >
          <div className="h-16 w-16 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center overflow-hidden mb-8">
            <Image
              src="/assets/images/logo.png"
              alt="Vox Amoris"
              width={64}
              height={64}
              priority
              className="h-12 w-12 object-contain"
            />
          </div>
          <h1 className="font-display text-[56px] leading-[1.1] tracking-tight">Vox Amoris</h1>
          <p className="mt-3 text-white/80 text-lg italic">
            Praising God through the gift of music.
          </p>
          <p className="mt-8 text-sm text-white/60 leading-relaxed max-w-md">
            Sign in to manage members, attendance, finance, events, reports, and communications for your choir.
          </p>
        </motion.div>
      </section>

      {/* Right Panel */}
      <section className="flex items-center justify-center p-6 bg-[var(--bg)]">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="w-full max-w-md"
        >
          {/* Mobile logo */}
          <div className="lg:hidden text-center mb-8">
            <div className="inline-flex h-14 w-14 rounded-xl bg-[var(--accent-400)]/10 border border-[var(--border)] items-center justify-center overflow-hidden mb-3">
              <Image
                src="/assets/images/logo.png"
                alt="Vox Amoris"
                width={56}
                height={56}
                className="h-10 w-10 object-contain"
              />
            </div>
            <h2 className="font-display text-2xl">Vox Amoris</h2>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm">
            <h2 className="font-display text-3xl">Welcome back</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Sign in to your account.</p>

            {error && (
              <div className="mt-4 rounded-lg bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-900/30 px-3 py-2 text-sm text-red-600 dark:text-red-400">
                {error}
              </div>
            )}

            <form className="mt-6 space-y-4" onSubmit={onSubmit}>
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Email</span>
                <input
                  className={cn(inputCls, 'border-[var(--border)]', error && !email && 'border-red-400')}
                  type="email"
                  placeholder="admin@voxamoris.rw"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Password</span>
                <div className="relative">
                  <input
                    className={cn(inputCls, 'border-[var(--border)] pr-10', error && !password && 'border-red-400')}
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </label>

              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="rounded"
                  />
                  Keep me signed in for 30 days
                </label>
                <Link href="/forgot-password" className="text-sm text-[var(--accent-500)] hover:underline">
                  Forgot password?
                </Link>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[var(--accent-400)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-300)] transition-colors disabled:opacity-50"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="h-4 w-4 border-2 border-[var(--primary-950)]/20 border-t-[var(--primary-950)] rounded-full animate-spin" />
                    Signing in…
                  </span>
                ) : (
                  'Sign in'
                )}
              </button>
            </form>
          </div>
        </motion.div>
      </section>
    </main>
  );
}
