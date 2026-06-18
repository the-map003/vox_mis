'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { ArrowLeft, Check, ChevronDown, Lightbulb, ScrollText } from 'lucide-react';
import { toast } from 'sonner';
import { ChoirSuggestionType, type ChoirSuggestion } from '@vox/shared';
import { listSuggestions, submitSuggestion } from '@/services/suggestions.service';
import { getApiErrorMessage } from '@/lib/apiErrors';
import { formatDateTime } from '@/lib/formatters';
import { suggestCopy as t } from '@/lib/suggestCopy';
import { cn } from '@/lib/utils';

function BilingualText({
  en,
  rw,
  className,
  rwClassName = 'text-slate-500 dark:text-slate-400',
}: {
  en: string;
  rw: string;
  className?: string;
  rwClassName?: string;
}) {
  return (
    <span className={className}>
      <span className="block">{en}</span>
      <span className={cn('block text-[0.92em] mt-0.5', rwClassName)}>{rw}</span>
    </span>
  );
}

function DescriptionText({ text }: { text: { en: string; rw?: string } }) {
  if (text.rw) {
    return <BilingualText en={text.en} rw={text.rw} />;
  }
  return <span>{text.en}</span>;
}

const TYPE_OPTIONS = [
  {
    value: ChoirSuggestionType.SUGGESTION,
    label: t.suggestion.label,
    description: t.suggestion.description,
    icon: Lightbulb,
  },
  {
    value: ChoirSuggestionType.RULE,
    label: t.rule.label,
    description: t.rule.description,
    icon: ScrollText,
  },
] as const;

type SubmissionFilter = 'ALL' | ChoirSuggestionType;

const FILTER_OPTIONS: Array<{
  value: SubmissionFilter;
  label: { en: string; rw: string };
}> = [
  { value: 'ALL', label: t.filter.all },
  { value: ChoirSuggestionType.SUGGESTION, label: t.filter.suggestions },
  { value: ChoirSuggestionType.RULE, label: t.filter.rules },
];

function TypeBadge({ type }: { type: ChoirSuggestionType }) {
  const isRule = type === ChoirSuggestionType.RULE;
  return (
    <span
      className={cn(
        'inline-flex flex-col rounded-lg px-2.5 py-1 text-xs font-medium shrink-0',
        isRule
          ? 'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300'
          : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
      )}
    >
      <span>{isRule ? t.table.rule.en : t.table.suggestion.en}</span>
      <span className="font-normal opacity-80">{isRule ? t.table.rule.rw : t.table.suggestion.rw}</span>
    </span>
  );
}

function SuggestionCard({ item, index }: { item: ChoirSuggestion; index: number }) {
  return (
    <article className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-sm active:scale-[0.99] transition-transform touch-manipulation">
      <div className="flex items-start gap-3 mb-2">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-500">
          {index}
        </span>
        <div className="min-w-0 flex-1 flex items-start justify-between gap-3">
          <TypeBadge type={item.type} />
          <time className="text-xs text-slate-400 shrink-0 pt-0.5">{formatDateTime(item.createdAt)}</time>
        </div>
      </div>
      <p className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
        {item.content}
      </p>
    </article>
  );
}

function SubmissionSkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2, 3].map((i) => (
        <div key={i} className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 animate-pulse">
          <div className="flex justify-between gap-3 mb-3">
            <div className="h-10 w-24 rounded-lg bg-slate-200 dark:bg-slate-700" />
            <div className="h-4 w-20 rounded bg-slate-200 dark:bg-slate-700" />
          </div>
          <div className="space-y-2">
            <div className="h-3 w-full rounded bg-slate-200 dark:bg-slate-700" />
            <div className="h-3 w-4/5 rounded bg-slate-200 dark:bg-slate-700" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function SuggestPage() {
  const queryClient = useQueryClient();
  const submissionsRef = useRef<HTMLElement>(null);
  const [type, setType] = useState<ChoirSuggestionType>(ChoirSuggestionType.SUGGESTION);
  const [content, setContent] = useState('');
  const [submissionFilter, setSubmissionFilter] = useState<SubmissionFilter>('ALL');

  const { data, isLoading } = useQuery({
    queryKey: ['suggestions'],
    queryFn: () => listSuggestions(),
  });

  const mutation = useMutation({
    mutationFn: () => submitSuggestion(type, content.trim()),
    onSuccess: () => {
      setContent('');
      toast.success(`${t.toast.success.en} / ${t.toast.success.rw}`);
      void queryClient.invalidateQueries({ queryKey: ['suggestions'] });
      submissionsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, `${t.toast.error.en} / ${t.toast.error.rw}`));
    },
  });

  function handleSubmit() {
    if (content.trim().length < 10) {
      toast.error(`${t.toast.minLength.en} / ${t.toast.minLength.rw}`);
      return;
    }
    mutation.mutate();
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    handleSubmit();
  }

  const suggestions = data?.data ?? [];
  const filteredSuggestions = suggestions.filter((item) =>
    submissionFilter === 'ALL' ? true : item.type === submissionFilter,
  );

  function scrollToSubmissions() {
    submissionsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const canSubmit = content.trim().length >= 10 && !mutation.isPending;

  function SubmitButton({ className }: { className?: string }) {
    return (
      <button
        type="button"
        disabled={!canSubmit}
        onClick={handleSubmit}
        className={cn(
          'w-full rounded-xl bg-[var(--accent-400)] px-4 py-3.5 sm:py-2.5 text-sm font-semibold text-white transition-all touch-manipulation',
          'hover:bg-[var(--accent-300)] active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100',
          'shadow-lg shadow-[var(--accent-400)]/20 sm:shadow-none',
          className,
        )}
      >
        {mutation.isPending ? (
          <BilingualText en={t.submitting.en} rw={t.submitting.rw} rwClassName="text-white/85 font-normal" />
        ) : (
          <BilingualText en={t.submit.en} rw={t.submit.rw} rwClassName="text-white/85 font-normal" />
        )}
      </button>
    );
  }

  const inputCls =
    'w-full rounded-xl border bg-transparent px-4 py-3 text-base sm:text-sm outline-none transition-colors focus:ring-2 focus:ring-[var(--accent-400)]/40 border-[var(--border)]';

  return (
    <main className="min-h-screen bg-[var(--bg)] pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:pb-12">
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]/95 backdrop-blur-md sm:static sm:border-0 sm:bg-transparent sm:backdrop-blur-none">
        <div className="mx-auto max-w-4xl px-4 py-3 sm:px-6 sm:py-0 sm:pt-12">
          <div className="flex items-center gap-3 sm:hidden">
            <Link
              href="/login"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--accent-500)] active:scale-95 transition-transform touch-manipulation"
              aria-label={t.backToLogin.en}
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div className="min-w-0 flex-1">
              <p className="font-display text-lg leading-tight truncate">{t.title.en}</p>
              <p className="text-xs text-slate-500 truncate">{t.title.rw}</p>
            </div>
            <div className="h-10 w-10 shrink-0 rounded-xl bg-[var(--accent-400)]/10 border border-[var(--border)] flex items-center justify-center overflow-hidden">
              <Image
                src="/assets/images/logo.png"
                alt="Vox Amoris"
                width={40}
                height={40}
                className="h-8 w-8 object-contain"
              />
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-4 pt-4 sm:px-6 sm:pt-0">
        <div className="mb-6 sm:mb-8 text-center hidden sm:block">
          <div className="inline-flex h-14 w-14 rounded-xl bg-[var(--accent-400)]/10 border border-[var(--border)] items-center justify-center overflow-hidden mb-3">
            <Image
              src="/assets/images/logo.png"
              alt="Vox Amoris"
              width={56}
              height={56}
              className="h-10 w-10 object-contain"
            />
          </div>
          <h1 className="font-display text-3xl sm:text-4xl">
            <BilingualText
              en={t.title.en}
              rw={t.title.rw}
              rwClassName="text-slate-500 dark:text-slate-400 font-body text-xl sm:text-2xl font-normal"
            />
          </h1>
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400 max-w-2xl mx-auto">
            {t.subtitle.en}
          </p>
          <Link
            href="/login"
            className="mt-4 inline-flex items-center gap-1 text-sm text-[var(--accent-500)] hover:underline"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <BilingualText
              en={t.backToLogin.en}
              rw={t.backToLogin.rw}
              className="text-left"
              rwClassName="text-[var(--accent-500)]/80"
            />
          </Link>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 sm:p-6 shadow-sm"
        >
          <form className="space-y-5 sm:space-y-6" onSubmit={onSubmit}>
            <fieldset>
              <div className="flex items-start justify-between gap-2 sm:gap-3 mb-3">
                <legend className="text-sm sm:text-base font-medium text-slate-700 dark:text-slate-300 min-w-0 flex-1">
                  <BilingualText
                    en={t.whatToSubmit.en}
                    rw={t.whatToSubmit.rw}
                    rwClassName="text-slate-500 dark:text-slate-400 font-normal"
                  />
                </legend>
                <button
                  type="button"
                  onClick={scrollToSubmissions}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1 rounded-xl border border-[var(--accent-400)]/40',
                    'bg-[var(--accent-400)]/5 px-2.5 py-2 sm:px-3 text-[11px] sm:text-xs font-medium text-[var(--accent-500)]',
                    'transition-all touch-manipulation hover:bg-[var(--accent-400)]/10 active:scale-[0.97]',
                  )}
                >
                  <BilingualText
                    en={t.seeOthers.en}
                    rw={t.seeOthers.rw}
                    rwClassName="text-[var(--accent-500)]/75 font-normal"
                  />
                  <ChevronDown className="h-4 w-4 shrink-0" />
                </button>
              </div>

              {/* Mobile: compact segmented control */}
              <div className="grid grid-cols-2 gap-2 sm:hidden">
                {TYPE_OPTIONS.map((option) => {
                  const Icon = option.icon;
                  const selected = type === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setType(option.value)}
                      className={cn(
                        'relative flex min-h-[4.5rem] flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-3 text-center transition-all touch-manipulation active:scale-[0.97]',
                        selected
                          ? 'border-[var(--accent-400)] bg-[var(--accent-400)]/10 shadow-sm'
                          : 'border-[var(--border)] bg-[var(--bg)]',
                      )}
                    >
                      {selected && (
                        <span className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent-400)] text-white">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                      <Icon className={cn('h-5 w-5', selected ? 'text-[var(--accent-500)]' : 'text-slate-400')} />
                      <span className="text-xs font-semibold leading-tight">
                        <BilingualText
                          en={option.label.en}
                          rw={option.label.rw}
                          rwClassName="text-[0.85em] font-normal text-slate-500"
                        />
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Desktop: detailed cards */}
              <div className="hidden sm:grid sm:grid-cols-2 gap-3">
                {TYPE_OPTIONS.map((option) => {
                  const Icon = option.icon;
                  const selected = type === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setType(option.value)}
                      className={cn(
                        'rounded-xl border p-4 text-left transition-colors hover:border-[var(--accent-400)]/50',
                        selected
                          ? 'border-[var(--accent-400)] bg-[var(--accent-400)]/10'
                          : 'border-[var(--border)]',
                      )}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <Icon className="h-4 w-4 text-[var(--accent-500)] shrink-0" />
                        <span className="font-medium text-sm">
                          <BilingualText
                            en={option.label.en}
                            rw={option.label.rw}
                            rwClassName="text-slate-500 dark:text-slate-400 font-normal"
                          />
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        <DescriptionText text={option.description} />
                      </p>
                    </button>
                  );
                })}
              </div>

              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400 sm:hidden leading-relaxed">
                <DescriptionText text={TYPE_OPTIONS.find((o) => o.value === type)!.description} />
              </p>
            </fieldset>

            <label className="block">
              <span className="text-sm sm:text-base font-medium text-slate-700 dark:text-slate-300">
                <BilingualText
                  en={type === ChoirSuggestionType.RULE ? t.yourRule.en : t.yourSuggestion.en}
                  rw={type === ChoirSuggestionType.RULE ? t.yourRule.rw : t.yourSuggestion.rw}
                  rwClassName="text-slate-500 dark:text-slate-400 font-normal"
                />
              </span>
              <textarea
                className={cn(inputCls, 'mt-2 min-h-[160px] sm:min-h-[140px] resize-y')}
                placeholder={`${type === ChoirSuggestionType.RULE ? t.placeholderRule.en : t.placeholderSuggestion.en}\n${type === ChoirSuggestionType.RULE ? t.placeholderRule.rw : t.placeholderSuggestion.rw}`}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                maxLength={2000}
                enterKeyHint="done"
              />
              <div className="mt-1.5 flex items-center justify-between text-xs text-slate-400">
                <span className={cn(content.trim().length > 0 && content.trim().length < 10 && 'text-amber-500')}>
                  {content.trim().length > 0 && content.trim().length < 10
                    ? `Need ${10 - content.trim().length} more · Andika byibuze ${10 - content.trim().length}`
                    : '\u00A0'}
                </span>
                <span>{content.length}/2000</span>
              </div>
            </label>

            <div className="hidden sm:block">
              <SubmitButton />
            </div>
          </form>
        </motion.div>

        <section ref={submissionsRef} className="mt-8 sm:mt-10 scroll-mt-20">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-4">
            <h2 className="font-display text-xl sm:text-2xl">
              <BilingualText
                en={t.communitySubmissions.en}
                rw={t.communitySubmissions.rw}
                rwClassName="text-slate-500 dark:text-slate-400 font-body text-base sm:text-lg font-normal"
              />
            </h2>

            {!isLoading && suggestions.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {FILTER_OPTIONS.map((option) => {
                  const active = submissionFilter === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setSubmissionFilter(option.value)}
                      className={cn(
                        'rounded-full border px-3 py-1.5 text-xs font-medium transition-all touch-manipulation active:scale-[0.97]',
                        active
                          ? 'border-[var(--accent-400)] bg-[var(--accent-400)] text-white'
                          : 'border-[var(--border)] bg-[var(--card)] text-slate-600 dark:text-slate-300 hover:border-[var(--accent-400)]/50',
                      )}
                    >
                      <BilingualText
                        en={option.label.en}
                        rw={option.label.rw}
                        rwClassName={cn('font-normal', active ? 'text-white/85' : 'text-slate-500')}
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {isLoading ? (
            <SubmissionSkeleton />
          ) : suggestions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--card)] p-8 text-center text-sm text-slate-500">
              <Lightbulb className="h-8 w-8 mx-auto mb-3 text-slate-300" />
              <BilingualText en={t.empty.en} rw={t.empty.rw} />
            </div>
          ) : filteredSuggestions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--card)] p-8 text-center text-sm text-slate-500">
              <BilingualText en={t.emptyFilter.en} rw={t.emptyFilter.rw} />
            </div>
          ) : (
            <>
              <div className="space-y-3 sm:hidden">
                {filteredSuggestions.map((item, index) => (
                  <SuggestionCard key={item.id} item={item} index={index + 1} />
                ))}
              </div>

              <div className="hidden sm:block rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border)] bg-slate-50/80 dark:bg-slate-900/40">
                        <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300 w-12">
                          <BilingualText
                            en={t.table.number.en}
                            rw={t.table.number.rw}
                            rwClassName="font-normal text-slate-500"
                          />
                        </th>
                        <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300 w-36">
                          <BilingualText
                            en={t.table.type.en}
                            rw={t.table.type.rw}
                            rwClassName="font-normal text-slate-500"
                          />
                        </th>
                        <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">
                          <BilingualText
                            en={t.table.submission.en}
                            rw={t.table.submission.rw}
                            rwClassName="font-normal text-slate-500"
                          />
                        </th>
                        <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300 w-40">
                          <BilingualText
                            en={t.table.submitted.en}
                            rw={t.table.submitted.rw}
                            rwClassName="font-normal text-slate-500"
                          />
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredSuggestions.map((item, index) => (
                        <tr
                          key={item.id}
                          className="border-b border-[var(--border)] last:border-0 align-top"
                        >
                          <td className="px-4 py-3 text-slate-500 font-medium tabular-nums">{index + 1}</td>
                          <td className="px-4 py-3">
                            <TypeBadge type={item.type} />
                          </td>
                          <td className="px-4 py-3 text-slate-700 dark:text-slate-200 whitespace-pre-wrap">
                            {item.content}
                          </td>
                          <td className="px-4 py-3 text-slate-500">{formatDateTime(item.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      {/* Mobile sticky submit bar */}
      <div className="fixed bottom-0 inset-x-0 z-30 border-t border-[var(--border)] bg-[var(--card)]/95 backdrop-blur-md p-4 safe-area-bottom sm:hidden">
        <SubmitButton />
      </div>
    </main>
  );
}
