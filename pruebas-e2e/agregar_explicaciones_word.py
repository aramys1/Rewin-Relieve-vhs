from docx import Document
from docx.oxml import OxmlElement
from docx.text.paragraph import Paragraph

path = 'pruebas-e2e/Comandos_pruebas_Rewind_Relive.docx'
doc = Document(path)
cases = {
 'CP-01-01':'Para comprobar que una búsqueda muestra la película correcta y permite abrir su ficha.',
 'CP-01-02':'Para verificar que el catálogo informa cuando no hay coincidencias.',
 'CP-01-03':'Para comprobar que un identificador inexistente no permite alquilar.',
 'CP-02-01':'Para confirmar que se puede registrar e iniciar sesión con una cuenta de prueba.',
 'CP-02-02':'Para asegurar que el servidor rechaza contraseñas diferentes.',
 'CP-02-03':'Para evitar que dos cuentas usen la misma cédula.',
 'CP-03-01':'Para verificar una devolución y que un segundo intento no cambie el registro.',
 'CP-03-02':'Para comprobar que no se puede seleccionar una devolución inexistente.',
 'CP-04-01':'Para comprobar el cálculo y la persistencia de dos alquileres.',
 'CP-04-02':'Para verificar el límite de tres películas en el carrito.',
 'CP-04-03':'Para comprobar que no queden alquileres parciales si se agota una copia.',
 'CP-05-01':'Para verificar que la película y sus copias se guardan correctamente.',
 'CP-05-02':'Para asegurar que el servidor rechaza copias negativas.',
 'CP-05-03':'Para asegurar que el servidor rechaza más de cien copias.',
 'CP-06-01':'Para comprobar que el historial distingue alquileres activos, vencidos y devueltos.',
 'CP-06-02':'Para comprobar el mensaje cuando el cliente no tiene historial.',
 'CP-06-03':'Para verificar que cada cliente vea solamente su propio historial.',
 'CP-07-01':'Para comprobar que cada rol llega a la página que le corresponde.',
 'CP-07-02':'Para asegurar que una contraseña incorrecta no dé acceso.',
 'CP-07-03':'Para asegurar que una cédula inexistente no dé acceso.'
}
def why(command):
    if 'CP-03-0[13]' in command: return cases['CP-03-01']
    for key, text in cases.items():
        if key in command: return text
    if command.startswith("cd '"): return 'Para que los siguientes comandos se ejecuten en el proyecto correcto.'
    if command.startswith('cd .'): return 'Para ejecutar Playwright y k6 desde la carpeta donde están configurados.'
    if command == 'java -version': return 'Para confirmar que Java está disponible y comprobar su versión.'
    if command == 'mvn -version': return 'Para confirmar que Maven está instalado y disponible.'
    if command == 'node --version': return 'Para comprobar que Node.js está disponible para Playwright.'
    if command == 'npm --version': return 'Para comprobar que npm puede instalar las dependencias.'
    if command.startswith('winget install OpenJS'): return 'Para instalar Node.js y npm si todavía faltan en el equipo.'
    if command == 'mvn package': return 'Para compilar la aplicación y preparar las clases que consultan Oracle.'
    if command == 'npm ci': return 'Para instalar exactamente las dependencias registradas en el proyecto.'
    if command == 'npx playwright install chromium': return 'Para descargar el navegador que utilizarán las pruebas.'
    if command == 'npx playwright --version': return 'Para verificar que Playwright está listo.'
    if command.startswith('winget install k6'): return 'Para disponer de la herramienta que medirá las solicitudes HTTP.'
    if command == 'k6 version': return 'Para verificar que k6 quedó accesible desde la terminal.'
    if command.startswith('$env:BASE_URL='): return 'Para indicar a los scripts dónde está la aplicación local.'
    if command.startswith('$env:PRA_PASSWORD='): return 'Para que las pruebas puedan iniciar sesión con las cuentas ficticias de Presentación.'
    if command.startswith('$env:PRA_CLIENT_A='): return 'Para identificar al primer cliente en las pruebas de sesión e historial.'
    if command.startswith('$env:PRA_CLIENT_B='): return 'Para comparar una sesión e historial de otro cliente.'
    if command.startswith('$env:PRA_EMPTY='): return 'Para probar los casos de un cliente sin alquileres.'
    if command.startswith('$env:PRA_EMPLOYEE='): return 'Para acceder a las funciones de empleado durante las pruebas.'
    if command.startswith('$env:PRA_ADMIN='): return 'Para comprobar el inicio de sesión del administrador.'
    if command.startswith('$env:PRA_ABSENT='): return 'Para probar el rechazo de una cédula que debe seguir sin existir.'
    if command.startswith('$env:PRA_MOVIE_A='): return 'Para buscar esta película y comprobar el historial de Cliente A.'
    if command.startswith('$env:PRA_MOVIE_B=') or command.startswith('$env:PRA_MOVIE_C='): return 'Para disponer de otra película en las pruebas del carrito.'
    if command.startswith('$env:PRA_MOVIE_D='): return 'Para probar la cuarta película y comparar el historial de Cliente B.'
    if command.startswith('$env:QA_PASSWORD='): return 'Para dar una contraseña ficticia a las cuentas temporales que crea la prueba.'
    if command.startswith('$env:ORACLE_TEST_CLASSPATH=('): return 'Para que Java encuentre la clase de conexión de este proyecto.'
    if command.startswith('$env:ORACLE_TEST_CLASSPATH+='): return 'Para que Java también encuentre el controlador JDBC de Oracle.'
    if command.startswith('Test-Path'): return 'Para detectar si falta el controlador antes de intentar consultas a Oracle.'
    if command.startswith('(Invoke-WebRequest'): return 'Para comprobar que Tomcat responde antes de iniciar la suite.'
    if command.startswith('$env:QA_RUN='): return 'Para distinguir los registros de esta ejecución y limitar su limpieza.'
    if command == '$env:QA_RUN': return 'Para anotar el identificador por si es necesario revisar la limpieza.'
    if command == 'npx playwright test': return 'Para ejecutar los 21 casos automáticamente y obtener un resumen.'
    if command == 'npx playwright show-report': return 'Para revisar el detalle, los fallos y las evidencias de la última ejecución.'
    if command.startswith('Remove-Item Env:LOAD'): return 'Para que la siguiente ejecución de k6 use el modo de humo predeterminado.'
    if command.startswith('k6 run') and 'smoke' in command: return 'Para comprobar con poca carga que la aplicación responde antes de aumentar usuarios.'
    if command.startswith("$env:LOAD="): return 'Para activar el escenario de carga que sube gradualmente hasta diez usuarios.'
    if command.startswith('k6 run') and 'moderate' in command: return 'Para medir tiempos y errores con una carga gradual y guardar los resultados.'
    if command.startswith('notepad'): return 'Para consultar el archivo JSON guardado al terminar esa prueba.'
    raise ValueError('Comando sin explicación: ' + command)

paragraphs = list(doc.paragraphs)
count = 0
for index in range(len(paragraphs)-1):
    label, command = paragraphs[index], paragraphs[index+1]
    if not label.runs or not label.runs[0].bold or command.paragraph_format.left_indent is None:
        continue
    text = why(command.text.strip())
    node = OxmlElement('w:p')
    label._p.addnext(node)
    extra = Paragraph(node, label._parent)
    extra.style = doc.styles['Normal']
    extra.paragraph_format.keep_with_next = True
    extra.add_run(text)
    count += 1
if count < 40:
    raise RuntimeError(f'Solo se encontraron {count} comandos; no se guarda el archivo')
doc.save('pruebas-e2e/Comandos_pruebas_explicados.docx')
print(f'Explicaciones agregadas: {count}')
