# Pruebas de Rewind & Relive

Suite de 21 casos funcionales con **Playwright** y pruebas de carga con **k6**.
Cada caso de mutación crea datos temporales con el prefijo `QA<QA_RUN>` y los
elimina al terminar; la limpieza nunca toca los datos de Presentación.

## Requisitos

- Aplicación desplegada en Tomcat 10.1 y accesible en
  `http://localhost:8082/ProyectoProgramacionFinal-1.0-SNAPSHOT/`
- Java 25 y el proyecto compilado (`..\mvnw.cmd clean package`), porque las
  comprobaciones de Oracle reutilizan `target\classes` y el driver ojdbc11
- Node.js con npm, Playwright y Chromium
- k6 (solo para las pruebas de carga)

## Instalación

```powershell
cd .\pruebas-e2e
npm ci
npx playwright install chromium
```

`npm ci` se usa cuando existe `package-lock.json`; si se agregaron dependencias,
ejecuta `npm install` para regenerarlo.

## Configuración

Las variables se leen de `pruebas-e2e\.env` (no se versiona) o de la terminal.
Copia `.env.example` como `.env` si necesitas cambiar la URL o las cuentas.

| Variable | Valor por defecto |
| --- | --- |
| `BASE_URL` | `http://localhost:8082/ProyectoProgramacionFinal-1.0-SNAPSHOT/` |
| `PRA_PASSWORD` | `Presenta26!` |
| `PRA_CLIENT_A` … `PRA_ADMIN` | cédulas `2-5738-8201` … `2-5738-8205` |
| `PRA_ABSENT` | `2-5738-8302` (debe seguir sin existir) |
| `QA_PASSWORD` | `QApass2026!` |
| `QA_RUN` | se genera automáticamente si no se define |

Las comprobaciones de Oracle usan `helpers/oracle.ts`, que ejecuta
`oracle/SqlRunner.java` con el `JAVA_HOME` activo y el jar
`%USERPROFILE%\.m2\repository\com\oracle\database\jdbc\ojdbc11\23.3.0.23.09\ojdbc11-23.3.0.23.09.jar`.
Si Java no está en el PATH, define `JAVA_BIN` con la ruta completa.

## Ejecutar

```powershell
npx playwright test                 # los 21 casos
npx playwright test -g "CP-01-01"   # un caso
npx playwright test -g "CP-03-0[13]" # devolución y doble devolución juntas
npx playwright test --headed        # ver el navegador
npx playwright show-report          # informe HTML de la última ejecución
```

CP-03-03 depende del alquiler que devuelve CP-03-01: no lo ejecutes aislado.
El informe queda en `playwright-report\index.html` y las trazas de fallos en
`test-results\`.

## Carga con k6

```powershell
Remove-Item Env:LOAD -ErrorAction SilentlyContinue
k6 run --summary-export k6-smoke-summary.json k6/consultas.js

$env:LOAD='moderate'
k6 run --summary-export k6-moderate-summary.json k6/consultas.js
Remove-Item Env:LOAD
```

El script consulta catálogo, busca `PRA_MOVIE_A`, inicia sesión con
`PRA_CLIENT_A` y consulta su historial. No crea cuentas ni alquileres.

## Limpieza manual

Si una ejecución se interrumpe durante la limpieza, conserva el valor de
`QA_RUN` y revisa solo los registros con ese prefijo (`QA<QA_RUN>`) en
`Usuario`, `Peliculas`, `Vhs`, `Alquiler`, `Publicacion` y `PeliculasGeneros`.
No borres tablas completas ni vuelvas a insertar los conjuntos de datos.
