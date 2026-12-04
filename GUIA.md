# OCR de Programas Sociales: resumen ejecutivo de la demo

## En una línea

Un documento que hoy un revisor abre y lee a mano, el sistema lo lee en segundos y lo entrega **ya comparado contra el expediente**,
con una calificación de 0 a 100 y la razón. La persona sigue decidiendo: el OCR nunca aprueba por sí solo.



## Cómo lee el sistema cada documento

| Calificación | Qué significa | Qué hace el revisor |
|---|---|---|
| **Verde** (85 o más) | Es el documento correcto y sus datos coinciden con el expediente | Valida con un clic |
| **Ámbar** (65 a 84) | Se lee, pero un dato no cuadra o no se pudo verificar | Lo revisa a mano |
| **Rojo** (menos de 65) | Ilegible, de otro tipo o con datos de otra persona | Pide una corrección; el sistema sugiere cuál |

El umbral de 85 es configurable por programa.

## Qué se midió

Más de 1,500 documentos reales de prueba, de ocho tipos: INE, CURP, comprobante de domicilio, boleta, kárdex, predial, carta compromiso y recibo de beca.

| Pregunta | Resultado |
|---|---|
| ¿Reconoce qué documento es? | Entre 82 % y 100 %. Boleta y carta, 100 %; CURP, 99 %; recibo de beca, 98 %; predial, 96 %; INE, 95 %; comprobante, 92 %; kárdex, 82 % |
| ¿Lee la CURP? | 99 % en la constancia (casi todas son PDF digitales limpios, el caso fácil), 93 % en la boleta escaneada y 92 % en la INE (encuentra una CURP completa y válida) |
| ¿Cuántos pasan directo a verde? | 98 % de las constancias de CURP y 92 % de las boletas, cuando el documento es de la persona del expediente |
| ¿Aprueba por error el documento de otra persona? | **Casi nunca.** En más de 9,000 comparaciones con datos de otra persona hubo un solo caso: una boleta que traía escrita la CURP de la otra persona |
| ¿Cuánto tarda? | En el servidor de pruebas, de 7 a 20 segundos por documento y hasta unos 22 en un PDF de tres páginas. Es un servidor gratuito y de poca potencia: **no representa producción**. En un equipo propio de 6 núcleos tardó de 2 a 5 segundos por página |

Dos cifras se leen con cuidado. El reconocimiento del tipo se ajustó con los mismos documentos con los que se midió, así que es optimista. Y la lectura de la INE y de la boleta se midió contra datos que el propio sistema extrajo de otros documentos, no contra una captura manual.

## Lo que se decidió en el diseño

- **El documento del tutor se compara contra el tutor.** Una INE o un comprobante casi siempre son del padre o la madre, no del alumno. Si no se captura al titular, el sistema marca "el nombre no coincide", que es lo correcto.
- **La carta compromiso siempre la revisa una persona.** Su nombre y firma son manuscritos; nunca pasa de 84.
- **Un PDF puede traer varios documentos.** El sistema busca la INE entre una INE, una CURP y una carta que vengan juntas.
- **El comprobante de domicilio vale 3 meses.** Los de prueba son de años anteriores, así que en la demo salen vencidos (ámbar).

## Lo que todavía no se puede afirmar

- **Domicilio y fecha de emisión.** La fecha se encuentra en el 97 % de los comprobantes y el domicilio en el 80 % de las INE, pero no se midió si lo leído es correcto.
- **Volumen real de una apertura masiva.**

El motor elegido tiene licencia libre. Se evaluaron otros tres y se descartaron por restricciones comerciales en su licencia o por requerir tarjetas gráficas, que no caben en el entorno de producción previsto.

## Ver la demo en 5 minutos

La clave te la comparte el equipo técnico. Abre «Conexión con la API», pégala y espera el punto verde. Analiza un ejemplo antes de presentar, porque el primer análisis tras un rato sin uso tarda más.

1. **Comprobante vigente del tutor.** Verde: todo coincide.
2. **Comprobante contra el alumno.** Rojo: mismo documento, otra persona.
3. **INE borrosa.** Rojo, con la corrección que se le pediría al ciudadano.
4. **PDF con INE, CURP y carta.** Verde: encontró la INE en la página 2.
5. **Comprobante vencido.** Ámbar (78). Baja el umbral del programa a 70: pasa a verde y se habilita «Validar score alto».

Las acciones del revisor son simuladas. Los archivos viajan por HTTPS a la API de pruebas y se analizan en memoria, sin guardarse.
