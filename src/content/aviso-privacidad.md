# Aviso de privacidad integral de rutinhq.com

Última actualización: 5 de diciembre de 2026.

## 1. Quién es el responsable de sus datos (art. 15, fracción I)

Rafael Mejía, dueño y operador de RutinHQ, es responsable del tratamiento de los datos personales que usted proporcione o que se generen al usar el sitio www.rutinhq.com.

Domicilio: [FALTA: domicilio del responsable, lo exige la LFPDPPP; CORTEX lo plantea a Capo].

Correo para derechos ARCO, revocación y limitación del uso de sus datos: strategy@rutinhq.com. El responsable atiende esas solicitudes en ese correo.

## 2. Qué datos personales tratamos (art. 15, fracción II)

Dependiendo de cómo se comunique con nosotros, tratamos:

| Cómo llegan los datos | Datos | Observación |
|---|---|---|
| Correo a strategy@rutinhq.com | Nombre, dirección de correo, empresa y cargo si usted los indica, y el contenido de su mensaje | Los envía usted por su iniciativa |
| Agendar una llamada de 30 minutos (enlace a https://calendly.com/rutinhq/30min) | Nombre, correo electrónico, el horario que usted elija y, si usted la responde, la pregunta opcional «Please share anything that will help prepare for our meeting.» La llamada se agenda por Google Meet. | Calendly actúa como encargado cuando usted agenda; lo que recaba en su propio sitio lo trata como responsable. Ver sección 5 |
| Chat «RutinHQ Guide» del sitio (botón «Ask RutinHQ Guide» en la portada en inglés y «Guía RutinHQ» en /es) | El texto que usted escribe en el chat (hasta 16 turnos y 2000 caracteres), la página y el idioma, y una comprobación de que usted es una persona (Cloudflare Turnstile: al abrir el chat, el token y la dirección IP se envían a la verificación de Cloudflare). Esos datos los procesa una Pages Function en POST /api/guide, con Cloudflare Workers AI (modelo @cf/meta/llama-3.1-8b-instruct-fp8-fast), sin AI Gateway; Gemini y OpenAI no están activos. La dirección IP también se usa como clave de un límite de uso (20 solicitudes POST cada 10 minutos) y se conserva en caché o en memoria unos 10 minutos, sin base de datos. El correo del visitante solo se trata si la persona lo escribe en el chat o si hay una intención de compra; en ese caso se arma un resumen del lead (preguntas, un extracto de hasta 900 caracteres, el producto, la página y el idioma) que se entrega por correo a strategy@rutinhq.com. No hay base de datos propia (sin KV, D1 ni R2). Los logs de la Function no guardan el texto ni la IP. Cloudflare declara, para Workers AI, retención cero de entradas y salidas y que no entrena con ellas (https://developers.cloudflare.com/workers-ai/platform/data-usage/); guarda metadatos operativos, como el conteo de tokens. [ASK: retención de los logs de Cloudflare Pages; y si en producción está activo un webhook opcional de leads (GUIDE_LEAD_WEBHOOK_URL), que el repositorio indica como probablemente no activo.] [ASK: retención de logs de borde, WAF y Logpush de Cloudflare.] | No escriba en el chat datos que no quiera compartir |
| Cookies analíticas de Google Analytics 4 (propiedad G-J87NPL88VJ), solo si usted las acepta | Identificador en línea (cookies _ga y _ga_J87NPL88VJ), páginas visitadas, duración de la visita, tipo de dispositivo y navegador, país o ciudad aproximados, fuente de la visita. Según la ayuda de Google Analytics (respuesta 11598602) y VIBECODER, 5 dic 14:20 PT, en GA4 las direcciones IP se usan para geolocalización y se descartan; no se registran. Retención configurada en la propiedad 566985155: 2 meses para eventos y 14 meses para datos de usuario, con reinicio si hay actividad nueva. No hay vínculo con Google Ads. En la preview, Google Signals y la personalización de anuncios quedan apagados (allow_google_signals: false y allow_ad_personalization_signals: false; tras Aceptar, ad_storage, ad_user_data y ad_personalization siguen en denied). | El script de GA4 no se carga hasta que usted acepta. Ver la Política de cookies |

Datos personales sensibles: no solicitamos datos sensibles (por ejemplo salud, origen étnico, creencias, preferencia sexual). Le pedimos no enviarlos. Si los recibimos sin pedirlos, no los usaremos. (art. 2, fracción VI y art. 8)

[ASK: ¿RutinHQ obtiene datos de contacto de prospectos de otras fuentes (directorios, sitios web públicos, bases) para prospección propia? Si es así, ese tratamiento necesita un aviso propio o un apartado adicional (art. 17). No se incluyó porque no consta en el sitio.]

## 3. Para qué usamos sus datos (art. 15, fracción III)

Finalidades necesarias (no requieren su consentimiento adicional porque son indispensables para atender su solicitud, art. 9, fracción IV):
1. Responder los mensajes que usted envíe por correo o por el chat.
2. Agendar, realizar y dar seguimiento a la llamada de 30 minutos que usted solicite.
3. Conservar constancia de la comunicación para atender dudas o reclamaciones posteriores.
4. Proteger el sitio contra uso automatizado o abusivo: Cloudflare Turnstile en el chat y un límite de uso del chat basado en la dirección IP (20 solicitudes POST cada 10 minutos, en caché o memoria unos 10 minutos, sin base de datos).

Finalidades que requieren su consentimiento:
5. Estadística y mejora del sitio con Google Analytics 4 (propiedad G-J87NPL88VJ): solo si usted pulsa «Aceptar cookies analíticas». Si pulsa «Rechazar cookies analíticas», no se carga Google Analytics ni se instalan esas cookies, y el sitio funciona igual. Si las acepta, sus datos de uso se envían a Google LLC (Estados Unidos). Aceptar concede solo la medición (analytics_storage); las señales de anuncios permanecen denegadas y Google Signals está apagado.

Finalidades secundarias de mercadotecnia: [ASK: confirmar que RutinHQ no usa estos datos para boletines, promociones ni prospección. Si no los usa, publicar la frase «No usamos sus datos para finalidades secundarias de mercadotecnia». Si los usa, listarlas aquí y dar un medio para negarse].

## 4. Cómo limitar el uso o la divulgación de sus datos (art. 15, fracción IV)

- Cookies analíticas: use el botón «Rechazar cookies analíticas» o abra «Preferencias de cookies» en el pie de página para cambiar su decisión o retirar su consentimiento cuando quiera. Al retirarlo, el sitio deja de cargar Google Analytics y borra las cookies analíticas de este sitio. También puede bloquear o borrar cookies desde la configuración de su navegador.
- Datos de contacto: escriba a strategy@rutinhq.com indicando que desea dejar de recibir mensajes o que se limite el uso de sus datos.
- Revocación del consentimiento (art. 7, último párrafo): puede revocarlo en cualquier momento sin efectos retroactivos. Para las cookies analíticas, el mecanismo es «Preferencias de cookies» en el pie de página; para lo demás, escriba a strategy@rutinhq.com.

## 5. Con quién compartimos sus datos (arts. 35 y 36)

RutinHQ no vende sus datos personales.

Encargados (tratan datos por cuenta de RutinHQ; su comunicación es una remisión, no una transferencia, art. 2, fracciones XII y XX):
- Cloudflare, que presta DNS y proxy, aloja el sitio en Cloudflare Pages (proyecto rutinhq-web), ejecuta las Pages Functions (incluido POST /api/guide), aplica Turnstile en el chat y procesa las respuestas del guía con Cloudflare Workers AI. Se califica como encargado según su DPA (cliente controlador, Cloudflare encargado). Puede tratar datos fuera de México. No se declara en uso Cloudflare Web Analytics: el CSP del sitio permite el script del beacon, pero ese script no aparece en el HTML y no hay evidencia de que esté activo.
- Calendly, cuando usted agenda una llamada. La cuenta verificada es calendly.com/rutinhq y el evento es https://calendly.com/rutinhq/30min («Agenda un diagnóstico · 30 min»). Se califica como encargado según su DPA (cliente controlador, Calendly encargado). El tratamiento puede ocurrir en Estados Unidos. Lo que usted ve y deja en el sitio de Calendly, Calendly lo trata como responsable propio, bajo su aviso. En rutinhq.com solo hay un enlace; el sitio no incrusta el widget. [ASK: el plan de la cuenta de Calendly no consta en el conector de tipos de evento].

Google LLC (Google Analytics 4, propiedad G-J87NPL88VJ / 566985155) no se lista como encargado hasta confirmar los ajustes de compartición y los términos de tratamiento. No hay vínculo con Google Ads. En la preview, Google Signals está apagado. Hasta entonces, este aviso lo trata de forma conservadora como tercero.

Cláusula de transferencia (art. 35, párrafo segundo). Si usted pulsa «Aceptar cookies analíticas», consiente que sus datos de uso se comuniquen a Google LLC, en Estados Unidos, para medir el uso del sitio (finalidad 5). Si no acepta, o si retira su consentimiento desde «Preferencias de cookies» en el pie de página, no se comunica ningún dato a Google y esa finalidad no se realiza.

[ASK: esta cláusula del art. 35 sobra si, al revisar los ajustes de compartición y los términos de tratamiento de la propiedad G-J87NPL88VJ, Google resulta solo encargado. En ese caso se sustituye por: «Google trata esos datos de uso por cuenta de RutinHQ conforme a sus términos de tratamiento de datos.» Este sitio no tuvo revisión de GTM Legal; el criterio se aplicó por analogía con gutierrezlegal.mx.]

No transferimos sus datos a otros terceros distintos de un encargado, salvo los casos del art. 36 de la Ley (por ejemplo cuando lo exija una autoridad competente) y, mientras Google se trate como tercero, la comunicación descrita en la cláusula anterior, solo si usted la acepta.

## 6. Derechos ARCO y cómo ejercerlos (art. 15, fracción V; arts. 21 a 34)

Usted tiene derecho a Acceder a sus datos, Rectificarlos, Cancelarlos u Oponerse a su tratamiento. El ejercicio de uno no es requisito para ejercer otro, y es gratuito (solo pueden cobrarse costos de reproducción o envío, art. 34).

Cómo: envíe su solicitud a strategy@rutinhq.com o, por escrito, al domicilio del responsable ([FALTA: domicilio del responsable, lo exige la LFPDPPP; CORTEX lo plantea a Capo]). La solicitud debe contener (art. 28):
1. Su nombre y un domicilio o medio para recibir la respuesta.
2. Documentos que acrediten su identidad o la de su representante.
3. Descripción clara de los datos sobre los que busca ejercer el derecho (no es necesaria para el acceso).
4. El derecho que desea ejercer o lo que solicita.
5. Cualquier elemento que ayude a localizar sus datos. Para rectificar, indique las modificaciones y aporte el documento que las respalde.

Plazos (art. 31; los «días» son hábiles, art. 2, fracción VIII): le responderemos en máximo 20 días contados desde que recibamos la solicitud; si procede, la haremos efectiva en los 15 días siguientes. Los plazos pueden ampliarse una sola vez por un periodo igual, cuando las circunstancias lo justifiquen.

Si no está conforme con la respuesta, o no la recibe, puede presentar una solicitud de protección de datos ante la Secretaría Anticorrupción y Buen Gobierno dentro de los 15 días siguientes a la respuesta (art. 40). Sitio de la Secretaría: https://www.gob.mx/buengobierno

## 7. Medidas de seguridad (art. 18)

Aplicamos medidas de seguridad administrativas, técnicas y físicas para proteger sus datos contra daño, pérdida, alteración, destrucción o uso no autorizado. En el sitio se observó, el 5 dic 2026, el uso de HTTPS con HSTS, cabeceras de seguridad (CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy y Permissions-Policy) y el servicio de Cloudflare. Si ocurre una vulneración que afecte de forma significativa sus derechos patrimoniales o morales, se lo informaremos de inmediato (art. 19). No se listan otras medidas para no prometer de más.

## 8. Cookies y tecnologías similares

El sitio usa cookies analíticas de Google Analytics 4 (propiedad G-J87NPL88VJ) solo si usted las acepta. El detalle está en la Política de cookies de este sitio. El aviso de cookies aparece en su primera visita. Puede rechazarlas o retirar su consentimiento en cualquier momento desde «Preferencias de cookies» en el pie de página; al retirarlo, el sitio deja de cargar Google Analytics y borra esas cookies. También puede bloquear o borrar cookies desde su navegador.

En la preview verificada el 5 dic 2026, el consentimiento se gestiona con Consent Mode v2: por defecto todas las señales quedan denegadas, el script de GA4 no se carga hasta que usted acepta, Aceptar concede solo la medición (analytics_storage) y deja denegadas ad_storage, ad_user_data y ad_personalization, y Google Signals queda apagado. La decisión se guarda en localStorage con la clave rutinhq_consent_v1.

## 9. Cambios a este aviso (art. 15, fracción VI)

Publicaremos cualquier cambio en esta página, con la fecha de actualización. Para consultas sobre este aviso, escriba a strategy@rutinhq.com.

## 10. Autoridad

La autoridad que vigila el cumplimiento de la Ley es la Secretaría Anticorrupción y Buen Gobierno (art. 2, fracción XV, y arts. 38 y 39).