## Qué se guarda

| Nombre | Qué es | Para qué | Duración | Cuándo se instala |
|---|---|---|---|---|
| _ga | Cookie de origen de Google Analytics 4 | Distinguir visitantes de forma seudónima | 2 años por defecto, según la documentación de Google (campo cookie_expires, valor por defecto 63072000 segundos). El código de la preview no cambia ese valor. Si cookie_update permanece en su valor por defecto (true), el plazo se actualiza en cada visita. Fuente: https://developers.google.com/analytics/devguides/collection/ga4/reference/config y la tabla de cookies de gtag.js en https://developers.google.com/analytics/devguides/collection/ga4/tag-options (leídas el 5 dic 2026). | Solo si usted acepta las cookies analíticas |
| _ga_J87NPL88VJ | Cookie de origen de Google Analytics 4 (propiedad G-J87NPL88VJ) | Conservar el estado de la sesión de medición | 2 años por defecto, misma fuente y misma salvedad que _ga. El código de la preview no cambia ese valor. | Solo si usted acepta las cookies analíticas |
| rutinhq_consent_v1 | Dato en localStorage del navegador (no es una cookie) | Recordar si usted aceptó o rechazó las cookies analíticas, con una marca de tiempo (campo ts) | El código de la preview no fija un plazo de caducidad. Permanece hasta que usted cambie su decisión o borre los datos del sitio. Si el navegador bloquea localStorage, la elección queda solo en memoria durante esa visita. | Cuando usted acepta o rechaza, o cuando cambia su decisión |
| Cloudflare Turnstile | Comprobación humana al abrir el chat «RutinHQ Guide»; no forma parte del aviso de cookies analíticas | Verificar que usted es una persona (token e IP a Cloudflare) | [ASK: si Cloudflare instala cookies propias de Turnstile y cuál es su duración; no consta en el código de consentimiento de la preview] | Al abrir el chat, no al aceptar o rechazar las cookies analíticas |

El código de rechazo también borra una cookie llamada _gid si existiera. Esa cookie es típica de Universal Analytics, no de GA4, y no se declara aquí como cookie que el sitio instale.

No se declara en uso Cloudflare Web Analytics (el CSP lo permite, pero el beacon no aparece en el HTML de la preview).

## Consent Mode v2 y Google Analytics

Antes de cargar cualquier script de Google, el archivo /consent.js de la preview ejecuta Consent Mode v2 con todas las señales en denied: ad_storage, ad_user_data, ad_personalization y analytics_storage. El script gtag/js de la propiedad G-J87NPL88VJ no se solicita hasta que usted pulsa «Aceptar cookies analíticas».

Si usted acepta:
- se actualiza el consentimiento con analytics_storage en granted, y ad_storage, ad_user_data y ad_personalization siguen en denied;
- se configura GA4 con allow_google_signals: false y allow_ad_personalization_signals: false;
- entonces se carga https://www.googletagmanager.com/gtag/js?id=G-J87NPL88VJ.

Si usted rechaza, no se carga nada de Google y, si ya se habían instalado, se borran las cookies _ga, las que empiezan por _ga_ y, si existiera, _gid.

## Cómo aceptar, rechazar o cambiar su decisión

En su primera visita (si aún no hay una decisión guardada) aparece el aviso de cookies, con los botones «Aceptar cookies analíticas» y «Rechazar cookies analíticas». Puede cambiar o retirar su consentimiento en cualquier momento desde «Preferencias de cookies» en el pie de página (en las páginas en inglés, «Cookie preferences»). Ese control llama a window.rutinhqConsent.open(). Al rechazar o retirar el consentimiento, el sitio deja de cargar Google Analytics y borra las cookies analíticas de este sitio. También puede bloquear o borrar cookies y datos de sitio desde la configuración de su navegador.

Para consultas sobre esta política o para ejercer derechos ARCO, escriba a strategy@rutinhq.com. El domicilio del responsable sigue como [FALTA: domicilio del responsable, lo exige la LFPDPPP; CORTEX lo plantea a Capo] en el aviso de privacidad.
