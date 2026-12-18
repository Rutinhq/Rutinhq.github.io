import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import { Logo } from '@/components/Logo'
import { buttonVariants } from '@/components/ui/button'
import type { SupportedLanguage } from '@/lib/i18n/config'
import {
  languageFromPathname,
  localePath,
  LOCAL_OS_PATH,
  withLocale,
} from '@/lib/i18n/paths'
import { CALENDLY_URL } from '@/lib/links'
import { cn } from '@/lib/utils'

export function Header() {
  const { t } = useTranslation()
  const location = useLocation()
  const currentLang: SupportedLanguage = languageFromPathname(location.pathname)
  const esHref = localePath(location.pathname, 'es')
  const enHref = localePath(location.pathname, 'en')

  return (
    <header className="sticky top-0 isolate z-50 h-16 border-b border-border bg-background">
      <div className="container mx-auto flex h-full flex-nowrap items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6 md:gap-4 md:px-10">
        <Link
          to={withLocale('/', currentLang)}
          aria-label="RutinHQ"
          className="relative z-10 flex shrink-0 items-center text-foreground"
        >
          <Logo />
        </Link>
        <div className="relative z-10 flex min-w-0 shrink-0 items-center gap-2 md:gap-4">
          <Link
            to={LOCAL_OS_PATH}
            className={cn(
              'font-mono text-[11px] tracking-[0.12em]',
              location.pathname === LOCAL_OS_PATH
                ? 'text-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {t('nav.localOs')}
          </Link>
          <div
            className="flex shrink-0 items-center gap-2 font-mono text-[11px] tracking-[0.12em]"
            role="group"
            aria-label={t('nav.language')}
          >
            <Link
              to={esHref}
              className={
                currentLang === 'es' ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
              }
              aria-current={currentLang === 'es' ? 'page' : undefined}
              hrefLang="es"
            >
              ES
            </Link>
            <span className="text-muted-foreground" aria-hidden="true">
              |
            </span>
            <Link
              to={enHref}
              className={
                currentLang === 'en' ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
              }
              aria-current={currentLang === 'en' ? 'page' : undefined}
              hrefLang="en"
            >
              EN
            </Link>
          </div>
          <a
            href={CALENDLY_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t('common.ctaPrimary')}
            className={cn(buttonVariants({ size: 'sm' }), 'relative z-10 shrink-0 px-3 md:px-4')}
          >
            <span>
              {t('common.ctaPrimaryShort')}
              <span className="hidden md:inline">
                {t('common.ctaPrimarySuffix')}
              </span>
            </span>
          </a>
        </div>
      </div>
    </header>
  )
}
