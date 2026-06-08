# UV AQI App ☀️🌫️

Aplicación móvil (Expo / React Native) que muestra **índice UV** y **calidad del aire (AQI)** a partir de mediciones reales de sensores, con mapa, recomendaciones de salud, historial y alertas configurables.

Los datos provienen del backend **LINKA / AireLibre** (`https://api.airelib.re`), que recibe mediciones de PM y UV desde dispositivos ESP32.

---

## ✨ Funcionalidades

- **Inicio** — UV y AQI actuales por ubicación, máximos diarios recientes y tendencia de las últimas horas.
- **Mapa** — sensores georreferenciados con marcadores por nivel de UV y alertas visuales al superar umbrales.
- **Recomendaciones ("Para ti")** — consejos de protección solar y calidad del aire según las condiciones actuales, más un "kit de supervivencia" para el día.
- **Historial** — mediciones de las últimas 24 h y de la semana, con promedios y detalle diario.
- **Alertas y perfil** — umbrales de UV/AQI configurables, notificaciones push y sesión de usuario.

---

## 🗂️ Estructura del proyecto

```
UV_AQI_APP/
├── client/                 # App Expo / React Native (código principal)
│   ├── app/(tabs)/         # Pantallas: index, explore (mapa), paraTi, historyScreen
│   ├── services/
│   │   ├── weatherService.ts   # Integración con el backend LINKA/AireLibre (/api/v1)
│   │   ├── api.ts              # Cliente axios para auth/usuario (backend aparte)
│   │   └── userSettings.ts     # Preferencias del usuario
│   ├── utils/aqi.utils.ts  # Conversión PM2.5 → AQI (cortes EPA) y niveles
│   ├── types/enviroment.ts # Tipos del API LINKA (MeasurementIn/Out, etc.)
│   ├── hooks/ components/   # Hooks y UI reutilizable
│   └── .env                # Variables de entorno (no versionar credenciales)
└── apikey.py               # Script Python de ejemplo para consultar el API
```

---

## 🔌 Backend LINKA / AireLibre

La app consume `https://api.airelib.re/api/v1`. Endpoints usados (ver `client/services/weatherService.ts`):

| Método | Endpoint            | Uso en la app                                            |
| ------ | ------------------- | -------------------------------------------------------- |
| GET    | `/measurements`     | Mediciones por zona/tiempo (filtros lat, lng, distancia, start, end) |
| GET    | `/aqi`              | AQI (desde PM2.5) de la última medición de cada sensor   |
| GET    | `/stats`            | Promedio/máx/mín por sensor                              |
| GET    | `/status`           | Estado del servicio y la base de datos                   |
| GET    | `/providers`        | Lista de proveedores                                     |
| POST   | `/measurements`     | Envío de mediciones (requiere `X-API-Key`)               |

Todas las llamadas envían el header **`X-API-Key`** cuando está configurada.

> **Nota:** AireLibre entrega datos reales ya registrados (no hay pronóstico a futuro) y no mide ozono. El AQI se calcula desde PM2.5 con los puntos de corte de la EPA, igual que el endpoint `/aqi`.

---

## 🚀 Puesta en marcha

Requisitos: Node.js LTS, npm y [Expo](https://docs.expo.dev/). Para Android/iOS nativo, sus respectivos SDK.

```bash
cd client
npm install
npx expo start -c   # -c limpia la caché (importante tras cambiar el .env)
```

Luego abrí la app en un emulador Android, simulador iOS, Expo Go o la web.

### Scripts disponibles (`client/`)

| Comando             | Acción                          |
| ------------------- | ------------------------------- |
| `npm start`         | Inicia el servidor de Expo      |
| `npm run android`   | Compila y abre en Android       |
| `npm run ios`       | Compila y abre en iOS           |
| `npm run web`       | Abre la versión web             |
| `npm run lint`      | Linter                          |

---

## ⚙️ Variables de entorno (`client/.env`)

```bash
# Backend de mediciones (LINKA / AireLibre)
EXPO_PUBLIC_LINKA_API_URL=https://api.airelib.re
EXPO_PUBLIC_LINKA_API_KEY=<tu_api_key>

# Backend de auth / usuario (separado)
EXPO_PUBLIC_API_URL=http://192.168.100.11:3000

# Google Sign-In
EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=...
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=...
```

> ⚠️ Las variables con prefijo `EXPO_PUBLIC_` se incluyen en el bundle del cliente y quedan visibles. No coloques secretos que deban permanecer privados.

---

## 🛠️ Tecnologías

Expo Router · React Native · TypeScript · axios · react-native-maps · react-native-chart-kit · expo-notifications · expo-location · expo-secure-store.
