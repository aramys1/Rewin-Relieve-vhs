from docx import Document

source = 'pruebas-e2e/Comandos_pruebas_explicados.docx'
target = 'pruebas-e2e/Comandos_pruebas_datos_extra.docx'
doc = Document(source)
changes = {
    'datos ficticios de Presentación': 'datos ficticios de Reserva (conjunto extra)',
    'datos de Presentación': 'datos de Reserva (conjunto extra)',
    'contienen Presentación': 'contienen Reserva',
    'Contraseña de Presentación': 'Contraseña de Reserva',
    'cuentas ficticias de Presentación': 'cuentas ficticias de Reserva',
    'Presenta26!': 'Reserva26!',
    '2-5738-8201': '4-6925-9301',
    '2-5738-8202': '4-6925-9302',
    '2-5738-8203': '4-6925-9303',
    '2-5738-8204': '4-6925-9304',
    '2-5738-8205': '4-6925-9305',
    '2-5738-8302': '4-6925-9402',
    'E.T. the Extra-Terrestrial': 'Raiders of the Lost Ark',
    "'Ghost'": "'Gremlins'",
    "'Home Alone'": "'The Mask'",
    "'Speed'": "'Die Hard'",
}
counts = {key: 0 for key in changes}
for paragraph in doc.paragraphs:
    for run in paragraph.runs:
        text = run.text
        for original, replacement in changes.items():
            counts[original] += text.count(original)
            text = text.replace(original, replacement)
        if text != run.text:
            run.text = text
if any(count == 0 for count in counts.values()):
    raise RuntimeError('No se encontraron todos los valores esperados: ' + repr(counts))
doc.save(target)
print('Guía creada con datos de Reserva; sustituciones:', sum(counts.values()))
