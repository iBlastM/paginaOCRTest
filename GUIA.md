# Guía de la página de demo del OCR

## Para qué sirve

Muestra el módulo de OCR de Programas Sociales tal como lo usaría el revisor: subes un documento, la API lo lee y la página
presenta el **score**, qué **coincide con el expediente**, los **datos que leyó** y la **corrección sugerida** si hace falta.
Sirve para enseñar y probar el OCR, no es parte del sistema final.

El OCR asiste y las personas deciden: la página nunca "aprueba" nada. Las acciones del revisor («Validar», «Pedir corrección»,
«Rechazar») son simuladas y solo dejan una línea en «Esta sesión».

## Cómo usarla

1. **Conecta.** Abre «Conexión con la API», pega la clave (está en `ocr-service/.env.vercel.local`) y espera el punto verde
   «API lista». La clave se queda solo en esa pestaña.
2. **Escribe el expediente.** Es lo que el sistema ya sabe de la persona. Para documentos del tutor (INE, comprobante,
   predial) deja marcada la casilla del **titular** y escribe su nombre y CURP.
3. **Elige el documento.** Selecciona el *tipo*, sube el archivo (PDF, JPG o PNG, hasta 4 MB) o toca uno de los 7 ejemplos de la página.
4. **Analiza.** Toca «Analizar documento». Una imagen sencilla tarda unos 7 s; un documento escaneado real, entre 10 y 20 s; un PDF de varias páginas, hasta unos 25 s. El primero
   tras un rato sin uso puede tardar más porque la API despierta.
5. **Lee el resultado.**

| Color | Score | Qué significa |
|---|---|---|
| Verde | ≥ al umbral (85) | Coincide con el expediente. El revisor puede usar «Validar score alto». |
| Ámbar | 65 hasta el umbral | Legible, pero un dato no cuadra o no se pudo verificar. Se revisa a mano. |
| Rojo | < 65 | Ilegible, de otro tipo o con datos distintos. Normalmente se pide corrección. |

Mueve **Umbral del programa** para ver cómo cambia la banda. «Ver petición y respuesta de la API» muestra el JSON exacto.

## Probar con documentos reales de muestra

La carpeta `docsMuestra` (hermana de esta, **no se sube a GitHub**) trae 16 documentos de `docsTest` con nombres neutros.
Su archivo `casos.md` dice, para cada uno, el tipo que elegir, qué escribir en el expediente y el resultado esperado.
Casos útiles para enseñar:

- **Caso 1 a 3:** constancia de CURP y boleta del alumno → verde.
- **Caso 4 a 6:** INE y comprobante del tutor, con el titular marcado. El comprobante sale **ámbar** con la regla de 3 meses
  (ya es viejo) y **verde** si pones vigencia 240.
- **Banda roja:** usa cualquier documento con el nombre de *otra* persona en el expediente.
- **Documentos sueltos:** sin expediente, para ver el tipo detectado y los datos leídos.

## Qué se envía y adónde

El archivo y los datos del expediente van por HTTPS a la API de pruebas (`metrix-ocr-test.vercel.app`, servidor en Estados Unidos),
que los analiza en memoria y no los guarda.

## Si algo falla

| Mensaje | Qué hacer |
|---|---|
| «No se pudo conectar con la API» | Espera unos segundos y toca «Volver a conectar». Si sigue, revisa la dirección. |
| «La clave de la API no es correcta» | Toca «Revisar la clave» y pega la vigente. |
| «El archivo es demasiado grande» | Máximo 4 MB. Las fotos se reducen solas; los PDF no. |
| El resultado dice «no se alcanza a leer» | La imagen es mala (borrosa, oscura, cortada). Es justo la corrección que se pediría al ciudadano. |

## Límites conocidos

- El comprobante de domicilio de la muestra casi siempre sale vencido: son documentos de años anteriores.
- La carta compromiso nunca pasa de 84: su nombre y firma son manuscritos y el OCR no los puede verificar.
- La fecha de emisión y el domicilio se leen bien en la mayoría de los casos, pero no se han medido contra respuestas verificadas.

