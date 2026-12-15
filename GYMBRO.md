# Gym-Bro: cómo generar e instalar el APK

App de gym personal, 100 % offline y en español. Es un fork de openGym (AGPL v3).

## Qué necesitás en la PC (una sola vez)

1. **Node.js 20 o más nuevo** y **Git**.
2. **Android Studio** (trae el SDK de Android). Abrilo una vez para que descargue el SDK.
3. **JDK 21**, que viene con Android Studio. Si `java -version` no muestra 21, apuntá
   `JAVA_HOME` al JDK de Android Studio (en Windows es `C:\Program Files\Android\Android Studio\jbr`).

## Generar el APK de debug

```bash
git clone -b mi-app-gym https://github.com/khost-12/opengym
cd opengym/frontend
npm ci
npm run build          # la primera vez baja el dataset (~150 MB) y valida el schema
npx cap sync android
cd android
./gradlew assembleDebug        # en Windows: gradlew.bat assembleDebug
```

El APK queda en `frontend/android/app/build/outputs/apk/debug/app-debug.apk` y pesa unos
60 MB. Lleva adentro las 1.324 animaciones, convertidas a WebP, para funcionar sin internet.
La primera vez, `npm run build` tarda alrededor de un minuto más porque las convierte.

## Instalarlo en el celular

**Por USB:**

1. En el celular: Ajustes → Acerca del teléfono → tocá 7 veces "Número de compilación".
2. Ajustes → Opciones de desarrollador → activá **Depuración por USB**.
3. Conectá el cable, aceptá el aviso en el celular y corré:
   `adb install -r app/build/outputs/apk/debug/app-debug.apk`

**Pasando el archivo:** copiá `app-debug.apk` al celular (por cable, Drive o Telegram),
abrilo y permití **"Instalar apps desconocidas"** para esa app.

## Versión release firmada (se actualiza sin borrar tus datos)

La firma queda **fuera del repo**, en tu carpeta de usuario. Se hace una sola vez, en PowerShell:

```powershell
mkdir $HOME\.gymbro
keytool -genkeypair -v -keystore $HOME\.gymbro\gymbro-release.jks -alias gymbro -keyalg RSA -keysize 2048 -validity 10000
```

Después creá el archivo `$HOME\.gymbro\keystore.properties` con esto, usando las contraseñas que elegiste:

```
storeFile=C:/Users/TU_USUARIO/.gymbro/gymbro-release.jks
storePassword=tu_contraseña
keyAlias=gymbro
keyPassword=tu_contraseña
```

Guardá una copia de `gymbro-release.jks` y de las contraseñas en un lugar seguro. Si las
perdés, no vas a poder actualizar la app sin desinstalarla.

Para compilarla:

```powershell
cd opengym\frontend
npm run build
npx cap sync android
cd android
.\gradlew.bat assembleRelease
```

El APK queda en `android\app\build\outputs\apk\release\app-release.apk`.

**Pasar de debug a release se hace una sola vez y tiene un paso manual,** porque las firmas son distintas:

1. En la app andá a Ajustes y tocá **Exportar copia (JSON)**. Guardá el archivo.
2. Desinstalá Gym-Bro (la versión debug).
3. Instalá `app-release.apk`.
4. Hacé el onboarding rápido y después andá a Ajustes y tocá **Importar copia** para recuperar todo.

De ahí en adelante, cada `app-release.apk` nuevo se instala encima y conserva tus datos.

## Conectar el reloj (Mi Fitness → Health Connect)

1. En **Mi Fitness**: Perfil → Ajustes → Cuentas → **Health Connect**, y activá pasos, sueño, frecuencia cardíaca y entrenamientos.
2. En Gym-Bro: Ajustes → Reloj (o la tarjeta del reloj en Inicio) → **Conectar** y aceptá los permisos.
3. Listo: se sincroniza solo al abrir la app (cada 15 min como máximo) o con ↻ en la pantalla Reloj.

- Necesita **Android 14 o más** (Health Connect viene integrado). Solo lee; nada se escribe ni sale del teléfono.
- La primera vez trae los últimos 30 días. Los entrenos guardados no se modifican: el resumen del reloj va aparte.
- Plugin nativo propio: `android/app/src/main/java/com/khost12/gymbro/HealthPlugin.java` (API de plataforma, sin dependencias nuevas).

## Comandos útiles

- `npm test` corre todos los tests (Vitest).
- `npm run dev` abre la app en el navegador para probar.
- `npm run media` vuelve a bajar y validar los GIFs sin hacer el build.
