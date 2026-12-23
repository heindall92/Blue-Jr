# Hoja de ruta

Blue-Jr resuelve un problema: **la paradoja de la experiencia** del primer empleo en un SOC. Cada versión se mide por si acerca a un junior a poder decir «esto lo he hecho».

## 0.1.0 · Primera semana (hecho)

- [x] Cinco turnos de ocho alertas con registros, ruido y una intrusión enlazada.
- [x] Ticket corregido con nota, lo esperado y explicación; relevo de turno.
- [x] Historial exportable en Markdown y copia JSON importable y saneada.
- [x] ES/EN, claro y oscuro, móvil, CSP por hashes, axe sin infracciones.

## 0.2.0 · Portada, movimiento y modo oscuro (hecho)

- [x] Portada con consola en directo y tarjetas de estadísticas.
- [x] Movimiento acotado: entrada en menos de 450 ms, comprobado en el e2e.
- [x] Lateral plegable con píldora deslizante y gesto por sección.
- [x] Oscuro sin negro ni blanco puros y tipografía Outfit; axe sin infracciones.

## 0.3.0 · El entrenador (hecho)

- [x] Guía de investigación por familia de alertas (triaje, falsos positivos, análisis y respuesta), inspirada en las de Elastic Security.
- [x] Árbol «¿escalo o no?» con las cinco salidas de un nivel 1, su porqué y un ejemplo ajeno a los casos.
- [x] Entidades para pivotar (cuentas, IP y equipos) y tareas del incidente que se marcan solas.
- [x] Práctica diaria: XP, meta, racha, niveles, insignias y siguiente alerta, derivados de los tickets.
- Aceptación cumplida: ninguna guía cita datos de un caso y la acción correcta de cada caso está entre las salidas de su guía (`tests/casos.test.mjs`); el e2e recorre guía, pivote, tareas, XP, las cinco salidas del árbol e insignias; axe sin infracciones.

## 0.4.0 · El nivel 1 en la era de la IA (hecho)

Sale de la [investigación de noviembre de 2026](docs/investigacion-juniors.md).

- [x] Turno de revisión del agente de IA: diez alertas con veredicto, acción, confianza, razonamiento y comprobaciones del agente; cuatro aciertos y seis errores típicos (contexto, omisión, alucinación, persona, fuente única).
- [x] Triaje rápido diario con repaso espaciado (1, 2, 4, 7 y 14 días); solo la primera ronda del día suma XP.
- [x] Insignias «Revisor de IA» y «Reflejos»; la XP y la racha cuentan toda la práctica.
- Aceptación cumplida: el agente solo cita lo que existe en los registros salvo cuando alucina, y hay al menos un caso de cada tipo de error (`tests/casos.test.mjs`); saneado de revisiones, repaso y triaje importados (`tests/engine.test.mjs`); e2e de la revisión y del triaje rápido; axe sin infracciones en las vistas nuevas.

## 0.5.0 · Comunicar y pedir ayuda (hecho)

- [x] «Comunícalo»: escalado a N2 (qué, cuándo, quién, evidencia, acción y prioridad) y aviso a dirección (sin jerga, impacto, situación, petición y brevedad), corregidos en local con una lista de criterios y un ejemplo por caso.
- [x] «Pregunta al N2»: tres preguntas por turno a una mentora, con coste en XP y respuesta congelada al preguntar.
- [x] Insignia «Comunicador» y mensajes completos en el historial exportable.
- Aceptación cumplida: cada criterio tiene prueba con un texto bueno y uno malo, y los ejemplos de los 27 casos escalados cumplen su propia corrección en los dos idiomas (`tests/engine.test.mjs`); nada sale del navegador; axe sin infracciones.

## 0.6.0 · Del ticket a la entrevista (hecho)

- [x] «Defiende tu ticket»: tres preguntas de entrevista sobre la decisión propia (veredicto frente a la alternativa, acción frente a la alternativa y la línea que se daría al N2); si la decisión fue un error, la pregunta pide reconocerlo y decir qué se haría ahora. Corrección local por criterios, respuesta de ejemplo por caso, 15 XP e insignia «Lista para la entrevista».
- [x] Exportar cada ticket (o todos) como historia STAR para **Astrolabio** en el sobre `yrd-ecosistema` (tipo `historias`, `app: "blue-jr"`); Astrolabio 0.8.2 la suma a las historias propias sin borrar nada.
- [x] Historial imprimible de una página A4 por turno con tickets, sin librerías: la hoja de impresión del navegador.
- Aceptación cumplida: el mismo archivo de ejemplo (`tests/fixtures/historias-blue-jr.json`, generado por `scripts/ejemplo-star.mjs`) se prueba en los dos repositorios; aquí, que es lo que genera el motor y que las 80 historias posibles (40 casos × 2 idiomas) caben en lo que acepta Astrolabio; allí, el saneado sin pérdidas y la importación e2e. El PDF se verifica con `pdfinfo` (páginas y A4) y `pdftotext` (un turno por página) en la CI.

## 0.7.0 · Contexto español (hecho)

- [x] Brechas y avisos: diez expedientes con RGPD (registro, AEPD en 72 horas y personas afectadas), ENS, INCIBE-CERT y CCN-CERT, y nota para el DPD.
- [x] Mi plan: catorce sesiones en días reales, con calendario y `.ics`.
- [x] Importar con comparación, zona de soltar y deshacer.
- Aceptación cumplida: reglas legales comprobadas entre sí y resueltas con sus fuentes (`tests/avisos.test.mjs`, `docs/fuentes-avisos.md`); ninguna respuesta fija aprueba el conjunto; e2e de punta a punta y axe sin infracciones.
- Pendiente: revisión de los diez expedientes por un DPD o un abogado, y volver a contrastar las normas si se aprueban el paquete digital europeo o la ley española de NIS2.

## Más adelante

- Turnos con reloj (SLA por severidad y alertas que llegan mientras trabajas): baja de prioridad porque SOCSimulator y TryHackMe ya lo tienen.
- Segunda semana: nube y SaaS (Microsoft 365, AWS CloudTrail, Kubernetes, GitHub, Okta).
- Otros puestos de entrada: GRC junior y soporte y sistemas, con el mismo motor.
