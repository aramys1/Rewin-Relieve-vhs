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
`oracle/SqlRunner.java` con el jar
`%USERPROFILE%\.m2\repository\com\oracle\database\jdbc\ojdbc11\23.3.0.23.09\ojdbc11-23.3.0.23.09.jar`.
El Java se elige según la versión de `target\classes`: primero `JAVA_BIN`, luego
los JDK instalados junto al `JAVA_HOME`, después el propio `JAVA_HOME` y por
último el `java` del PATH. Así no falla si el `JAVA_HOME` del equipo es anterior
al JDK 25 que compiló el proyecto. Si ninguno sirve, define `JAVA_BIN` con la
ruta completa a un JDK 25 o superior.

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

No ejecutes k6 mientras corre Playwright: ambos usan el mismo Tomcat y la misma
Oracle remota, y la competencia dispara la latencia (el umbral p95 < 2 s falla
por la carga, no por la aplicación) y puede agotar los tiempos de espera de
Playwright. Primero la suite funcional, después la de carga.

`k6/ejecutar-k6.ps1` agrupa los comandos con distintas vistas de terminal:
`-Modo humo`, `carga`, `completo`, `detallado`, `json`, `resumen`, `interactivo`
y `panel`. Ayuda completa: `Get-Help .\k6\ejecutar-k6.ps1 -Full`.

## Limpieza manual

Si una ejecución se interrumpe durante la limpieza, conserva el valor de
`QA_RUN` y revisa solo los registros con ese prefijo (`QA<QA_RUN>`) en
`Usuario`, `Peliculas`, `Vhs`, `Alquiler`, `Publicacion` y `PeliculasGeneros`.
No borres tablas completas ni vuelvas a insertar los conjuntos de datos.
