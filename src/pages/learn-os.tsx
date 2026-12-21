import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Ctas } from '@/components/Ctas'
import { FaqSection } from '@/components/Faq'
import { MonoTitle, Section } from '@/components/Section'
import { OG_IMAGE, Seo, skuJsonLd } from '@/components/Seo'
import { isToolMarkId, ToolMark } from '@/components/ToolMark'
import { useObjectList } from '@/lib/i18n/lists'
import { usePageLocale } from '@/lib/i18n/usePageLocale'
import { talkMailtoForPath } from '@/lib/links'

type Outcome = { title: string; body: string }
type PathStep = { title: string; body: string }
type ToolItem = { id: string; name: string; line: string }
type ToolGroup = { title: string; items: ToolItem[] }

export default function LearnOsPage() {
  const { t } = useTranslation()
  const { locale, localized, alternatesFor } = usePageLocale()
  const path = localized('/learn-os')
  const outcomes = useObjectList<Outcome>('learn.outcomes.items')
  const pathSteps = useObjectList<PathStep>('learn.path.items')
  const groups = useObjectList<ToolGroup>('learn.tools.groups')
  const faq = useObjectList<{ q: string; a: string }>('learn.faq.items')

  return (
    <>
      <Seo
        title={t('seo.learnTitle')}
        description={t('seo.learnDescription')}
        path={path}
        locale={locale}
        alternates={alternatesFor('/learn-os')}
        image={OG_IMAGE.hub}
        jsonLd={skuJsonLd(
          path,
          t('seo.learnTitle'),
          t('seo.learnDescription'),
          { serviceType: 'LEARN OS' },
          faq,
        )}
      />

      <Section first>
        <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-primary">
          {t('learn.eyebrow')}
        </p>
        <h1
          className="mt-4 max-w-4xl font-heading font-extrabold tracking-[-0.03em]"
          style={{ fontSize: 'clamp(36px, 6vw, 64px)' }}
        >
          {t('learn.hero.headline')}
        </h1>
        <p className="mt-6 max-w-2xl text-[17px] text-muted-foreground md:text-[18px]">
          {t('learn.hero.subhead')}
        </p>
        <Ctas className="mt-10" mailtoHref={talkMailtoForPath(path)} />
      </Section>

      <Section>
        <MonoTitle>{t('learn.outcomes.title')}</MonoTitle>
        <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3">
          {outcomes.map((item, index) => (
            <article key={item.title} className="flex flex-col border-t border-border pt-6">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-primary">
                {String(index + 1).padStart(2, '0')}
              </p>
              <h2 className="mt-3 text-xl font-heading font-extrabold tracking-[-0.03em]">
                {item.title}
              </h2>
              <p className="mt-3 text-[16px] text-muted-foreground">{item.body}</p>
            </article>
          ))}
        </div>
      </Section>

      <Section>
        <MonoTitle>{t('learn.tools.title')}</MonoTitle>
        <p className="mt-4 max-w-2xl text-[16px] leading-7 text-muted-foreground">
          {t('learn.tools.subhead')}
        </p>
        <div data-learn-tools className="mt-10 space-y-8">
          {groups.map((group) => (
            <div
              key={group.title}
              className="border border-border bg-[#101010]"
            >
              <h2 className="flex items-center gap-3 break-normal border-b border-border bg-[#161616] px-4 py-3 font-mono text-[12px] font-medium uppercase leading-5 tracking-[0.12em] text-primary md:px-5">
                <span
                  className="inline-block h-px w-5 shrink-0 bg-primary/80"
                  aria-hidden="true"
                />
                {group.title}
              </h2>
              <ul className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 sm:gap-4 sm:p-4">
                {group.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex gap-4 border border-border bg-[#0c0c0c] p-4 transition-colors hover:border-[#2a2a2a]"
                  >
                    {isToolMarkId(item.id) ? (
                      <ToolMark id={item.id} label={item.name} />
                    ) : null}
                    <div className="min-w-0">
                      <p className="font-heading text-[16px] font-bold leading-snug tracking-[-0.015em] text-[#e6e4dc]">
                        {item.name}
                      </p>
                      <p className="mt-1.5 text-[14px] leading-6 text-[#9a9a94]">
                        {item.line}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      <Section>
        <MonoTitle>{t('learn.path.title')}</MonoTitle>
        <p className="mt-4 max-w-2xl text-[16px] text-muted-foreground">
          {t('learn.path.subhead')}
        </p>
        <ol className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2">
          {pathSteps.map((step, index) => (
            <li key={step.title} className="flex gap-4">
              <span
                className="font-mono text-[11px] uppercase tracking-[0.18em] text-primary"
                aria-hidden="true"
              >
                {String(index + 1).padStart(2, '0')}
              </span>
              <div>
                <h2 className="text-xl font-heading font-extrabold tracking-[-0.03em]">
                  {step.title}
                </h2>
                <p className="mt-3 text-[16px] text-muted-foreground">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section>
        <MonoTitle>{t('learn.bridge.title')}</MonoTitle>
        <p className="mt-4 max-w-2xl text-[17px] text-foreground">
          {t('learn.bridge.body')}
        </p>
        <p className="mt-6 max-w-2xl text-sm text-muted-foreground">
          {t('learn.bridge.cta')}{' '}
          <Link
            to={localized('/business-os')}
            className="text-foreground underline underline-offset-4 hover:text-primary"
          >
            {t('nav.businessOs')}
          </Link>
          .
        </p>
        <Ctas className="mt-10" mailtoHref={talkMailtoForPath(path)} />
      </Section>

      <FaqSection title={t('learn.faq.title')} items={faq} />
    </>
  )
}
