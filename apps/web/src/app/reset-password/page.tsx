'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { CheckCircle2, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { api } from '@/services/api';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token, newPassword: password });
      setDone(true);
      toast.success('Password reset successfully');
    } catch {
      setError('Invalid or expired reset link.');
    } finally {
      setLoading(false);
    }
  }

  const inputCls = 'mt-1 w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40';

  if (done) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-4">
        <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto mb-3" />
        <h2 className="font-display text-2xl mb-2">Password Reset</h2>
        <p className="text-sm text-slate-500 mb-6">Your password has been reset successfully.</p>
        <Link href="/login" className="rounded-lg bg-[var(--accent-400)] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-300)]">
          Sign in
        </Link>
      </motion.div>
    );
  }

  return (
    <>
      <h2 className="font-display text-2xl">Reset password</h2>
      <p className="mt-1 text-sm text-slate-500">Enter your new password.</p>
      {error && (
        <div className="mt-3 rounded-lg bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-900/30 px-3 py-2 text-sm text-red-600">{error}</div>
      )}
      <form className="mt-6 space-y-4" onSubmit={onSubmit}>
        <label className="block">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-400">New password</span>
          <div className="relative">
            <input type={showPw ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} className={cn(inputCls, 'pr-10')} />
            <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
              {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </label>
        <label className="block">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Confirm password</span>
          <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={inputCls} />
        </label>
        <button type="submit" disabled={loading} className="w-full rounded-lg bg-[var(--accent-400)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-300)] disabled:opacity-50">
          {loading ? 'Resetting…' : 'Reset Password'}
        </button>
      </form>
      <div className="mt-4 text-center">
        <Link href="/login" className="text-sm text-[var(--accent-500)] hover:underline flex items-center justify-center gap-1">
          <ArrowLeft className="h-4 w-4" /> Back to login
        </Link>
      </div>
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-[var(--bg)] p-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <div className="text-center mb-6">
          <div className="inline-flex h-14 w-14 rounded-xl bg-[var(--accent-400)]/10 border border-[var(--border)] items-center justify-center overflow-hidden mb-3">
            <Image
              src="/assets/images/logo.png"
              alt="Vox Amoris"
              width={56}
              height={56}
              className="h-10 w-10 object-contain"
            />
          </div>
          <h1 className="font-display text-2xl">Vox Amoris</h1>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm">
          <Suspense fallback={<div className="py-8 text-center text-sm text-slate-400">Loading…</div>}>
            <ResetPasswordForm />
          </Suspense>
        </div>
      </motion.div>
    </main>
  );
}
