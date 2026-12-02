import { env } from './env';
import { sql, sqlFila } from './oracle';

/**
 * Datos temporales de una ejecución. Todo lleva el prefijo QA<QA_RUN> para que
 * la limpieza elimine únicamente los registros creados por estas pruebas.
 */
export async function crearClienteQa(sufijo: string): Promise<{ cedula: string; id: number }> {
  const cedula = `${env.qaPrefix}${sufijo}`.slice(0, 20);
  const existente = await sqlFila(
    `SELECT id_usuario FROM Usuario WHERE ced_usuario='${cedula}'`,
  );
  if (existente) {
    return { cedula, id: Number(existente.id_usuario) };
  }

  const fila = await sqlFila('SELECT seq_usuario.NEXTVAL AS id FROM dual');
  const id = Number(fila?.id);
  await sql(
    `INSERT INTO Usuario(id_usuario,ced_usuario,primer_nombre_usuario,primer_apellido_usuario,rol,contrasena)
     VALUES(${id},'${cedula}','QA','Prueba','1','${env.qaPassword}')`,
  );
  return { cedula, id };
}

export async function crearPeliculaQa(
  sufijo: string,
  precio: number,
  copias: number,
): Promise<{ id: number; titulo: string }> {
  const titulo = `${env.qaPrefix}-${sufijo}`;
  const fila = await sqlFila('SELECT seq_pelicula.NEXTVAL AS id FROM dual');
  const id = Number(fila?.id);

  await sql(
    `INSERT INTO Peliculas(id_pelicula,titulo,precio_unidad,fecha_estreno,sinopsis,imagen_url,id_clasificacion)
     VALUES(${id},'${titulo}',${precio},DATE '2020-01-01','Pelicula temporal de pruebas QA',NULL,1);
     INSERT INTO PeliculasGeneros(id_genero,id_pelicula,prioridad) VALUES(5,${id},1);
     INSERT INTO Publicacion(id_usuario_empleado,id_pelicula,fecha_publicacion)
     VALUES((SELECT MIN(id_usuario) FROM Usuario WHERE TO_CHAR(rol)='2'),${id},SYSDATE);
     INSERT INTO Vhs(estado_fisico_vhs,id_pelicula)
     SELECT 'DISPONIBLE', ${id} FROM dual CONNECT BY LEVEL <= ${copias}`,
  );

  return { id, titulo };
}

/** Deja un VHS de la película ocupado y devuelve el alquiler creado. */
export async function crearAlquilerQa(
  idPelicula: number,
  cedulaCliente: string,
  dias: number,
): Promise<number> {
  await sql(
    `INSERT INTO Alquiler(estado_alquiler,fecha_alquiler,fecha_limite,id_usuario_cliente,id_vhs,id_usuario_empleado)
     SELECT 'PENDIENTE', SYSDATE, SYSDATE+${dias}, u.id_usuario, v.id_vhs,
            (SELECT MIN(id_usuario) FROM Usuario WHERE TO_CHAR(rol)='2')
     FROM Usuario u, Vhs v
     WHERE u.ced_usuario='${cedulaCliente}' AND v.id_pelicula=${idPelicula}
       AND UPPER(v.estado_fisico_vhs)='DISPONIBLE' AND ROWNUM=1`,
  );

  const fila = await sqlFila(
    `SELECT MAX(a.id_alquiler) AS id FROM Alquiler a
     JOIN Vhs v ON v.id_vhs=a.id_vhs
     WHERE v.id_pelicula=${idPelicula} AND a.fecha_devolucion IS NULL`,
  );
  const idAlquiler = Number(fila?.id);

  await sql(
    `UPDATE Vhs SET estado_fisico_vhs='ALQUILADO'
     WHERE id_vhs=(SELECT id_vhs FROM Alquiler WHERE id_alquiler=${idAlquiler})`,
  );
  return idAlquiler;
}

/** Elimina tarjetas, teléfonos, correos y usuario de una cuenta QA. */
export async function eliminarClienteQa(cedula: string): Promise<void> {
  await sql(
    `DELETE FROM TarjetaUsuario WHERE id_usuario IN (SELECT id_usuario FROM Usuario WHERE ced_usuario='${cedula}');
     DELETE FROM UsuarioTelefono WHERE id_usuario IN (SELECT id_usuario FROM Usuario WHERE ced_usuario='${cedula}');
     DELETE FROM UsuarioEmail WHERE id_usuario IN (SELECT id_usuario FROM Usuario WHERE ced_usuario='${cedula}');
     DELETE FROM Usuario WHERE ced_usuario='${cedula}'`,
  );
}

/** Limpieza final: solo registros con el prefijo de esta ejecución. */
export async function limpiarDatosQa(): Promise<void> {
  const prefijo = env.qaPrefix;
  await sql(
    `DELETE FROM Alquiler
       WHERE id_vhs IN (SELECT id_vhs FROM Vhs WHERE id_pelicula IN
              (SELECT id_pelicula FROM Peliculas WHERE titulo LIKE '${prefijo}%'))
          OR id_usuario_cliente IN (SELECT id_usuario FROM Usuario WHERE ced_usuario LIKE '${prefijo}%');
     DELETE FROM Vhs WHERE id_pelicula IN
       (SELECT id_pelicula FROM Peliculas WHERE titulo LIKE '${prefijo}%');
     DELETE FROM PeliculasGeneros WHERE id_pelicula IN
       (SELECT id_pelicula FROM Peliculas WHERE titulo LIKE '${prefijo}%');
     DELETE FROM Publicacion WHERE id_pelicula IN
       (SELECT id_pelicula FROM Peliculas WHERE titulo LIKE '${prefijo}%');
     DELETE FROM Peliculas WHERE titulo LIKE '${prefijo}%';
     DELETE FROM TarjetaUsuario WHERE id_usuario IN
       (SELECT id_usuario FROM Usuario WHERE ced_usuario LIKE '${prefijo}%');
     DELETE FROM UsuarioTelefono WHERE id_usuario IN
       (SELECT id_usuario FROM Usuario WHERE ced_usuario LIKE '${prefijo}%');
     DELETE FROM UsuarioEmail WHERE id_usuario IN
       (SELECT id_usuario FROM Usuario WHERE ced_usuario LIKE '${prefijo}%');
     DELETE FROM Usuario WHERE ced_usuario LIKE '${prefijo}%'`,
  );
}
