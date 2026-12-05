import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { LegalMarkdown } from '@/components/legal/LegalMarkdown'
import { Section } from '@/components/Section'
import { OG_IMAGE, Seo } from '@/components/Seo'
import { usePageLocale } from '@/lib/i18n/usePageLocale'
import { SITE_URL } from '@/lib/links'
import avisoSource from '@/content/aviso-privacidad.md?raw'
import cookiesSource from '@/content/politica-cookies.md?raw'

/**
 * Publishable text extracted verbatim from Writing v1.5
 * (/workspace/rutinhq/privacidad-cookies-2026-12-03/writing-v1.5/,
 * SHA.txt 360335bd…, AVISO a0cfbf4d…, POLITICA 8f719bac…).
 * Draft scaffolding and internal notes are not published.
 * The only [FALTA] (domicilio del responsable) is left as written.
 */
export default function LegalPage() {
  const { t } = useTranslation()
  const { locale, localized, alternatesFor, barePath } = usePageLocale()
  const isCookies = barePath === '/cookies'
  const enPath = isCookies ? '/cookies' : '/privacidad'
  const path = localized(enPath)
  const title = isCookies ? t('seo.cookiesTitle') : t('seo.privacyTitle')
  const description = isCookies
    ? t('seo.cookiesDescription')
    : t('seo.privacyDescription')
  const source = isCookies ? cookiesSource : avisoSource

  return (
    <>
      <Seo
        title={title}
        description={description}
        path={path}
        locale={locale}
        alternates={alternatesFor(enPath)}
        image={OG_IMAGE.hub}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          '@id': `${SITE_URL}${path}#webpage`,
          url: `${SITE_URL}${path}`,
          name: title,
          description,
          inLanguage: 'es',
          isPartOf: { '@id': `${SITE_URL}/#website` },
        }}
      />
      <Section first>
        {isCookies ? (
          <h1
            className="max-w-4xl font-heading font-extrabold tracking-[-0.03em]"
            style={{ fontSize: 'clamp(28px, 5vw, 48px)' }}
          >
            Política de cookies de rutinhq.com
          </h1>
        ) : null}
        <LegalMarkdown source={source} />
        <p className="mt-10 font-mono text-[12px] tracking-[0.04em] text-muted-foreground">
          {isCookies ? (
            <Link to={localized('/privacidad')} className="hover:text-foreground">
              {t('footer.privacy')}
            </Link>
          ) : (
            <Link to={localized('/cookies')} className="hover:text-foreground">
              {t('footer.cookiePolicy')}
            </Link>
          )}
        </p>
      </Section>
    </>
  )
}
