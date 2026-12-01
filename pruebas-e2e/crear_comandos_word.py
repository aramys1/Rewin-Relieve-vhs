from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.oxml.ns import qn

d = Document()
s = d.sections[0]
s.page_width, s.page_height = Inches(8.5), Inches(11)
s.top_margin = s.bottom_margin = s.left_margin = s.right_margin = Inches(1)
for name in ['Normal', 'Title', 'Heading 1', 'Heading 2']:
    st = d.styles[name]
    st.font.name = 'Times New Roman'
    st._element.get_or_add_rPr().rFonts.set(qn('w:eastAsia'), 'Times New Roman')
    st.font.color.rgb = RGBColor(0,0,0)
d.styles['Normal'].font.size = Pt(12)
d.styles['Normal'].paragraph_format.space_after = Pt(5)
d.styles['Normal'].paragraph_format.line_spacing = 1.1
for name, size in [('Title',18),('Heading 1',15),('Heading 2',13)]:
    st=d.styles[name]; st.font.size=Pt(size); st.font.bold=True; st.paragraph_format.keep_with_next=True
for border in d.styles['Title'].element.xpath('./w:pPr/w:pBdr/w:bottom'):
    border.set(qn('w:val'),'nil')
def heading(t): d.add_heading(t,1)
def note(t): d.add_paragraph(t)
def cmd(desc, command):
    p=d.add_paragraph(); p.paragraph_format.keep_with_next=True
    p.add_run(desc).bold=True
    p=d.add_paragraph(); p.paragraph_format.left_indent=Inches(.18); p.paragraph_format.space_after=Pt(8)
    p.paragraph_format.keep_together=True
    r=p.add_run(command); r.font.name='Times New Roman'; r.font.size=Pt(10.5)
def case(cp, desc, mutation=False):
    if mutation:
        cmd('Genera un código nuevo para los datos temporales QA:', '$env:QA_RUN=[string](Get-Random -Minimum 10000000 -Maximum 99999999)')
    cmd(cp+' — '+desc, 'npx playwright test -g "'+cp+'"')

d.add_heading('Comandos de pruebas de Rewind & Relive',0)
note('Copia y pega cada comando en orden en PowerShell. Pulsa Enter y espera a que termine antes de continuar. Los ejemplos usan los datos ficticios de Presentación.')
note('Inicia Tomcat 10.1 en Community Server Connector y despliega el proyecto antes de ejecutar las pruebas. Comprueba que Oracle apunta a la base de pruebas. No vuelvas a insertar los tres conjuntos.')
heading('1. Instalar y comprobar herramientas')
cmd('Abre la carpeta del proyecto:', "cd 'C:\\Users\\LLS\\IdeaProjects\\ProyectoFinalProgramacionRepositorio-main'")
cmd('Comprueba Java 25:', 'java -version')
cmd('Comprueba Maven:', 'mvn -version')
cmd('Comprueba Node.js:', 'node --version')
cmd('Comprueba npm:', 'npm --version')
cmd('Solo si Node.js no está instalado, instala Node.js LTS:', 'winget install OpenJS.NodeJS.LTS --source winget')
note('Si instalaste Node.js, abre una terminal nueva y vuelve a entrar a la carpeta del proyecto. Si Java 25 o Maven no existen, instálalos antes de seguir. Node.js: https://nodejs.org/.')
cmd('Compila el proyecto y prepara las clases para las consultas a Oracle:', 'mvn package')
cmd('Entra a la carpeta de pruebas:', 'cd .\\pruebas-e2e')
cmd('Instala Playwright y las dependencias fijadas por el proyecto:', 'npm ci')
cmd('Instala el navegador Chromium que usa Playwright:', 'npx playwright install chromium')
cmd('Comprueba Playwright:', 'npx playwright --version')
cmd('Instala k6 con el administrador de paquetes de Windows:', 'winget install k6 --source winget')
note('Si k6 no se reconoce después de instalarlo, abre una terminal nueva y repite el comando para entrar a pruebas-e2e. En una terminal nueva debes volver a ejecutar las variables de la sección 2. Alternativa: https://grafana.com/docs/k6/latest/set-up/install-k6/.')
cmd('Comprueba k6:', 'k6 version')
heading('2. Preparar datos de Presentación')
note('Pega cada comando en la misma terminal, situada en pruebas-e2e. Estas contraseñas son ficticias de prueba. Las variables PRA son nombres usados por los scripts, aunque aquí contienen Presentación.')
for desc, val in [
('URL local',"$env:BASE_URL='http://localhost:8082/ProyectoProgramacionFinal-1.0-SNAPSHOT/'"),
('Contraseña de Presentación',"$env:PRA_PASSWORD='Presenta26!'"),
('Cliente A',"$env:PRA_CLIENT_A='2-5738-8201'"),('Cliente B',"$env:PRA_CLIENT_B='2-5738-8202'"),
('Cliente sin alquileres',"$env:PRA_EMPTY='2-5738-8203'"),('Empleado',"$env:PRA_EMPLOYEE='2-5738-8204'"),
('Administrador',"$env:PRA_ADMIN='2-5738-8205'"),('Cédula reservada inexistente',"$env:PRA_ABSENT='2-5738-8302'"),
('Primera película',"$env:PRA_MOVIE_A='E.T. the Extra-Terrestrial'"),('Segunda película',"$env:PRA_MOVIE_B='Ghost'"),
('Tercera película',"$env:PRA_MOVIE_C='Home Alone'"),('Cuarta película',"$env:PRA_MOVIE_D='Speed'"),
('Contraseña ficticia para usuarios QA',"$env:QA_PASSWORD='QApass2026!'")]: cmd('Configura '+desc+':',val)
cmd('Localiza las clases del proyecto:', '$env:ORACLE_TEST_CLASSPATH=(Resolve-Path ..\\target\\classes).Path')
cmd('Añade el controlador Oracle a la ruta de Java:', "$env:ORACLE_TEST_CLASSPATH+=';'+$env:USERPROFILE+'\\.m2\\repository\\com\\oracle\\database\\jdbc\\ojdbc11\\23.3.0.23.09\\ojdbc11-23.3.0.23.09.jar'")
cmd('Comprueba que existe el controlador; debe mostrar True:', 'Test-Path "$env:USERPROFILE\\.m2\\repository\\com\\oracle\\database\\jdbc\\ojdbc11\\23.3.0.23.09\\ojdbc11-23.3.0.23.09.jar"')
cmd('Comprueba que la aplicación responde; debe mostrar 200:', '(Invoke-WebRequest -UseBasicParsing ($env:BASE_URL+"catalogo.jsp")).StatusCode')
note('Si la aplicación no responde, inicia y sincroniza Tomcat. Confirma que 2-5738-8302 sigue libre y que ClienteA tiene alquileres activo, vencido y devuelto; si cambiaron, las pruebas pueden fallar por precondiciones. El alquiler activo preparado vence el 29 de diciembre de 2026.')
heading('3. Ejecutar todos los casos juntos')
cmd('Genera el identificador de los datos temporales:', '$env:QA_RUN=[string](Get-Random -Minimum 10000000 -Maximum 99999999)')
cmd('Muestra el identificador; anótalo hasta confirmar la limpieza:', '$env:QA_RUN')
cmd('Ejecuta los 21 casos en secuencia:', 'npx playwright test')
cmd('Abre el reporte HTML de esa ejecución:', 'npx playwright show-report')
note('La ejecución completa cubre todos los casos. La siguiente sección sirve para ejecutarlos por separado. Cada nueva ejecución reemplaza el reporte HTML anterior; guarda una copia antes de continuar si necesitas conservarla.')
heading('4. Ejecutar caso por caso')
note('Opcional si ya ejecutaste todos. Antes de cada caso de modificación se genera un nuevo QA_RUN. Las pruebas QA crean y limpian solo sus propios datos. Si se interrumpe la limpieza, conserva el código mostrado y revisa esos registros; no borres tablas completas.')
for cp,desc,mut in [
('CP-01-01','busca una película existente y abre su ficha.',False),('CP-01-02','comprueba búsqueda sin resultados.',False),('CP-01-03','comprueba una película inexistente.',False),
('CP-02-01','crea una cuenta ficticia y comprueba Oracle.',True),('CP-02-02','rechaza contraseñas distintas.',False),('CP-02-03','rechaza cédula duplicada.',False)]: case(cp,desc,mut)
cmd('Genera un código nuevo para las dos pruebas de devolución:', '$env:QA_RUN=[string](Get-Random -Minimum 10000000 -Maximum 99999999)')
cmd('CP-03-01 y CP-03-03 — devuelve una cinta y comprueba que una segunda devolución no la modifica:', 'npx playwright test -g "CP-03-0[13]"')
note('Estos dos casos se ejecutan juntos porque CP-03-03 depende de la devolución creada por CP-03-01.')
case('CP-03-02','comprueba un cliente sin alquileres activos.')
for cp,desc,mut in [('CP-04-01','alquila dos películas ficticias y comprueba $27.50.',True),('CP-04-02','rechaza una cuarta película en el carrito.',False),('CP-04-03','comprueba que una copia agotada no deja alquileres parciales.',True),('CP-05-01','crea una película QA con dos copias.',True),('CP-05-02','rechaza una cantidad negativa en el servidor.',False),('CP-05-03','rechaza más de 100 copias en el servidor.',False),('CP-06-01','comprueba estados del historial.',False),('CP-06-02','comprueba historial vacío.',False),('CP-06-03','comprueba aislamiento entre clientes.',False),('CP-07-01','comprueba el acceso de los tres roles.',False),('CP-07-02','rechaza una contraseña incorrecta.',False),('CP-07-03','rechaza una cédula inexistente.',False)]: case(cp,desc,mut)
cmd('Abre el reporte del último comando ejecutado:', 'npx playwright show-report')
heading('5. Leer los resultados de Playwright')
note('passed = aprobado; failed = fallido; skipped = omitido, no aprobado. En el HTML abre cada CP para ver el detalle y los adjuntos de Oracle. Si falla, revisa el mensaje, la captura y la traza disponibles.')
note('En oracle-registro, 1|1|1 significa rol cliente, un correo y una tarjeta. En oracle-limpieza, 0|0|0 significa que no quedaron los usuarios, películas ni correo del código QA comprobados. Si falla la limpieza o falta el adjunto, conserva QA_RUN y revisa antes de repetir.')
heading('6. Ejecutar k6')
cmd('Selecciona la prueba de humo, 1 usuario durante 30 segundos:', 'Remove-Item Env:LOAD -ErrorAction SilentlyContinue')
cmd('Ejecuta humo y guarda el resumen:', 'k6 run --summary-export k6-smoke-summary.json k6/consultas.js')
note('Continúa solo si humo no presenta errores sostenidos, checks fallidos ni degradación importante. Los siguientes comandos suben gradualmente hasta 5 y 10 usuarios y luego bajan.')
cmd('Selecciona la carga gradual:', "$env:LOAD='moderate'")
cmd('Ejecuta la carga gradual y guarda el resumen:', 'k6 run --summary-export k6-moderate-summary.json k6/consultas.js')
cmd('Restablece el modo de humo para futuras ejecuciones:', 'Remove-Item Env:LOAD')
cmd('Abre el resumen de humo:', 'notepad k6-smoke-summary.json')
cmd('Abre el resumen de carga gradual:', 'notepad k6-moderate-summary.json')
heading('7. Leer los resultados de k6')
note('http_reqs = número de peticiones. http_req_failed = porcentaje de errores HTTP. checks = comprobaciones superadas. p90, p95 y p99 = tiempos bajo los cuales quedó el 90 %, 95 % y 99 % de las peticiones, respectivamente.')
note('Criterios propuestos, no oficiales: errores HTTP menores al 1 %, checks al menos 99 % y p95 menor a 2 segundos. El script exige checks mayores al 99 %. Un HTTP 200 por sí solo no prueba que el inicio de sesión haya funcionado. k6 mide HTTP, no el renderizado del navegador.')
note('Cada ejecución con el mismo nombre reemplaza su JSON. Guarda los archivos si quieres comparar pruebas. Consulta de referencia: https://playwright.dev/docs/intro y https://grafana.com/docs/k6/latest/set-up/install-k6/.')
d.save('pruebas-e2e/Comandos_pruebas_Rewind_Relive.docx')
