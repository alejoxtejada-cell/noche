# Noche

App de citas para salir en Lima. Funciona como un feed vertical, pero solo ves a quien hizo check-in **en el mismo local, esta noche**. Los nombres de los locales son ejemplos ficticios.

Hay dos partes:

- `backend`: API en Node.js, Express y SQLite (`node:sqlite`).
- `mobile`: app en React Native con Expo (TypeScript). Corre en Expo Go o en el navegador.

Quien entra con una cuenta usa español (Perú), o el idioma que ya tenía guardado. Al crear una cuenta, el primer paso es elegir idioma, luego la fecha de nacimiento y el signo, y al final la orientación. La orientación sustituye a «a quién te interesa»: gay ve hombres gay o bisexuales, lesbiana ve mujeres lesbianas o bisexuales, heterosexual ve el género binario opuesto si es hetero o bi, y bisexual ve a quien incluye su género. El género «otro» no tiene un opuesto único: heterosexual con «otro» queda abierto a hombres y mujeres, así que encaja con personas bisexuales, no con heterosexuales binarios. Gay y lesbiana siguen significando hombres y mujeres. El feed del mismo local aplica ese filtro y después ordena por compatibilidad de signo. Están español (Perú), inglés, alemán, francés, chino simplificado, portugués, italiano, japonés, coreano, ruso y árabe. Los nombres de los locales no se traducen.

## Requisitos

- Node.js 22 o superior (el backend usa el SQLite que viene con Node)
- npm
- Para el celular: Expo Go actualizado (SDK 58) en la misma red Wi-Fi

## Backend

En una terminal, desde la raíz del proyecto:

```bash
cd backend
npm install
npm run seed
npm run dev
```

La API queda en [http://localhost:4721](http://localhost:4721). `npm run seed` crea los locales de ejemplo, los retratos y las cuentas demo, ya con check-in en Bruma hasta las 6:00 a. m. (hora de Lima). Si el backend ya está corriendo, detenlo antes de volver a sembrar.

### Variables de entorno

Opcionales. Si no existen, se usan estos valores:

| Variable | Default | Para qué |
| --- | --- | --- |
| `PORT` | `4721` | Puerto de la API |
| `JWT_SECRET` | `dev-noche-lima-cambia-esto` | Firma de la sesión |
| `DATABASE_PATH` | `./data/noche.sqlite` | Base SQLite |
| `UPLOAD_DIR` | `./uploads` | Fotos subidas |

Puedes copiar `backend/.env.example` a `backend/.env`.

En Windows (PowerShell) es el mismo flujo: `cd backend`, `npm install`, `npm run seed`, `npm run dev`.

## App

En otra terminal:

```bash
cd mobile
npm install
npx expo start --web --port 4723
```

Abre [http://localhost:4723](http://localhost:4723).

`EXPO_PUBLIC_API_URL` apunta a `http://localhost:4721` en `mobile/.env`. Cámbialo si la API no está en tu máquina.

### Expo Go (iPhone o Android)

1. Averigua la IP de tu computadora en la red local.
   - Mac: `ipconfig getifaddr en0`
   - Windows: `ipconfig` y usa la IPv4 de Wi-Fi
2. En `mobile/.env` pon `EXPO_PUBLIC_API_URL=http://TU_IP:4721`
3. Desde `mobile`, corre `npx expo start` y escanea el QR con Expo Go.
4. El teléfono y la computadora tienen que estar en la misma Wi-Fi. El backend escucha en `0.0.0.0`.

En el emulador de Android la API suele ser `http://10.0.2.2:4721`.

## Cuentas demo

Contraseña de todas: `noche1234`

| Correo | Quién | Para probar |
| --- | --- | --- |
| `lucia@noche.demo` | Lucía, mujer, 27 | Feed de hombres en Bruma |
| `mateo@noche.demo` | Eduard, hombre, 39 | Feed de mujeres en Bruma |
| `alonso@noche.demo` | Alonso, hombre | Match con Camila: él todavía no puede escribir |
| `camila@noche.demo` | Camila, mujer | El otro lado de ese match: ella escribe primero |
| `renata@noche.demo` | Renata, mujer | Chat ya abierto con Diego |
| `diego@noche.demo` | Diego, hombre | Puede responder porque Renata ya escribió |

En el login también hay dos atajos: Lucía y Eduard.

Lucía, Eduard y el resto del grupo de Bruma ya están dentro de **Bruma Social Club (ejemplo)**, en Barranco. Andrea está en Miraflores y Luis en San Isidro, así que no salen en ese feed.

## Probar el flujo completo

1. Crea una cuenta (nombre, edad de 18 o más, género, a quién te interesa, bio y de 1 a 6 fotos). En la web puedes usar **Usar foto de ejemplo**.
2. En Lugares, elige **Bruma Social Club (ejemplo)** y toca **Estoy aquí**.
3. La app pide la ubicación recién ahí, y solo en primer plano.
   - Si estás a menos de 150 m, el check-in queda como **Ubicación verificada**.
   - Si niegas el permiso, aparece **Continuar sin verificar**.
   - Si compartes la ubicación y estás más lejos, no entras: hay que estar en el local.
4. El feed muestra solo a quienes están en Bruma esta noche, salvo tú y las personas a las que ya diste like o pasaste. El interés es mutuo.
5. **Me gusta** y **Pasar**. Si el like es mutuo, hay match.
6. Si en el match hay una lobita, **solo ella puede enviar el primer mensaje**. El lobito ve **Esperando que la lobita escriba** y el campo queda bloqueado. El servidor rechaza el mensaje aunque se saltee la interfaz.
7. Cuando ella escribe, los dos pueden chatear. En un match sin mujer (por ejemplo dos personas de género «otro»), cualquiera puede empezar.
8. Desde el chat se puede **Bloquear** o **Reportar**.

La noche cierra a las **6:00 a. m., America/Lima**. Después de esa hora el check-in deja de valer y la persona sale del feed. Un match sin ningún mensaje expira a las 24 horas. Si alguien escribió, el chat sigue.

Las coordenadas del celular se usan solo para medir la distancia y no se guardan ni se muestran a nadie. Lo único visible es el local.

## Fotografías

Licencia [Pexels](https://www.pexels.com/license/): uso libre, incluso comercial. La atribución no es obligatoria.

- Portada (video en loop, lobo gris mirando a cámara entre la hierba): Gabriele Brancati, [Lupo](https://www.pexels.com/video/lupo-15954020/), licencia Pexels.
- Ícono: Caleb Falkenhagen, [A lone wolf in the woods at night](https://www.pexels.com/photo/a-lone-wolf-in-the-woods-at-night-27270589/).
- Retratos de la demo, también en Pexels: 1239291, 2379004, 1130626, 1858175, 1542085, 1845534, 415829, 1043471, 1222271, 1516680 y 936119.

## Tests del backend

```bash
cd backend
npm test
```

Cubren el cierre del check-in a las 6:00 (Lima), el feed limitado al local y la regla de que la mujer escribe primero, incluida la expiración del match a las 24 horas.
