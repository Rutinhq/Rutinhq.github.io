import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router-dom'
import { Ctas } from '@/components/Ctas'
import { EmailLink } from '@/components/EmailLink'
import { FaqSection } from '@/components/Faq'
import { BulletList, MonoTitle, Section, SimpleTable } from '@/components/Section'
import { hreflangPair, OG_IMAGE, Seo, skuJsonLd } from '@/components/Seo'
import { useObjectList } from '@/lib/i18n/lists'
import {
  LOCAL_OS_LEGACY_ES_PATH,
  LOCAL_OS_PATHS,
  normalizePathname,
} from '@/lib/i18n/paths'
import { usePageLocale } from '@/lib/i18n/usePageLocale'
import { EMAIL, MAILTO_EMAIL, talkMailtoForPath } from '@/lib/links'

type PriceRow = { title: string; body: string }

export default function NegociosLocalesPage() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const { locale, alternatesFor } = usePageLocale()
  const path = normalizePathname(pathname)
  const problems = useObjectList<string>('local.problems.items')
  const whatWeDo = useObjectList<string>('local.whatWeDo.items')
  const who = useObjectList<string>('local.who.items')
  const notFor = useObjectList<string>('local.notFor.items')
  const how = useObjectList<{ title: string; body: string }>('local.how.items')
  const prices = useObjectList<PriceRow>('local.prices.items')
  const priceHeaders = useObjectList<string>('local.prices.headers')
  const faq = useObjectList<{ q: string; a: string }>('local.faq.items')
  const alternates =
    path === LOCAL_OS_LEGACY_ES_PATH
      ? hreflangPair(LOCAL_OS_PATHS.en, LOCAL_OS_LEGACY_ES_PATH)
      : alternatesFor('/local-os')

  return (
    <>
      <Seo
        title={t('seo.localTitle')}
        description={t('seo.localDescription')}
        path={path}
        locale={locale}
        htmlLang={locale === 'es' ? 'es-MX' : 'en'}
        alternates={alternates}
        image={OG_IMAGE.hub}
        jsonLd={skuJsonLd(
          path,
          t('seo.localTitle'),
          t('seo.localDescription'),
          { serviceType: 'LOCAL OS' },
          faq,
        )}
      />

      <Section first>
        <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-primary">
          {t('local.eyebrow')}
        </p>
        <h1
          className="mt-4 max-w-4xl font-heading font-extrabold tracking-[-0.03em]"
          style={{ fontSize: 'clamp(36px, 6vw, 64px)' }}
        >
          {t('local.hero.headline')}
        </h1>
        <p className="mt-6 max-w-2xl text-[17px] text-muted-foreground md:text-[18px]">
          {t('local.hero.subhead')}
        </p>
        <Ctas className="mt-10" mailtoHref={talkMailtoForPath(path)} />
      </Section>

      <Section>
        <MonoTitle>{t('local.problems.title')}</MonoTitle>
        <BulletList items={problems} />
        <p className="mt-8 max-w-2xl text-[16px] text-foreground">
          {t('local.problems.note')}
        </p>
      </Section>

      <Section>
        <MonoTitle>{t('local.whatWeDo.title')}</MonoTitle>
        <BulletList items={whatWeDo} />
      </Section>

      <Section>
        <MonoTitle muted>{t('local.notWhat.title')}</MonoTitle>
        <p className="mt-6 max-w-2xl text-[16px] text-muted-foreground">
          {t('local.notWhat.body')}
        </p>
      </Section>

      <Section>
        <MonoTitle>{t('local.how.title')}</MonoTitle>
        <ol className="mt-6 max-w-2xl space-y-5">
          {how.map((step, index) => (
            <li key={step.title} className="flex gap-3 text-[16px] text-foreground">
              <span className="font-mono text-primary" aria-hidden="true">
                {index + 1}.
              </span>
              <span>
                <strong className="font-heading font-extrabold tracking-[-0.02em]">
                  {step.title}:
                </strong>{' '}
                {step.body}
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-8 max-w-2xl text-[16px] text-foreground">
          {t('local.how.note')}
        </p>
      </Section>

      <Section>
        <div className="grid grid-cols-1 gap-12 md:grid-cols-2 md:gap-16">
          <div>
            <MonoTitle>{t('local.who.title')}</MonoTitle>
            <BulletList items={who} />
          </div>
          <div>
            <MonoTitle muted>{t('local.notFor.title')}</MonoTitle>
            <BulletList items={notFor} muted />
          </div>
        </div>
      </Section>

      <Section>
        <MonoTitle>{t('local.prices.title')}</MonoTitle>
        <SimpleTable
          headers={priceHeaders}
          rows={prices.map((item) => [item.title, item.body])}
        />
        <p className="mt-6 max-w-2xl text-sm text-muted-foreground">
          {t('local.prices.iva')}
        </p>
      </Section>

      <FaqSection title={t('local.faq.title')} items={faq} />

      <Section>
        <MonoTitle>{t('local.contact.title')}</MonoTitle>
        <p className="mt-6 max-w-2xl text-[16px] text-foreground">
          {t('local.contact.line')}
        </p>
        <p className="mt-2 max-w-2xl text-[16px] text-muted-foreground">
          <EmailLink
            href={MAILTO_EMAIL}
            className="text-foreground underline underline-offset-4 hover:text-primary"
          >
            {EMAIL}
          </EmailLink>
        </p>
        <Ctas className="mt-8" mailtoHref={talkMailtoForPath(path)} />
      </Section>
    </>
  )
}
