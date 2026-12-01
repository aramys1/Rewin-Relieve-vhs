# Resultados de la ejecución

Fecha: 1 de diciembre de 2026
Equipo: Windows 11, JDK 25.0.3 (Temurin), Maven 3.9.16, Apache Tomcat 10.1.56,
Node.js 26.14.0, Playwright 1.65.1, Chromium, k6 2.4.0 y Oracle Autonomous
Database (wallet del proyecto).

Aplicación: `http://localhost:8082/ProyectoProgramacionFinal-1.0-SNAPSHOT/`

## Playwright

Comando: `npx playwright test` (1 trabajador, datos QA propios de la ejecución).

Resultado: **21 aprobadas, 0 fallidas, 0 omitidas** (6.1 min).

| Caso | Resultado |
| --- | --- |
| CP-01-01 Buscar película existente | Aprobado |
| CP-01-02 Búsqueda sin coincidencias | Aprobado |
| CP-01-03 Película inexistente | Aprobado |
| CP-02-01 Registro válido | Aprobado |
| CP-02-02 Contraseñas diferentes | Aprobado |
| CP-02-03 Cédula duplicada | Aprobado |
| CP-03-01 Devolución válida | Aprobado |
| CP-03-02 Cliente sin alquileres | Aprobado |
| CP-03-03 Doble devolución | Aprobado |
| CP-04-01 Alquiler válido | Aprobado |
| CP-04-02 Límite de tres películas | Aprobado |
| CP-04-03 Última copia agotada | Aprobado |
| CP-05-01 Crear película | Aprobado |
| CP-05-02 Cantidad negativa | Aprobado |
| CP-05-03 Cantidad mayor que 100 | Aprobado |
| CP-06-01 Estados del historial | Aprobado |
| CP-06-02 Historial vacío | Aprobado |
| CP-06-03 Aislamiento entre clientes | Aprobado |
| CP-07-01 Acceso por rol | Aprobado |
| CP-07-02 Contraseña incorrecta | Aprobado |
| CP-07-03 Cédula inexistente | Aprobado |

Comprobaciones de Oracle adjuntas al informe HTML: `oracle-registro`,
`oracle-devolucion`, `oracle-reversion`, `oracle-alquiler`,
`oracle-ultima-copia` y `oracle-pelicula`.

Limpieza posterior verificada directamente en Oracle:
`qa_usuarios = 0`, `qa_peliculas = 0`, `qa_alquileres = 0`.

## k6 (humo)

Comando: `k6 run --summary-export k6-smoke-summary.json k6/consultas.js`

| Métrica | Valor |
| --- | --- |
| Peticiones HTTP | 28 |
| `http_req_failed` | 0.00 % |
| Checks superados | 100 % |
| p90 / p95 | 1.02 s / 1.03 s |
| Usuarios virtuales | 1 durante 30 s |

El perfil de carga gradual se ejecuta con `$env:LOAD='moderate'` y no forma
parte de esta ejecución.

## Notas

- El repositorio no incluía la carpeta `pruebas-e2e`; se creó con los 21 casos
  descritos en las guías.
- La aplicación no almacena correo electrónico de usuario, por lo que
  `oracle-registro` comprueba rol, tarjeta y teléfono.
- Los resultados corresponden a esta ejecución; no garantizan ejecuciones
  futuras si cambian los datos de Presentación o el estado de la base.
