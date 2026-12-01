# Resultados de pruebas

Ejecución contra Tomcat local en `http://localhost:8082/ProyectoProgramacionFinal-1.0-SNAPSHOT/`, conectado a Oracle: **21 pruebas ejecutadas y 21 aprobadas** en una ejecución secuencial. El reporte HTML contiene las consultas de Oracle adjuntas a los casos de mutación. Se crearon datos exclusivos de automatización para los seis casos pendientes y se eliminaron al finalizar; la verificación posterior devolvió cero usuarios, películas y correo de esa ejecución. Código de ejecución: `24449107`.

| Caso | Estado | Evidencia o límite |
|---|---|---|
| CP-01-01 | Aprobado | Búsqueda Terminator 2, año, precio y ficha. |
| CP-01-02 | Aprobado | Sin resultados y limpieza del filtro. |
| CP-01-03 | Aprobado | ID -1 sin formulario de alquiler. |
| CP-02-01 | Aprobado | Registro e inicio de sesión; Oracle confirmó rol, correo y tarjeta ficticia. |
| CP-02-02 | Aprobado | POST directo rechaza contraseñas distintas; Oracle sin usuario ni correo de prueba. |
| CP-02-03 | Aprobado | POST directo rechaza cédula duplicada; Oracle conserva una cuenta y ningún correo parcial de prueba. |
| CP-03-01 | Aprobado | Devolución visible y Oracle confirmó fecha, estado DEVUELTO y VHS disponible. |
| CP-03-02 | Aprobado | ClienteVacio sin opciones de devolución. |
| CP-03-03 | Aprobado | Segundo POST rechazado; estado, fecha y VHS idénticos en Oracle. |
| CP-04-01 | Aprobado | Total $27.50, confirmación, carrito vacío y dos alquileres persistidos con copias ocupadas. |
| CP-04-02 | Aprobado | Cuarta película rechazada; tres filas conservadas en la sesión. |
| CP-04-03 | Aprobado | Dos sesiones; última copia alquilada por B, carrito de A conservado y Oracle confirmó reversión completa. |
| CP-05-01 | Aprobado | Creación por formulario; Oracle confirmó dos copias, género y publicación. |
| CP-05-02 | Aprobado | POST directo con -1 rechazado; Oracle sin película de prueba. |
| CP-05-03 | Aprobado | POST directo con 101 rechazado; Oracle sin película de prueba. |
| CP-06-01 | Aprobado | Historial de ClienteA muestra activo, vencido y devuelto. |
| CP-06-02 | Aprobado | Historial de ClienteVacio muestra mensaje vacío. |
| CP-06-03 | Aprobado | Contextos independientes muestran historiales distintos. |
| CP-07-01 | Aprobado | Redirecciones de los tres roles en contextos separados. |
| CP-07-02 | Aprobado | Contraseña incorrecta rechazada. |
| CP-07-03 | Aprobado | Cédula inexistente rechazada. |

La consulta de Oracle previa confirmó que ClienteA tiene Back to the Future pendiente hasta 2026-12-29, Jurassic Park vencido desde 2026-11-17 y Forrest Gump devuelto el 2026-11-07; ClienteB tiene The Lion King pendiente hasta 2026-12-29. Oracle informó fecha 2026-11-30 UTC. Estos datos y fechas deben comprobarse otra vez antes de nuevas ejecuciones.

## k6

| Ejecución | Peticiones HTTP | Checks | Errores HTTP | p90 | p95 | p99 |
|---|---:|---:|---:|---:|---:|---:|
| Humo, 1 VU y 30 s | 36 | 24/24 | 0 % | 850 ms | 896 ms | 936 ms |
| Gradual, hasta 5 y 10 VU | 558 | 372/372 | 0 % | 845 ms | 869 ms | 909 ms |

Los criterios propuestos eran errores HTTP menores del 1 %, checks al menos del 99 % y p95 inferior a 2 s. Ambas ejecuciones los cumplieron. Los tiempos incluyen solicitudes de navegación y cierre de sesión, y miden HTTP, no renderizado. La prueba usa una cuenta de Práctica con sesiones independientes por usuario virtual; no se crearon cuentas dedicadas. Resultados detallados: `k6-smoke-summary.json` y `k6-moderate-summary.json`.
