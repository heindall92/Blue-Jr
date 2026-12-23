# Brechas y avisos: fuentes y criterios

Consultadas el 23 de diciembre de 2026. Material formativo: no es asesoramiento jurídico y no lo ha revisado un DPD ni un abogado.

## Reglas que aplica la corrección

| Regla | Fuente |
|---|---|
| Una brecha es la destrucción, pérdida, alteración, comunicación o acceso no autorizados a datos personales. Sin datos personales, no hay brecha del RGPD. | [RGPD, art. 4.12](https://www.boe.es/buscar/doc.php?id=DOUE-L-2016-80807) |
| Se notifica a la autoridad en 72 horas desde que se tiene constancia, salvo que el riesgo sea improbable. | RGPD, art. 33.1; [AEPD](https://www.aepd.es/derechos-y-deberes/cumple-tus-deberes/medidas-de-cumplimiento/brechas-de-datos-personales-notificacion) |
| Las 72 horas incluyen fines de semana y festivos y cuentan desde que se sabe que afecta a datos personales. Si falta información, se completa después. | [Guía de brechas de la AEPD](https://www.aepd.es/guias/guia-brechas-seguridad.pdf) |
| El encargado informa al responsable sin dilación indebida; el RGPD no le fija horas. | RGPD, art. 33.2 |
| Toda brecha se documenta, se notifique o no. | RGPD, art. 33.5 |
| Se comunica a las personas si el riesgo es alto. | RGPD, art. 34 |
| Las entidades públicas notifican al CCN los incidentes con impacto significativo (Alto, Muy alto o Crítico en la instrucción técnica de 2018). | [ENS, art. 33.2](https://www.boe.es/buscar/act.php?id=BOE-A-2022-7191); [BOE-A-2018-5370](https://www.boe.es/buscar/doc.php?id=BOE-A-2018-5370) |
| Las organizaciones privadas que prestan servicios a entidades públicas notifican a INCIBE-CERT. | ENS, art. 33.7 |

## De dónde sale cada expediente

La valoración sigue los casos resueltos de las [Directrices 01/2021 del CEPD](https://www.edpb.europa.eu/our-work-tools/our-documents/guidelines/guidelines-012021-examples-regarding-personal-data-breach_en). Se leyó la versión de consulta pública, desde una copia en la web de la autoridad rumana, porque el PDF oficial no estaba accesible; **no se ha cotejado con la versión final adoptada**.

| Expediente | Referencia | Registro | AEPD | Personas |
|---|---|:-:|:-:|:-:|
| N-01 Clientes en una nube personal | Caso 8, agravado: DNI e IBAN en vez de datos de contacto | sí | sí | sí |
| N-02 Portátil cifrado perdido | Caso 10 | sí | no | no |
| N-03 Inyección SQL bloqueada | Art. 4.12: no hay brecha | no | no | no |
| N-04 Buzón leído por una aplicación | Casos 17 y 18 | sí | sí | sí |
| N-05 Correo a un tercero de confianza | Casos 9 y 15 | sí | no | no |
| N-06 Ransomware con copia y sin salida de datos | Caso 1 | sí | no | no |
| N-07 Agenda de contactos de un excomercial | Caso 8 | sí | sí | no |
| N-08 Contraseñas en MD5 sin sal | Contraste con el caso 6 (hash fuerte) | sí | sí | sí |
| N-09 Encargado de un ayuntamiento | Art. 33.2 y ENS, art. 33.7 | lo decide el responsable | lo decide el responsable | lo decide el responsable |
| N-10 Ransomware en un ayuntamiento | Caso 3, agravado por la publicación | sí | sí | sí |

En N-02 se aceptan dos tipos de brecha (disponibilidad y confidencialidad), porque las dos lecturas son defendibles.

## Lo que puede cambiar

- **96 horas.** El paquete digital europeo propone ampliar el plazo y limitar la notificación al riesgo alto. Es una propuesta: la página de la AEPD, modificada el 14 de septiembre de 2026, sigue en 72 horas. [Estado a 16 de octubre de 2026](https://continentalbrief.org/digital-omnibus-gdpr-cookies-data-act-explained).
- **NIS2.** A 30 de noviembre de 2026 España no tenía ley que la aplicase; siguen vigentes el Real Decreto-ley 12/2018 y el Real Decreto 43/2021 ([resumen con enlaces al BOE](https://intruforce.com/es/resources/nis2-espana-estado-de-la-ley), fuente secundaria). Norte Logística no es operador de servicios esenciales.
- **Autoridad autonómica.** Las entidades públicas de Andalucía, Cataluña y el País Vasco notifican a su propia autoridad. N-10 se sitúa en Castilla-La Mancha para que corresponda a la AEPD.
