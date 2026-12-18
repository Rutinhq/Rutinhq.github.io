import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Ctas } from '@/components/Ctas'
import { FaqSection } from '@/components/Faq'
import { BulletList, MonoTitle, Section } from '@/components/Section'
import { OG_IMAGE, Seo, skuJsonLd } from '@/components/Seo'
import { ARTICLE01, ARTICLE01_ES } from '@/lib/blog'
import { useObjectList } from '@/lib/i18n/lists'
import { usePageLocale } from '@/lib/i18n/usePageLocale'
import { DOCS_GTM_URL, talkMailtoForPath } from '@/lib/links'

export default function GtmOsPage() {
  const { t } = useTranslation()
  const { locale, localized, alternatesFor } = usePageLocale()
  const path = localized('/gtm-os')
  const who = useObjectList<string>('gtm.who.items')
  const notFor = useObjectList<string>('gtm.notFor.items')
  const how = useObjectList<string>('gtm.how.items')
  const roles = useObjectList<string>('gtm.roles.items')
  const reply = useObjectList<string>('gtm.reply.items')
  const outcomes = useObjectList<string>('gtm.outcomes.items')
  const notWhat = useObjectList<string>('gtm.notWhat.items')
  const faq = useObjectList<{ q: string; a: string }>('gtm.faq.items')
  const related = locale === 'es' ? ARTICLE01_ES : ARTICLE01

  return (
    <>
      <Seo
        title={t('seo.gtmTitle')}
        description={t('seo.gtmDescription')}
        path={path}
        locale={locale}
        alternates={alternatesFor('/gtm-os')}
        image={OG_IMAGE.gtm}
        jsonLd={skuJsonLd(
          path,
          t('seo.gtmTitle'),
          t('seo.gtmDescription'),
          { serviceType: 'GTM OS' },
          faq,
        )}
      />

      <Section first>
        <nav
          aria-label="Breadcrumb"
          className="font-mono text-[12px] uppercase tracking-[0.14em] text-muted-foreground"
        >
          <Link to={localized('/')} className="hover:text-foreground">
            {t('common.home')}
          </Link>
          <span aria-hidden="true"> / </span>
          <span className="text-foreground">{t('gtm.eyebrow')}</span>
        </nav>
        <p className="mt-4 font-mono text-[12px] uppercase tracking-[0.14em] text-primary">
          {t('gtm.eyebrow')}
        </p>
        <h1
          className="mt-4 max-w-4xl font-heading font-extrabold tracking-[-0.03em]"
          style={{ fontSize: 'clamp(36px, 6vw, 64px)' }}
        >
          {t('gtm.hero.headline')}
        </h1>
        <p className="mt-6 max-w-2xl text-[17px] text-muted-foreground md:text-[18px]">
          {t('gtm.hero.subhead')}
        </p>
        <Ctas className="mt-10" docsHref={DOCS_GTM_URL} mailtoHref={talkMailtoForPath(path)} />
      </Section>

      <Section>
        <div className="grid grid-cols-1 gap-12 md:grid-cols-2 md:gap-16">
          <div>
            <MonoTitle>{t('gtm.who.title')}</MonoTitle>
            <BulletList items={who} />
          </div>
          <div>
            <MonoTitle muted>{t('gtm.notFor.title')}</MonoTitle>
            <BulletList items={notFor} muted />
          </div>
        </div>
      </Section>

      <Section>
        <MonoTitle>{t('gtm.how.title')}</MonoTitle>
        <BulletList items={how} />
      </Section>

      <Section>
        <MonoTitle>{t('gtm.roles.title')}</MonoTitle>
        <BulletList items={roles} />
      </Section>

      <Section>
        <MonoTitle>{t('gtm.reply.title')}</MonoTitle>
        <BulletList items={reply} />
      </Section>

      <Section>
        <MonoTitle>{t('gtm.outcomes.title')}</MonoTitle>
        <BulletList items={outcomes} />
      </Section>

      <Section>
        <MonoTitle muted>{t('gtm.notWhat.title')}</MonoTitle>
        <BulletList items={notWhat} muted />
        <p className="mt-10 max-w-2xl text-sm text-muted-foreground">
          {t('common.relatedReading')}{' '}
          <Link
            to={related.path}
            className="text-foreground underline underline-offset-4 hover:text-primary"
          >
            {related.title}
          </Link>
        </p>
      </Section>

      <FaqSection title={t('gtm.faq.title')} items={faq} />
    </>
  )
}
