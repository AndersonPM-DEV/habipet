# 🐾 HabiPet

Aplicación web de seguimiento de hábitos con métricas y una mascota virtual que refleja tu constancia semanal.

**Demo en vivo:** <https://andersonpm-dev.github.io/habipet/> (HTTPS, ideal para probar las notificaciones).

Sin backend, sin dependencias y sin build: HTML + CSS + JavaScript puro. Los datos se guardan en `localStorage`.

## Cómo abrirla

**Opción rápida:** abre `index.html` con doble clic (funciona en Chrome, Safari, Firefox y Edge modernos).

**Opción recomendada** (mejor compatibilidad con notificaciones):

```bash
cd habipet
python3 -m http.server 8000
```

Luego visita <http://localhost:8000>.

## Reglas del producto

- **Máximo 3 hábitos activos.** La app bloquea la creación del cuarto con un mensaje claro.
- Cada hábito puede ser:
  - **Diario:** meta de 7 registros por semana.
  - **N veces por semana:** eliges entre 1 y 7 veces.
- Cada registro completado:
  - suma puntos a la métrica semanal,
  - alimenta a la mascota (snack + animación),
  - actualiza la racha y las acciones de mejora.
- **Salud de la mascota según el cumplimiento:**
  - `≥ 80%` → **¡Saludable!** 💚
  - `50% – 79%` → **Necesita cuidados** 💛
  - `30% – 49%` → **Enfermo** 🧡
  - `< 30%` → **¡Urgencias!** ❤️‍🩹
- Durante la semana el porcentaje se calcula contra las oportunidades transcurridas ("ritmo hasta hoy"). El domingo, al cerrar la semana, el porcentaje coincide con el cumplimiento final real.
- Puedes navegar a semanas anteriores en modo solo lectura para revisar el resultado con el que terminó la mascota.
- **Vista mensual:** dentro de Métricas puedes alternar entre **Semana** y **Mes**. La vista mensual es de solo lectura y muestra cumplimiento, días activos, mejor racha, calendario de actividad y desglose por hábito. La mascota sigue reflejando la semana actual.
  - Meta mensual de un hábito diario: un registro por día activo.
  - Meta mensual de un hábito semanal: `objetivo × días activos / 7`.
- **Recordatorios:** notificación del navegador una vez al día después de la hora configurada, solo si hay hábitos pendientes.
- **Racha:** días consecutivos con al menos un registro (global) y racha por hábito (días o semanas, según el tipo).

## Funciones incluidas

- Panel de mascota con 5 estados visuales y animaciones (feliz, cuidado, enfermo, urgencias, inactivo).
- Anillo de progreso, snacks y racha.
- Acciones de mejora dinámicas: qué falta hoy, cuántos registros faltan para el 80 %, hábito más débil y acceso rápido a recordatorios.
- Calendario semanal por hábito (lunes a domingo), con bloqueo de días futuros.
- Métricas semanales: completados, cumplimiento, racha, gráfica de las últimas 8 semanas y desglose por hábito.
- Métricas mensuales: navegación por mes, calendario de calor, gráfica de los últimos 6 meses y desglose mensual.
- Notificaciones nativas con estado de permiso claro + notificación de prueba.
- Personalización de nombre de la mascota.
- Datos de ejemplo la primera vez para que veas la app funcionando; se pueden borrar desde Ajustes.
- Diseño responsive (móvil, tablet y escritorio) y soporte de `prefers-reduced-motion`.

## Estructura

```
habipet/
├── index.html   # estructura y modales
├── styles.css   # diseño, mascota SVG y responsive
├── app.js       # estado, métricas, render, eventos y notificaciones
└── README.md
```

## Modelo de datos

Se guarda bajo la clave `habipet.v1`:

```js
{
  habits: [
    { id, name, emoji, color, type: "daily" | "weekly", target, createdAt }
  ],
  logs: {
    "<habitId>": { "YYYY-MM-DD": 1 }
  },
  pet: { name },
  settings: { reminders, reminderTime: "20:00", lastNotified }
}
```

## Limitaciones conocidas

- Las notificaciones requieren que la pestaña esté abierta (no hay service worker ni push del servidor). Si cierras la pestaña, no llegarán recordatorios.
- El navegador solo permite pedir el permiso en un contexto seguro: `localhost` o HTTPS. Con `file://` el permiso no es fiable, así que la app lo avisa y bloquea el interruptor de recordatorios.
- El permiso de notificaciones se debe conceder desde Ajustes o desde la acción de mejora. Si el navegador lo bloqueó, hay que desbloquearlo en los ajustes del navegador.
- En iPhone, las notificaciones web requieren añadir la app a la pantalla de inicio (PWA), que queda fuera de esta fase.
- Los datos viven en el navegador y dispositivo actuales; no se sincronizan entre equipos.
- Para producción convendría añadir autenticación, almacenamiento en la nube y notificaciones push reales.

## Ideas siguientes

- Rachas con “día de gracia” configurable.
- Exportación CSV del historial.
- Varias mascotas o evolución por niveles.
- PWA instalable con service worker y recordatorios en segundo plano.
