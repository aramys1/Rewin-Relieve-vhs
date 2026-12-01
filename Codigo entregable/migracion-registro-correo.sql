-- Ejecutar una sola vez en una base de datos existente.
-- El registro guarda un correo personal obligatorio en UsuarioEmail.
ALTER TABLE UsuarioEmail
    ADD CONSTRAINT uq_usuario_email UNIQUE (email);

COMMIT;
