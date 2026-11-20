# Email y cuenta: configuración

Brasa manda dos mails: **recuperar contraseña** y **confirmar email**. Los manda por la API HTTP de [Resend](https://resend.com), sin dependencias nuevas (`lib/email/send-email.ts`).

## Variables de entorno

| Variable | Obligatoria | Para qué |
|---|---|---|
| `RESEND_API_KEY` | En producción, sí | Clave de la API de Resend (empieza con `re_`). |
| `EMAIL_FROM` | Recomendada | Remitente, por ejemplo `Brasa <hola@tudominio.com>`. Sin ella se usa `Brasa <onboarding@resend.dev>`, que solo puede mandar a tu propio mail de Resend. |
| `AUTH_RATE_LIMIT` | No | Poné `off` solo para pruebas locales. Por defecto el rate limit está prendido. |

Agregalas en `.env.local` para desarrollo y en Vercel → Settings → Environment Variables para producción.

## Cómo dejar Resend listo (lo hace Nahuel)

1. Crear la cuenta en resend.com.
2. En **Domains**, agregar el dominio de Brasa y cargar en el DNS los registros que muestra (SPF y DKIM). Esperar a que figure *Verified*.
3. En **API Keys**, crear una clave con permiso *Sending access* solo para ese dominio.
4. Cargar `RESEND_API_KEY` y `EMAIL_FROM` (con una dirección de ese dominio) en Vercel.
5. Probar: en `/recuperar`, pedir el link para una cuenta propia.

## Qué pasa sin la clave

- **En desarrollo:** no se manda nada; el mail completo, con el link, aparece en la consola del servidor (`[email:dev] ...`).
- **En producción:** el envío falla y queda un error en los logs (`[auth-email] no se pudo enviar`). La pantalla igual responde lo mismo, para no revelar qué emails tienen cuenta.

## Comportamiento

- **Recuperar contraseña:** `/recuperar` pide el email y siempre responde igual. El link vence en 1 hora y lleva a `/restablecer`. Al cambiar la contraseña se cierran las otras sesiones.
- **Confirmar email:** se manda al registrarse. **No bloquea:** la persona entra igual (así el invitado crea su cuenta en un paso). Para exigirla, cambiar `requireEmailVerification` a `true` en `lib/auth/instance.ts`.
- **Contraseña:** mínimo 8 caracteres, máximo 128 (`lib/auth/password-policy.ts`).

## Rate limit

Se guarda en la tabla `rate_limits`, así funciona en Vercel aunque cada request caiga en otra instancia. Clave: IP + ruta (la IP sale de `x-forwarded-for`, que pone Vercel).

| Ruta (`/api/auth/...`) | Ventana | Máximo |
|---|---|---|
| `/sign-in/email` | 60 s | 5 |
| `/sign-up/email` | 5 min | 5 |
| `/request-password-reset` | 5 min | 3 |
| `/reset-password` | 5 min | 5 |
| `/send-verification-email` | 5 min | 3 |
| Resto | 60 s | 100 |

Al pasarse, la API responde 429 y las pantallas muestran "Hiciste muchos intentos".
