import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { EmailLink } from '@/components/EmailLink'
import { OS_NAV, osNavHref } from '@/lib/i18n/paths'
import { usePageLocale } from '@/lib/i18n/usePageLocale'
import {
  CALENDLY_URL,
  DOCS_CATALOG_URL,
  EMAIL,
  LINKEDIN_URL,
  MAILTO_EMAIL,
} from '@/lib/links'

export function Footer() {
  const { t } = useTranslation()
  const { locale, localized } = usePageLocale()

  return (
    <footer className="relative z-10 border-t border-border bg-background pt-10 pb-[calc(6rem+env(safe-area-inset-bottom))] md:py-10">
      <div className="container mx-auto flex flex-col gap-4 px-6 font-mono text-[12px] tracking-[0.04em] text-muted-foreground md:flex-row md:items-center md:justify-between md:px-10">
        <p>
          RutinHQ · {t('footer.location')} ·{' '}
          <EmailLink href={MAILTO_EMAIL} className="text-foreground hover:text-primary">
            {EMAIL}
          </EmailLink>
          {' · '}
          <a
            href={LINKEDIN_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-foreground hover:text-primary"
          >
            {t('footer.linkedin')}
          </a>
        </p>
        <nav className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {OS_NAV.map((item) => (
            <Link
              key={item.key}
              to={osNavHref(item, locale)}
              className="hover:text-foreground"
            >
              {t(`nav.${item.key}`)}
            </Link>
          ))}
          <a
            href={DOCS_CATALOG_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-foreground"
          >
            {t('common.hubLink')}
          </a>
          <Link to={localized('/blog')} className="hover:text-foreground">
            {t('common.blog')}
          </Link>
          <Link to={localized('/agents')} className="hover:text-foreground">
            {t('common.agents')}
          </Link>
          <Link to={localized('/ai-check')} className="hover:text-foreground">
            {t('diagnostic.nav')}
          </Link>
          <Link to={localized('/privacidad')} className="hover:text-foreground">
            {t('footer.privacy')}
          </Link>
          <Link to={localized('/cookies')} className="hover:text-foreground">
            {t('footer.cookiePolicy')}
          </Link>
          <button
            type="button"
            onClick={() => {
              const api = (
                window as unknown as {
                  rutinhqConsent?: { open: () => void }
                }
              ).rutinhqConsent
              if (api?.open) {
                api.open()
                return
              }
              window.location.assign(localized('/cookies'))
            }}
            className="hover:text-foreground"
          >
            {t('footer.cookiePrefs')}
          </button>
          <a
            href={CALENDLY_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t('common.ctaPrimary')}
            className="hover:text-foreground"
          >
            <span>
              {t('common.ctaPrimaryShort')}
              <span className="hidden md:inline">
                {t('common.ctaPrimarySuffix')}
              </span>
            </span>
          </a>
        </nav>
      </div>
    </footer>
  )
}
