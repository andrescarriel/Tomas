---
name: game-science-validation
description: Valida los hechos científicos, el modelo simplificado y los conceptos erróneos de un juego de Mundo Explorador. Úsala antes de programar un juego nuevo y antes de publicar cualquier texto que explique cómo funciona algo.
---

# Validación científica

Para cada juego, responde y registra en `docs/scientific-sources.md` (sección `## <id>`):

- **Cierto:** los hechos que el juego afirma, cada uno comprobable.
- **Simplificado:** qué omite el modelo y con qué números inventados. Una simplificación es válida si la *dirección* del efecto es real y no hay que desaprenderla después.
- **Evitado:** conceptos erróneos comunes que el juego no debe reforzar.
- **Ojo en casa:** dónde el experimento real puede dar un resultado distinto al del juego.

## Reglas
1. Revisa cada texto de `api.say` y `api.discover`: ¿es literalmente cierto? Cambia "siempre/nunca" por lo que realmente ocurre.
2. Si algo invisible se dibuja (vapor, fuerzas), la tarjeta lo dice.
3. Hechos no elementales o cifras: consulta una fuente (NASA Climate Kids, USGS, NOAA, Exploratorium, libro de texto) y anota URL y fecha. Si no se pudo consultar, escribe "no verificado" — no inventes citas.
4. Si el modelo contradice lo que el niño verá en la misión en casa, cambia el modelo o la misión.
5. Cuerpo humano, salud, seguridad: solo con fuente verificada y nunca instrucciones que impliquen riesgo.
