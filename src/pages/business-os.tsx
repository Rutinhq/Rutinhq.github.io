import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Ctas } from '@/components/Ctas'
import { FaqSection } from '@/components/Faq'
import { BulletList, MonoTitle, Section, SimpleTable } from '@/components/Section'
import { OG_IMAGE, Seo, skuJsonLd } from '@/components/Seo'
import { useObjectList } from '@/lib/i18n/lists'
import { usePageLocale } from '@/lib/i18n/usePageLocale'
import { talkMailtoForPath } from '@/lib/links'

type ScorecardRow = { name: string; weight: string; body: string }
type DecisionItem = { label: string; body: string }
type PriceItem = { title: string; price: string; body: string }

export default function BusinessOsPage() {
  const { t } = useTranslation()
  const { locale, localized, alternatesFor } = usePageLocale()
  const path = localized('/business-os')
  const who = useObjectList<string>('business.who.items')
  const notFor = useObjectList<string>('business.notFor.items')
  const how = useObjectList<string>('business.how.items')
  const criteria = useObjectList<ScorecardRow>('business.scorecard.criteria')
  const decision = useObjectList<DecisionItem>('business.scorecard.decision')
  const prices = useObjectList<PriceItem>('business.prices.items')
  const outcomes = useObjectList<string>('business.outcomes.items')
  const notWhat = useObjectList<string>('business.notWhat.items')
  const faq = useObjectList<{ q: string; a: string }>('business.faq.items')

  return (
    <>
      <Seo
        title={t('seo.businessTitle')}
        description={t('seo.businessDescription')}
        path={path}
        locale={locale}
        alternates={alternatesFor('/business-os')}
        image={OG_IMAGE.hub}
        jsonLd={skuJsonLd(
          path,
          t('seo.businessTitle'),
          t('seo.businessDescription'),
          { serviceType: 'BUSINESS OS' },
          faq,
        )}
      />

      <Section first>
        <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-primary">
          {t('business.eyebrow')}
        </p>
        <h1
          className="mt-4 max-w-4xl font-heading font-extrabold tracking-[-0.03em]"
          style={{ fontSize: 'clamp(36px, 6vw, 64px)' }}
        >
          {t('business.hero.headline')}
        </h1>
        <p className="mt-6 max-w-2xl text-[17px] text-muted-foreground md:text-[18px]">
          {t('business.hero.subhead')}
        </p>
        <Ctas className="mt-10" mailtoHref={talkMailtoForPath(path)} />
      </Section>

      <Section>
        <div className="grid grid-cols-1 gap-12 md:grid-cols-2 md:gap-16">
          <div>
            <MonoTitle>{t('business.who.title')}</MonoTitle>
            <BulletList items={who} />
          </div>
          <div>
            <MonoTitle muted>{t('business.notFor.title')}</MonoTitle>
            <BulletList items={notFor} muted />
          </div>
        </div>
      </Section>

      <Section>
        <MonoTitle>{t('business.how.title')}</MonoTitle>
        <BulletList items={how} />
      </Section>

      <Section>
        <MonoTitle>{t('business.scorecard.title')}</MonoTitle>
        <p className="mt-4 max-w-2xl text-[16px] text-muted-foreground">
          {t('business.scorecard.note')}
        </p>
        <SimpleTable
          headers={[
            t('business.scorecard.colCriterion'),
            t('business.scorecard.colWeight'),
            t('business.scorecard.colEvaluates'),
          ]}
          rows={criteria.map((row) => [row.name, row.weight, row.body])}
        />
      </Section>

      <Section>
        <MonoTitle>{t('business.scorecard.decisionTitle')}</MonoTitle>
        <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3">
          {decision.map((item) => (
            <article key={item.label} className="flex flex-col border-t border-border pt-6">
              <p className="font-mono text-[11px] tracking-[0.12em] text-primary">
                {item.label}
              </p>
              <p className="mt-3 text-[16px] text-muted-foreground">{item.body}</p>
            </article>
          ))}
        </div>
      </Section>

      <Section>
        <MonoTitle>{t('business.prices.title')}</MonoTitle>
        <p className="mt-4 max-w-2xl text-[16px] text-muted-foreground">
          {t('business.prices.note')}
        </p>
        <ul className="mt-6 max-w-2xl space-y-6">
          {prices.map((item) => (
            <li key={item.title} className="text-[16px]">
              <p className="font-heading font-extrabold tracking-[-0.02em] text-foreground">
                {item.title}
              </p>
              <p className="mt-1 font-mono text-[13px] tracking-[0.04em] text-primary">
                {item.price}
              </p>
              <p className="mt-1 text-muted-foreground">{item.body}</p>
            </li>
          ))}
        </ul>
        <Ctas className="mt-10" mailtoHref={talkMailtoForPath(path)} />
      </Section>

      <Section>
        <MonoTitle>{t('business.outcomes.title')}</MonoTitle>
        <BulletList items={outcomes} />
      </Section>

      <Section>
        <MonoTitle muted>{t('business.notWhat.title')}</MonoTitle>
        <BulletList items={notWhat} muted />
        <p className="mt-10 max-w-2xl text-sm text-muted-foreground">
          {t('business.learnBridge')}{' '}
          <Link
            to={localized('/learn-os')}
            className="text-foreground underline underline-offset-4 hover:text-primary"
          >
            {t('nav.learnOs')}
          </Link>
          .
        </p>
        <Ctas className="mt-10" mailtoHref={talkMailtoForPath(path)} />
      </Section>

      <FaqSection title={t('business.faq.title')} items={faq} />
    </>
  )
}
