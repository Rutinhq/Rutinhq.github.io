import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import { Logo } from '@/components/Logo'
import { buttonVariants } from '@/components/ui/button'
import type { SupportedLanguage } from '@/lib/i18n/config'
import {
  isOsNavActive,
  languageFromPathname,
  localePath,
  OS_NAV,
  osNavHref,
  withLocale,
} from '@/lib/i18n/paths'
import { CALENDLY_URL } from '@/lib/links'
import { cn } from '@/lib/utils'

function OsLinks({
  lang,
  pathname,
  onNavigate,
}: {
  lang: SupportedLanguage
  pathname: string
  onNavigate?: () => void
}) {
  const { t } = useTranslation()

  return (
    <>
      {OS_NAV.map((item) => {
        const href = osNavHref(item, lang)
        const active = isOsNavActive(item, pathname)
        return (
          <Link
            key={item.key}
            to={href}
            aria-current={active ? 'page' : undefined}
            onClick={onNavigate}
            className={cn(
              'whitespace-nowrap font-mono text-[11px] tracking-[0.12em]',
              active
                ? 'text-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {t(`nav.${item.key}`)}
          </Link>
        )
      })}
    </>
  )
}

export function Header() {
  const { t } = useTranslation()
  const location = useLocation()
  const currentLang: SupportedLanguage = languageFromPathname(location.pathname)
  const esHref = localePath(location.pathname, 'es')
  const enHref = localePath(location.pathname, 'en')
  const menuRef = useRef<HTMLDetailsElement>(null)
  const activeItem = OS_NAV.find((item) =>
    isOsNavActive(item, location.pathname),
  )
  const systemsLabel = activeItem
    ? t(`nav.${activeItem.key}`)
    : t('nav.systems')

  function closeMenu() {
    menuRef.current?.removeAttribute('open')
  }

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
          <nav aria-label={t('nav.systems')}>
            <div className="hidden items-center gap-3 md:flex lg:gap-4">
              <OsLinks lang={currentLang} pathname={location.pathname} />
            </div>
            <details ref={menuRef} className="relative md:hidden">
              <summary
                className={cn(
                  'flex cursor-pointer list-none items-center gap-1 font-mono text-[11px] tracking-[0.12em] [&::-webkit-details-marker]:hidden',
                  activeItem
                    ? 'text-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <span>{systemsLabel}</span>
                <span aria-hidden="true">▾</span>
              </summary>
              <div className="absolute right-0 top-[calc(100%+0.75rem)] z-50 flex min-w-[11rem] flex-col gap-3 border border-border bg-background p-4">
                <OsLinks
                  lang={currentLang}
                  pathname={location.pathname}
                  onNavigate={closeMenu}
                />
              </div>
            </details>
          </nav>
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
