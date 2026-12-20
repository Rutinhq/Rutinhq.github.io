import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { EmailLink } from '@/components/EmailLink'
import { MonoTitle, Section } from '@/components/Section'
import { OG_IMAGE, Seo, skuJsonLd } from '@/components/Seo'
import { buttonVariants } from '@/components/ui/button'
import {
  BUSINESS_TYPES,
  DIAGNOSTIC_PATHS,
  LINE_BY_TYPE,
  MAX_SCORE,
  QUESTION_COUNT,
  levelFromScore,
  recommendedHref,
  resultMailto,
  totalScore,
  weakestQuestionIndexes,
  type BusinessType,
} from '@/lib/diagnostic'
import { useObjectList } from '@/lib/i18n/lists'
import { usePageLocale } from '@/lib/i18n/usePageLocale'
import { cn } from '@/lib/utils'

type QuestionCopy = {
  q: string
  options: string[]
  priority: string
}

type Screen = 'type' | 'question' | 'result'

function optionClass(active: boolean) {
  return cn(
    'w-full min-w-0 max-w-full whitespace-normal break-words border px-4 py-4 text-left text-[15px] leading-snug transition-colors md:text-[16px]',
    active
      ? 'border-primary bg-card text-foreground'
      : 'border-border bg-background text-muted-foreground hover:border-foreground hover:text-foreground',
  )
}

export default function AiCheckPage() {
  const { t } = useTranslation()
  const { locale, localized, alternatesFor } = usePageLocale()
  const path = localized(DIAGNOSTIC_PATHS.en)
  const questions = useObjectList<QuestionCopy>('diagnostic.questions')
  const headingRef = useRef<HTMLHeadingElement>(null)

  const [screen, setScreen] = useState<Screen>('type')
  const [businessType, setBusinessType] = useState<BusinessType | null>(null)
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<number[]>([])

  useEffect(() => {
    headingRef.current?.focus()
  }, [screen, step])

  function reset() {
    setScreen('type')
    setBusinessType(null)
    setStep(0)
    setAnswers([])
  }

  function chooseType(type: BusinessType) {
    setBusinessType(type)
    setAnswers([])
    setStep(0)
    setScreen('question')
  }

  function chooseAnswer(value: number) {
    const next = [...answers.slice(0, step), value]
    setAnswers(next)
    if (step + 1 >= QUESTION_COUNT) {
      setScreen('result')
      return
    }
    setStep(step + 1)
  }

  function goBack() {
    if (screen === 'result') {
      setScreen('question')
      setStep(Math.max(0, answers.length - 1))
      return
    }
    if (step === 0) {
      setScreen('type')
      return
    }
    setStep(step - 1)
  }

  const score = totalScore(answers)
  const level = levelFromScore(score)
  const line = businessType ? LINE_BY_TYPE[businessType] : null
  const lineHref = businessType ? recommendedHref(businessType, locale) : '/'
  const lineName = line ? t(`nav.${line.navKey}`) : ''
  const typeLabel = businessType
    ? t(`diagnostic.types.${businessType}.label`)
    : ''
  const levelName = t(`diagnostic.levels.${level}.name`)
  const mailtoHref =
    businessType && screen === 'result'
      ? resultMailto(
          t('diagnostic.result.emailSubject', {
            level,
            type: typeLabel,
          }),
          t('diagnostic.result.emailBody', {
            score,
            max: MAX_SCORE,
            level,
            levelName,
            type: typeLabel,
            line: lineName,
          }),
        )
      : undefined

  const priorities =
    screen === 'result' ? weakestQuestionIndexes(answers) : []

  return (
    <>
      <Seo
        title={t('seo.diagnosticTitle')}
        description={t('seo.diagnosticDescription')}
        path={path}
        locale={locale}
        alternates={alternatesFor(DIAGNOSTIC_PATHS.en)}
        image={OG_IMAGE.hub}
        jsonLd={skuJsonLd(
          path,
          t('seo.diagnosticTitle'),
          t('seo.diagnosticDescription'),
        )}
      />

      {screen === 'type' ? (
        <Section first>
          <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-primary">
            {t('diagnostic.eyebrow')}
          </p>
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="mt-4 max-w-4xl font-heading font-extrabold tracking-[-0.03em] outline-none"
            style={{ fontSize: 'clamp(36px, 6vw, 64px)' }}
          >
            {t('diagnostic.headline')}
          </h1>
          <p className="mt-6 max-w-2xl text-[17px] text-muted-foreground md:text-[18px]">
            {t('diagnostic.subhead')}
          </p>
          <p className="mt-4 max-w-2xl text-sm text-muted-foreground">
            {t('diagnostic.time')} {t('diagnostic.privacy')}
          </p>
          <p className="mt-10 font-mono text-[11px] uppercase tracking-[0.18em] text-foreground">
            {t('diagnostic.startHint')}
          </p>
          <ul className="mt-6 grid grid-cols-1 gap-3">
            {BUSINESS_TYPES.map((type, index) => (
              <li key={type}>
                <button
                  type="button"
                  onClick={() => chooseType(type)}
                  className={optionClass(false)}
                >
                  <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-primary">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="mt-2 block font-heading text-[17px] font-extrabold tracking-[-0.02em] text-foreground">
                    {t(`diagnostic.types.${type}.label`)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {screen === 'question' && questions[step] ? (
        <Section first>
          <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-primary">
            {t('diagnostic.progress', {
              current: step + 1,
              total: QUESTION_COUNT,
            })}
          </p>
          <div
            className="mt-4 h-px max-w-xl bg-border"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={QUESTION_COUNT}
            aria-valuenow={step + 1}
            aria-label={t('diagnostic.progress', {
              current: step + 1,
              total: QUESTION_COUNT,
            })}
          >
            <div
              className="h-px bg-primary"
              style={{ width: `${((step + 1) / QUESTION_COUNT) * 100}%` }}
            />
          </div>
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="mt-8 max-w-3xl font-heading text-2xl font-extrabold tracking-[-0.03em] outline-none md:text-3xl"
          >
            {questions[step].q}
          </h1>
          <fieldset className="mt-8 max-w-3xl border-0 p-0">
            <legend className="sr-only">{questions[step].q}</legend>
            <ul className="grid grid-cols-1 gap-3">
              {questions[step].options.map((option, index) => (
                <li key={option}>
                  <button
                    type="button"
                    onClick={() => chooseAnswer(index)}
                    className={optionClass(answers[step] === index)}
                    aria-pressed={answers[step] === index}
                  >
                    {option}
                  </button>
                </li>
              ))}
            </ul>
          </fieldset>
          <button
            type="button"
            onClick={goBack}
            className={cn(
              buttonVariants({ size: 'sm', variant: 'ghost' }),
              'mt-8 px-0',
            )}
          >
            {t('diagnostic.back')}
          </button>
        </Section>
      ) : null}

      {screen === 'result' && businessType ? (
        <>
          <Section first>
            <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-primary">
              {t('diagnostic.result.eyebrow')}
            </p>
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="mt-4 max-w-4xl font-heading font-extrabold tracking-[-0.03em] outline-none"
              style={{ fontSize: 'clamp(36px, 6vw, 64px)' }}
            >
              {t('diagnostic.result.score', {
                score,
                max: MAX_SCORE,
              })}
            </h1>
            <p className="mt-6 inline-flex border border-primary px-3 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-primary">
              {t('diagnostic.result.levelLabel', {
                level,
                name: levelName,
              })}
            </p>
            <p className="mt-6 max-w-2xl text-[17px] text-muted-foreground md:text-[18px]">
              {t(`diagnostic.levels.${level}.body`)}
            </p>
            {level === 3 ? (
              <p className="mt-4 max-w-2xl text-[16px] text-foreground">
                {t('diagnostic.result.level3Note')}
              </p>
            ) : null}
          </Section>

          {priorities.length > 0 ? (
            <Section>
              <MonoTitle>{t('diagnostic.result.prioritiesTitle')}</MonoTitle>
              <ol className="mt-8 grid grid-cols-1 gap-8">
                {priorities.map((index, order) => (
                  <li key={questions[index]?.q ?? index} className="flex gap-4">
                    <span
                      className="font-mono text-[11px] uppercase tracking-[0.18em] text-primary"
                      aria-hidden="true"
                    >
                      {String(order + 1).padStart(2, '0')}
                    </span>
                    <p className="max-w-2xl text-[16px] text-muted-foreground">
                      {questions[index]?.priority}
                    </p>
                  </li>
                ))}
              </ol>
            </Section>
          ) : null}

          <Section>
            <MonoTitle>{t('diagnostic.result.lineTitle')}</MonoTitle>
            <p className="mt-4 max-w-2xl text-[17px] text-foreground">
              {t('diagnostic.result.lineBody', { line: lineName })}
            </p>
            <div className="mt-10 flex flex-col items-start gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to={lineHref}
                  className={buttonVariants({ size: 'lg' })}
                >
                  {t('diagnostic.result.lineCta', { line: lineName })}
                </Link>
                {mailtoHref ? (
                  <EmailLink
                    href={mailtoHref}
                    className={buttonVariants({ size: 'lg', variant: 'outline' })}
                  >
                    {t('diagnostic.result.emailCta')}
                  </EmailLink>
                ) : null}
              </div>
              <button
                type="button"
                onClick={reset}
                className={cn(
                  buttonVariants({ size: 'sm', variant: 'ghost' }),
                  'px-0',
                )}
              >
                {t('diagnostic.result.retake')}
              </button>
            </div>
          </Section>
        </>
      ) : null}
    </>
  )
}
