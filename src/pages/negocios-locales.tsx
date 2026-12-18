import { EmailLink } from '@/components/EmailLink'
import { FaqSection } from '@/components/Faq'
import { BulletList, MonoTitle, Section } from '@/components/Section'
import { OG_IMAGE, Seo, skuJsonLd, type HreflangLink } from '@/components/Seo'
import { buttonVariants } from '@/components/ui/button'
import { CALENDLY_URL, EMAIL, MAILTO_EMAIL, SITE_URL } from '@/lib/links'
import { cn } from '@/lib/utils'

const PATH = '/negocios-locales'
const TITLE = 'Más citas para tu negocio en Tijuana · RutinHQ'
const DESCRIPTION =
  'Configuramos tu perfil de Google, tu página y tu agenda en línea para que quien te busca te encuentre y reserve. Sin rediseño de tu marca y sin anuncios. Tijuana.'

const ALTERNATES: HreflangLink[] = [
  { hreflang: 'es-MX', href: `${SITE_URL}${PATH}` },
  { hreflang: 'es', href: `${SITE_URL}${PATH}` },
  { hreflang: 'x-default', href: `${SITE_URL}${PATH}` },
]

const PROBLEMS = [
  'Tienen cientos de reseñas buenas, pero su perfil de Google no enlaza a ninguna página, o solo a Facebook.',
  'Piden cita, pero no hay forma de agendar en línea: todo depende de que alguien conteste el teléfono.',
  'Tienen sitio, pero tiene fallas que nadie ve: un mapa que marca otra ciudad, botones que no llevan a ningún lado o una etiqueta que le pide a Google no mostrarlo.',
]

const WHAT_WE_DO = [
  'Tu perfil de Google completo: servicios, horarios, fotos y enlace a tu página.',
  'Una página clara con tus servicios, precios de referencia y un solo botón para agendar.',
  'Agenda en línea conectada a tu WhatsApp y a tu calendario, con recordatorios.',
  'Textos que explican lo que haces en palabras de tus clientes.',
  'Si atiendes a clientes de Estados Unidos, la página también en inglés.',
]

const WHO = [
  'Consultorios, clínicas, veterinarias, ópticas, estéticas, estudios, despachos y talleres de Tijuana.',
  'Negocios que ya tienen clientes contentos y quieren que los nuevos lleguen sin depender de anuncios.',
]

const NOT_FOR = [
  'Tienes una franquicia con marketing corporativo o tu agenda ya está llena por semanas.',
]

const HOW = [
  {
    title: 'Diagnóstico',
    body: 'revisamos cómo te encuentra un cliente nuevo y te decimos qué te está costando citas. $3,900 MXN + IVA; se descuenta si contratas la implementación.',
  },
  {
    title: 'Arreglo',
    body: 'configuramos lo que encontramos, con un precio cerrado antes de empezar.',
  },
  {
    title: 'Queda en tus manos',
    body: 'todo se queda a tu nombre y te enseñamos a usarlo. Si quieres, lo revisamos cada mes.',
  },
] as const

const FAQ = [
  {
    q: '¿Tengo que cambiar mi logo o mi diseño?',
    a: 'No. Trabajamos con tu imagen actual.',
  },
  {
    q: '¿Me amarran a un contrato?',
    a: 'No. El arreglo es de pago único. La revisión mensual es opcional y se cancela cuando quieras.',
  },
  {
    q: '¿Qué necesito darles?',
    a: 'Acceso a tu perfil de Google y a tu página, si la tienes. Todo sigue a tu nombre.',
  },
  {
    q: '¿Cuánto tarda?',
    a: 'El diagnóstico te lo entregamos en 3 días hábiles. El arreglo toma de 1 a 3 semanas, según lo que incluya, y te damos la fecha antes de empezar.',
  },
] as const

function LocalCtas({ className }: { className?: string }) {
  return (
    <div className={cn('flex flex-wrap items-center gap-3', className)}>
      <a
        href={CALENDLY_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonVariants({ size: 'lg' })}
      >
        Pide tu diagnóstico
      </a>
      <EmailLink
        href={MAILTO_EMAIL}
        className={buttonVariants({ size: 'lg', variant: 'outline' })}
      >
        Escríbenos
      </EmailLink>
    </div>
  )
}

export default function NegociosLocalesPage() {
  return (
    <>
      <Seo
        title={TITLE}
        description={DESCRIPTION}
        path={PATH}
        locale="es"
        htmlLang="es-MX"
        alternates={ALTERNATES}
        image={OG_IMAGE.hub}
        jsonLd={skuJsonLd(
          PATH,
          TITLE,
          DESCRIPTION,
          { serviceType: 'LOCAL OS' },
          FAQ,
        )}
      />

      <Section first>
        <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-primary">
          LOCAL OS
        </p>
        <h1
          className="mt-4 max-w-4xl font-heading font-extrabold tracking-[-0.03em]"
          style={{ fontSize: 'clamp(36px, 6vw, 64px)' }}
        >
          Tus clientes ya te recomiendan. Hagamos que los nuevos puedan agendar.
        </h1>
        <p className="mt-6 max-w-2xl text-[17px] text-muted-foreground md:text-[18px]">
          Configuramos tu perfil de Google, tu página y tu agenda para que quien
          te busca en Tijuana te encuentre, entienda lo que haces y reserve sin
          tener que llamarte tres veces. Sin rediseño de tu marca, sin anuncios
          y sin contratos eternos.
        </p>
        <LocalCtas className="mt-10" />
      </Section>

      <Section>
        <MonoTitle>Lo que vemos en muchos negocios de Tijuana</MonoTitle>
        <BulletList items={PROBLEMS} />
        <p className="mt-8 max-w-2xl text-[16px] text-foreground">
          Cada una de esas fallas es una cita que se va con la competencia.
        </p>
      </Section>

      <Section>
        <MonoTitle>Qué hacemos</MonoTitle>
        <BulletList items={WHAT_WE_DO} />
      </Section>

      <Section>
        <MonoTitle muted>Qué no hacemos</MonoTitle>
        <p className="mt-6 max-w-2xl text-[16px] text-muted-foreground">
          No hacemos logos, diseño gráfico ni branding, y no manejamos anuncios.
          Trabajamos con lo que ya tienes y lo dejamos funcionando.
        </p>
      </Section>

      <Section>
        <MonoTitle>Cómo trabajamos</MonoTitle>
        <ol className="mt-6 max-w-2xl space-y-5">
          {HOW.map((step, index) => (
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
          Sistemas que son tuyos, no servicios que desaparecen.
        </p>
      </Section>

      <Section>
        <div className="grid grid-cols-1 gap-12 md:grid-cols-2 md:gap-16">
          <div>
            <MonoTitle>Para quién es</MonoTitle>
            <BulletList items={WHO} />
          </div>
          <div>
            <MonoTitle muted>No es para ti si</MonoTitle>
            <BulletList items={NOT_FOR} muted />
          </div>
        </div>
      </Section>

      <Section>
        <MonoTitle>Precios (En pesos mexicanos, más IVA)</MonoTitle>
        <ul className="mt-6 max-w-2xl space-y-5">
          <li className="text-[16px]">
            <p className="font-heading font-extrabold tracking-[-0.02em] text-foreground">
              Diagnóstico
            </p>
            <p className="mt-1 text-muted-foreground">
              $3,900 MXN + IVA (se descuenta si contratas la implementación)
            </p>
          </li>
          <li className="text-[16px]">
            <p className="font-heading font-extrabold tracking-[-0.02em] text-foreground">
              LOCAL OS (implementación completa)
            </p>
            <p className="mt-1 text-muted-foreground">desde $14,900 MXN + IVA</p>
          </li>
        </ul>
      </Section>

      <FaqSection title="Preguntas frecuentes" items={FAQ} />

      <Section>
        <MonoTitle>Contacto</MonoTitle>
        <p className="mt-6 max-w-2xl text-[16px] text-foreground">
          RutinHQ · Tijuana, Baja California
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
