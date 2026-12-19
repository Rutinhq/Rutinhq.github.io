import { useTranslation } from 'react-i18next'
import { EmailLink } from '@/components/EmailLink'
import { FaqSection } from '@/components/Faq'
import { BulletList, MonoTitle, Section } from '@/components/Section'
import { OG_IMAGE, Seo, skuJsonLd } from '@/components/Seo'
import { buttonVariants } from '@/components/ui/button'
import { useObjectList } from '@/lib/i18n/lists'
import { LOCAL_OS_PATHS } from '@/lib/i18n/paths'
import { usePageLocale } from '@/lib/i18n/usePageLocale'
import { CALENDLY_URL, EMAIL, MAILTO_EMAIL } from '@/lib/links'
import { cn } from '@/lib/utils'

function LocalCtas({ className }: { className?: string }) {
  const { t } = useTranslation()
  return (
    <div className={cn('flex flex-wrap items-center gap-3', className)}>
      <a
        href={CALENDLY_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonVariants({ size: 'lg' })}
      >
        {t('local.ctaPrimary')}
      </a>
      <EmailLink
        href={MAILTO_EMAIL}
        className={buttonVariants({ size: 'lg', variant: 'outline' })}
      >
        {t('local.ctaEmail')}
      </EmailLink>
    </div>
  )
}

export default function NegociosLocalesPage() {
  const { t } = useTranslation()
  const { locale, alternatesFor } = usePageLocale()
  const path = LOCAL_OS_PATHS[locale]
  const problems = useObjectList<string>('local.problems.items')
  const whatWeDo = useObjectList<string>('local.whatWeDo.items')
  const who = useObjectList<string>('local.who.items')
  const notFor = useObjectList<string>('local.notFor.items')
  const how = useObjectList<{ title: string; body: string }>('local.how.items')
  const prices = useObjectList<{ title: string; body: string }>('local.prices.items')
  const faq = useObjectList<{ q: string; a: string }>('local.faq.items')

  return (
    <>
      <Seo
        title={t('seo.localTitle')}
        description={t('seo.localDescription')}
        path={path}
        locale={locale}
        htmlLang={locale === 'es' ? 'es-MX' : 'en'}
        alternates={alternatesFor('/local-os')}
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
        <LocalCtas className="mt-10" />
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
        <ul className="mt-6 max-w-2xl space-y-5">
          {prices.map((item) => (
            <li key={item.title} className="text-[16px]">
              <p className="font-heading font-extrabold tracking-[-0.02em] text-foreground">
                {item.title}
              </p>
              <p className="mt-1 text-muted-foreground">{item.body}</p>
            </li>
          ))}
        </ul>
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
        <LocalCtas className="mt-8" />
      </Section>
    </>
  )
}
