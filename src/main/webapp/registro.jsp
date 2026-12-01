<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ page import="java.sql.*,java.time.YearMonth,java.util.UUID,com.conexion.ConexionDB,com.registro.DatosRegistro" %>
<%!
    private String campo(String valor) {
        return valor == null ? "" : valor.trim();
    }

    private String atributo(String valor) {
        return valor.replace("&", "&amp;").replace("<", "&lt;")
                .replace(">", "&gt;").replace("\"", "&quot;");
    }

    private boolean vencimientoValido(String vencimiento) {
        if (!vencimiento.matches("(0[1-9]|1[0-2])/[0-9]{2}")) return false;
        int mes = Integer.parseInt(vencimiento.substring(0, 2));
        int anio = 2000 + Integer.parseInt(vencimiento.substring(3));
        return !YearMonth.of(anio, mes).isBefore(YearMonth.now());
    }

    private void registrar(DatosRegistro datos, String password,
                           String numeroTarjeta, String tipoTarjeta, String vencimiento) throws SQLException {
        try (Connection con = ConexionDB.obtenerConexion()) {
            try (Statement stmt = con.createStatement()) {
                stmt.execute("ALTER SESSION DISABLE PARALLEL DML");
            }
            con.setAutoCommit(false);
            try {
                try (PreparedStatement ps = con.prepareStatement(
                        "INSERT INTO Usuario (ced_usuario, primer_nombre_usuario, " +
                        "primer_apellido_usuario, rol, contrasena) " +
                        "VALUES (?, ?, ?, '1', ?)")) {
                    ps.setString(1, datos.cedula());
                    ps.setString(2, datos.nombre());
                    ps.setString(3, datos.apellido());
                    ps.setString(4, password);
                    ps.executeUpdate();
                }

                try (PreparedStatement ps = con.prepareStatement(
                        "INSERT INTO UsuarioEmail (email, id_tipo_email, id_usuario) " +
                        "SELECT ?, t.id_tipo_email, u.id_usuario FROM Usuario u CROSS JOIN tipo_email t " +
                        "WHERE u.ced_usuario = ? AND t.id_tipo_email = " +
                        "(SELECT MIN(id_tipo_email) FROM tipo_email WHERE UPPER(TRIM(desc_tipo_email)) = 'PERSONAL')")) {
                    ps.setString(1, datos.correo());
                    ps.setString(2, datos.cedula());
                    if (ps.executeUpdate() != 1) {
                        throw new SQLException("No existe el tipo de correo Personal en el catalogo.");
                    }
                }

                if (!datos.celular().isEmpty()) {
                    try (PreparedStatement ps = con.prepareStatement(
                        "INSERT INTO UsuarioTelefono (telefono, id_tipo_telefono, id_usuario) " +
                        "SELECT ?, t.id_tipo_telefono, u.id_usuario FROM Usuario u CROSS JOIN tipo_telefonos t " +
                        "WHERE u.ced_usuario = ? AND t.id_tipo_telefono = " +
                        "(SELECT MIN(id_tipo_telefono) FROM tipo_telefonos " +
                        "WHERE TRANSLATE(UPPER(TRIM(desc_tipo_telefono)), 'Ó', 'O') = 'MOVIL')")) {
                    ps.setString(1, datos.celular());
                    ps.setString(2, datos.cedula());
                    if (ps.executeUpdate() != 1) {
                        throw new SQLException("Falta el tipo de teléfono móvil en el catálogo.");
                    }
                    }
                }

                try (PreparedStatement ps = con.prepareStatement(
                        "INSERT INTO TarjetaUsuario (id_tarjeta, numero, tipo_tarjeta, fecha_expiracion, id_usuario) " +
                        "SELECT seq_tarjeta.NEXTVAL, ?, ?, ?, id_usuario FROM Usuario WHERE ced_usuario = ?")) {
                    ps.setString(1, numeroTarjeta);
                    ps.setString(2, tipoTarjeta);
                    ps.setString(3, vencimiento);
                    ps.setString(4, datos.cedula());
                    if (ps.executeUpdate() != 1) {
                        throw new SQLException("No se pudo asociar la tarjeta al usuario.");
                    }
                }
                con.commit();
            } catch (SQLException e) {
                con.rollback();
                throw e;
            }
        }
    }
%>
<%
    request.setCharacterEncoding("UTF-8");
    response.setHeader("Cache-Control", "no-store");
    String errorRegistro = "";
    String claveDatos = "datosRegistro";
    boolean configurarAcceso = false;
    DatosRegistro datos = (DatosRegistro) session.getAttribute(claveDatos);
    if (!"POST".equalsIgnoreCase(request.getMethod()) && !"1".equals(request.getParameter("editar"))) {
        datos = null;
        session.removeAttribute(claveDatos);
    }

    if ("POST".equalsIgnoreCase(request.getMethod())) {
        if ("acceso".equals(request.getParameter("paso"))) {
            if (datos == null || !datos.token().equals(request.getParameter("token"))) {
                datos = null;
                errorRegistro = "Vuelve a ingresar tus datos para continuar.";
            } else {
                configurarAcceso = true;
                String password = campo(request.getParameter("password"));
                String confirmar = campo(request.getParameter("confirmPassword"));
                String numeroTarjeta = campo(request.getParameter("numeroTarjeta")).replaceAll("[\\s-]", "");
                String tipoTarjeta = campo(request.getParameter("tipoTarjeta"));
                String vencimiento = campo(request.getParameter("vencimiento"));

                if (password.isEmpty() || !password.equals(confirmar)) {
                    errorRegistro = "Ingresa y confirma la misma contraseña.";
                } else if (password.length() > 20) {
                    errorRegistro = "La contraseña admite hasta 20 caracteres.";
                } else if (!numeroTarjeta.matches("[0-9]{13,16}")) {
                    errorRegistro = "El número de tarjeta debe tener entre 13 y 16 dígitos.";
                } else if (!"CREDITO".equals(tipoTarjeta) && !"DEBITO".equals(tipoTarjeta)) {
                    errorRegistro = "Selecciona el tipo de tarjeta.";
                } else if (!vencimientoValido(vencimiento)) {
                    errorRegistro = "Ingresa una fecha de vencimiento vigente en formato MM/AA.";
                } else {
                    try {
                        registrar(datos, password, numeroTarjeta, tipoTarjeta, vencimiento);
                        session.removeAttribute(claveDatos);
                        response.sendRedirect("login.jsp");
                        return;
                    } catch (SQLException e) {
                        if (e.getErrorCode() == 1) {
                            configurarAcceso = false;
                            errorRegistro = "Ya existe una cuenta con esa cédula o correo.";
                        } else {
                            application.log("Error de Oracle al registrar el cliente. Código " + e.getErrorCode());
                            if (e.getErrorCode() == 12899) {
                                configurarAcceso = false;
                                errorRegistro = "Algún dato supera la longitud admitida. Revisa los datos y la contraseña.";
                            } else {
                                errorRegistro = "No se pudo completar el registro. Intenta de nuevo.";
                            }
                        }
                    }
                }
            }
        } else {
            datos = new DatosRegistro(campo(request.getParameter("primerNombre")),
                    campo(request.getParameter("primerApellido")), campo(request.getParameter("cedula")),
                    campo(request.getParameter("correo")).toLowerCase(), campo(request.getParameter("celular")),
                    UUID.randomUUID().toString());
            String celularNormalizado = datos.celular().replaceAll("[ ()-]", "");

            if (datos.nombre().isEmpty() || datos.apellido().isEmpty() || datos.cedula().isEmpty() || datos.correo().isEmpty()) {
                errorRegistro = "Completa la cédula, el nombre, el apellido y el correo.";
            } else if (datos.nombre().length() > 20 || datos.apellido().length() > 20
                    || datos.cedula().length() > 20) {
                errorRegistro = "El nombre, el apellido y la cédula admiten hasta 20 caracteres por campo.";
            } else if (datos.correo().length() > 100 || !datos.correo().matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
                errorRegistro = "Ingresa un correo valido.";
            } else if (!datos.celular().isEmpty() && (datos.celular().length() > 20 || !celularNormalizado.matches("\\+?[0-9]{7,15}"))) {
                errorRegistro = "Ingresa un número de celular válido.";
            } else {
                session.setAttribute(claveDatos, datos);
                configurarAcceso = true;
            }
        }
    }

    if (datos == null) datos = new DatosRegistro("", "", "", "", "", "");
%>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <link href="https://fonts.googleapis.com/css2?family=Courier+Prime&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@900&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/style.css">
    <title>Rewind &amp; Relive | Registro</title>
</head>
<body class="login-page">
<main class="login-screen">
    <section class="retro-window login-window register-window">
        <div class="window-header">
            <span><%= configurarAcceso ? "Acceso y tarjeta" : "Registro.exe" %></span>
            <span>_ [] X</span>
        </div>

        <div class="login-content">
            <a href="index.jsp" class="login-brand">Rewind &amp; Relive</a>

            <% if (!errorRegistro.isEmpty()) { %>
            <div class="employee-alert employee-alert-error login-alert" role="alert"><%= errorRegistro %></div>
            <% } %>

            <% if (configurarAcceso) { %>
            <p class="login-subtitle">Crea la contraseña que usarás con tu cédula para iniciar sesión.</p>
            <form class="login-form" method="post">
                <input type="hidden" name="paso" value="acceso">
                <input type="hidden" name="token" value="<%= atributo(datos.token()) %>">

                <label for="password">Contraseña</label>
                <input id="password" class="retro-input" type="password" name="password"
                       autocomplete="new-password" maxlength="20" required>

                <label for="confirmPassword">Confirmar contraseña</label>
                <input id="confirmPassword" class="retro-input" type="password" name="confirmPassword"
                       autocomplete="new-password" maxlength="20" required>

                <label for="numeroTarjeta">Número de tarjeta</label>
                <input id="numeroTarjeta" class="retro-input" name="numeroTarjeta"
                       inputmode="numeric" autocomplete="cc-number" maxlength="23" required>

                <label for="tipoTarjeta">Tipo de tarjeta</label>
                <select id="tipoTarjeta" class="retro-input" name="tipoTarjeta" required>
                    <option value="">Selecciona el tipo de tarjeta</option>
                    <option value="CREDITO">Crédito</option>
                    <option value="DEBITO">Débito</option>
                </select>

                <label for="vencimiento">Vencimiento (MM/AA)</label>
                <input id="vencimiento" class="retro-input" name="vencimiento" autocomplete="cc-exp"
                       placeholder="MM/AA" pattern="(0[1-9]|1[0-2])/[0-9]{2}" maxlength="5" required>

                <button type="submit" class="retro-button login-submit">CREAR CUENTA</button>
                <a href="registro.jsp?editar=1" class="login-back">Volver a los datos</a>
            </form>
            <% } else { %>
            <form id="registroForm" class="login-form" method="post">
                <label for="cedula">Cédula</label>
                <input id="cedula" class="retro-input" name="cedula" autocomplete="username"
                       maxlength="20" value="<%= atributo(datos.cedula()) %>" required>

                <label for="primerNombre">Nombre</label>
                <input id="primerNombre" class="retro-input" name="primerNombre" autocomplete="given-name"
                       maxlength="20" value="<%= atributo(datos.nombre()) %>" required>

                <label for="primerApellido">Apellido</label>
                <input id="primerApellido" class="retro-input" name="primerApellido" autocomplete="family-name"
                       maxlength="20" value="<%= atributo(datos.apellido()) %>" required>

                <label for="correo">Correo electrónico</label>
                <input id="correo" class="retro-input" type="email" name="correo" autocomplete="email"
                       maxlength="100" value="<%= atributo(datos.correo()) %>" required>

                <label for="celular">Número de celular (opcional)</label>
                <input id="celular" class="retro-input" type="tel" name="celular" autocomplete="tel"
                       maxlength="20" value="<%= atributo(datos.celular()) %>">

                <button type="submit" class="retro-button login-submit">CONTINUAR</button>
                <a href="login.jsp" class="retro-button login-existing-account">YA TENGO CUENTA</a>
            </form>
            <% } %>
        </div>
    </section>
</main>
</body>
</html>
