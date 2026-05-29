'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { api } from '@/services/api';
import { toast } from 'sonner';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email });
      setSent(true);
    } catch {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-[var(--bg)] p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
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
          {sent ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-4">
              <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto mb-3" />
              <h2 className="font-display text-2xl mb-2">Check your email</h2>
              <p className="text-sm text-slate-500">
                If an account exists for {email}, we sent a password reset link.
              </p>
              <Link href="/login" className="mt-6 inline-flex items-center gap-1 text-sm text-[var(--accent-500)] hover:underline">
                <ArrowLeft className="h-4 w-4" /> Back to login
              </Link>
            </motion.div>
          ) : (
            <>
              <h2 className="font-display text-2xl">Forgot password?</h2>
              <p className="mt-1 text-sm text-slate-500">Enter your email to receive a reset link.</p>
              <form className="mt-6 space-y-4" onSubmit={onSubmit}>
                <label className="block">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Email</span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="your@email.com"
                    className="mt-1 w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--accent-400)]/40"
                  />
                </label>
                <button
                  type="submit"
                  disabled={loading || !email}
                  className="w-full rounded-lg bg-[var(--accent-400)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-300)] disabled:opacity-50"
                >
                  {loading ? 'Sending…' : 'Send Reset Link'}
                </button>
              </form>
              <div className="mt-4 text-center">
                <Link href="/login" className="text-sm text-[var(--accent-500)] hover:underline flex items-center justify-center gap-1">
                  <ArrowLeft className="h-4 w-4" /> Back to login
                </Link>
              </div>
            </>
          )}
        </div>
      </motion.div>
    </main>
  );
}
