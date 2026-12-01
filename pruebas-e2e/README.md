# Pruebas locales de Rewind & Relive

La suite cubre los 21 casos. Los seis casos de mutación crean y eliminan sus propios datos en Oracle; no ejecutan el script de inserción de Práctica. Requieren que Tomcat y la conexión Oracle del proyecto apunten al entorno de pruebas. La limpieza elimina exclusivamente las cédulas y títulos generados para esa ejecución, y revierte si una clave foránea inesperada impide completarla.

En PowerShell, desde esta carpeta, con Tomcat y Oracle disponibles, instalar dependencias con `npm ci` y el navegador con `npx playwright install chromium`. Definir las variables de entorno con los valores del conjunto Práctica de la guía (no guardar contraseñas en archivos del repositorio):

```powershell
$env:BASE_URL='http://localhost:8082/ProyectoProgramacionFinal-1.0-SNAPSHOT/'
$env:PRA_PASSWORD='<contraseña de Práctica>'
$env:PRA_CLIENT_A='<cédula ClienteA>'
$env:PRA_CLIENT_B='<cédula ClienteB>'
$env:PRA_EMPTY='<cédula ClienteVacio>'
$env:PRA_EMPLOYEE='<cédula Empleado>'
$env:PRA_ADMIN='<cédula Administrador>'
$env:PRA_ABSENT='<cédula reservada inexistente>'
$env:QA_PASSWORD='<contraseña ficticia para cuentas temporales>'
$env:QA_RUN=[string](Get-Random -Minimum 10000000 -Maximum 99999999)
$env:ORACLE_TEST_CLASSPATH="$((Resolve-Path ..\target\classes).Path);$env:USERPROFILE\.m2\repository\com\oracle\database\jdbc\ojdbc11\23.3.0.23.09\ojdbc11-23.3.0.23.09.jar"
npx playwright test
npx playwright show-report
```

La ejecución es secuencial; el reporte HTML se guarda en `playwright-report/` y las trazas y capturas de fallos en `test-results/`. Las seis pruebas de mutación adjuntan consultas de Oracle al reporte; la limpieza se verifica al final. Para ejecutar únicamente esas pruebas usar `npx playwright test tests/mutaciones.spec.ts`. El código de ocho dígitos debe ser nuevo; si ya existen identificadores con ese código, la preparación se detiene antes de modificar datos. Conservar el valor de `QA_RUN` hasta comprobar la limpieza. Las pruebas negativas envían formularios directamente al servidor. Verificar que la cédula reservada sigue libre y que las fechas de la guía sigan vigentes antes de repetir.

Con k6 instalado, desde esta carpeta y con las variables `BASE_URL`, `PRA_CLIENT_A` y `PRA_PASSWORD` definidas:

```powershell
k6 run --summary-export k6-smoke-summary.json k6/consultas.js
$env:LOAD='moderate'
k6 run --summary-export k6-moderate-summary.json k6/consultas.js
Remove-Item Env:LOAD
```

La carga moderada tiene corte automático por incumplimiento de los umbrales después de 20 segundos. Es una medición HTTP, no de renderizado. Los umbrales son propuestas para esta prueba, no requisitos oficiales.
