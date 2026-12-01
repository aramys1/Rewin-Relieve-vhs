package com.registro;

import java.io.Serializable;

/**
 * Datos del primer paso del registro de clientes.
 * Se guardan en la sesión hasta que el usuario define su contraseña y tarjeta.
 * El token evita reutilizar un formulario de acceso perteneciente a otra sesión.
 */
public record DatosRegistro(
        String nombre,
        String apellido,
        String cedula,
        String correo,
        String celular,
        String token) implements Serializable {
    private static final long serialVersionUID = 1L;
}
