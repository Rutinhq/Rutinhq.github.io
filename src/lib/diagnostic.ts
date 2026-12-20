import { EMAIL } from '@/lib/links'
import {
  DIAGNOSTIC_PATHS,
  LOCAL_OS_PATHS,
  withLocale,
  type PageLocale,
} from '@/lib/i18n/paths'

export { DIAGNOSTIC_PATHS }

export const QUESTION_COUNT = 10
export const MAX_SCORE = 30

export const BUSINESS_TYPES = [
  'learn',
  'idea',
  'local',
  'store',
  'b2b',
] as const

export type BusinessType = (typeof BUSINESS_TYPES)[number]
export type DiagnosticLevel = 0 | 1 | 2 | 3

export type DiagnosticLine = {
  navKey: 'learnOs' | 'businessOs' | 'localOs' | 'storeOs' | 'gtmOs'
  enPath: '/learn-os' | '/business-os' | '/local-os' | '/store-os' | '/gtm-os'
}

export const LINE_BY_TYPE: Record<BusinessType, DiagnosticLine> = {
  learn: { navKey: 'learnOs', enPath: '/learn-os' },
  idea: { navKey: 'businessOs', enPath: '/business-os' },
  local: { navKey: 'localOs', enPath: '/local-os' },
  store: { navKey: 'storeOs', enPath: '/store-os' },
  b2b: { navKey: 'gtmOs', enPath: '/gtm-os' },
}

export function recommendedHref(
  type: BusinessType,
  locale: PageLocale,
): string {
  if (type === 'local') return LOCAL_OS_PATHS[locale]
  return withLocale(LINE_BY_TYPE[type].enPath, locale)
}

export function levelFromScore(score: number): DiagnosticLevel {
  if (score <= 7) return 0
  if (score <= 15) return 1
  if (score <= 23) return 2
  return 3
}

export function totalScore(answers: readonly number[]): number {
  return answers.reduce((sum, value) => sum + value, 0)
}

/** Lowest-scoring answers first; skip already-strong (3) items. Cap at 3. */
export function weakestQuestionIndexes(
  answers: readonly number[],
  limit = 3,
): number[] {
  return answers
    .map((score, index) => ({ score, index }))
    .filter((item) => item.score < 3)
    .sort((a, b) => a.score - b.score || a.index - b.index)
    .slice(0, limit)
    .map((item) => item.index)
}

export function resultMailto(subject: string, body: string): string {
  return `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}
