<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ page import="java.sql.*, com.conexion.ConexionDB" %>
<%!
    private String escapar(String valor) {
        return valor == null ? "" : valor.replace("&", "&amp;").replace("<", "&lt;")
                .replace(">", "&gt;").replace("\"", "&quot;").replace("'", "&#39;");
    }
%>
<%-- Consulta y modifica roles de Usuario; PreparedStatement mantiene separados SQL y valores recibidos. --%>
<%
    String mensaje = "";
    // POST cambia el rol de una cuenta existente.
    if ("POST".equalsIgnoreCase(request.getMethod())) {
        String cedula = request.getParameter("cedula");
        String nuevoRol = request.getParameter("nuevoRol");
        if (cedula != null && ("1".equals(nuevoRol) || "2".equals(nuevoRol))) {
            // ROL != '3' impide modificar al administrador principal desde esta pantalla.
            String sqlUpd = "UPDATE USUARIO SET ROL = ? WHERE CED_USUARIO = ? AND UPPER(TRIM(ROL)) IN ('1', '2', 'CLIENTE', 'EMPLEADO')";
            try (Connection conn = ConexionDB.obtenerConexion();
                 PreparedStatement ps = conn.prepareStatement(sqlUpd)) {
                // Primer ? = rol nuevo; segundo ? = cédula que identifica la fila.
                ps.setString(1, nuevoRol);
                ps.setString(2, cedula);
                // Para UPDATE, el entero devuelto representa cuántas cuentas cambiaron.
                ps.executeUpdate();
                mensaje = "Operación realizada con éxito.";
            } catch (Exception e) { mensaje = "Error: " + e.getMessage(); }
        }
    }

    // La búsqueda filtra por cédula y muestra cuentas de todos los roles.
    String busqueda = request.getParameter("buscar");
    busqueda = busqueda == null ? "" : busqueda.trim();
    String sqlSelect = "SELECT ID_USUARIO, CED_USUARIO, PRIMER_NOMBRE_USUARIO, ROL FROM USUARIO"
            + (busqueda.isEmpty() ? "" : " WHERE CED_USUARIO LIKE ?")
            + " ORDER BY ID_USUARIO";
%>
<!DOCTYPE html>
<html lang="es">

<head>
    <meta charset="UTF-8">
    <link href="https://fonts.googleapis.com/css2?family=Courier+Prime&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@900&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/style.css">
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/admin-usuario.css">
    <title>Rewind & Relive | Admin Usuarios</title>
</head>

<body>

    <nav class="navbar retro-window">
        <%@ include file="logo.jsp" %>
        <ul class="nav-links">
            <li><a href="index.jsp">Inicio</a></li>
            <li><a href="catalogo.jsp">Catalogo</a></li>
            <li><a href="novedades.jsp">Novedades</a></li>
            <li><a href="contactanos.jsp">Contactanos</a></li>
        </ul>
    </nav>

    <main class="employee-page">
        <div class="employee-header">
            <h1>Gestion de Usuarios</h1>
            <p>Administracion de roles y accesos del sistema.</p>
        </div>

        <% if (!mensaje.isEmpty()) { %><div class="employee-alert employee-alert-ok"><%= mensaje %></div><% } %>

        <div class="retro-window employee-panel">
            <form method="GET" class="employee-toolbar">
                <input type="text" name="buscar" class="retro-search" placeholder="Buscar cedula..." value="<%= escapar(busqueda) %>">
                <button type="submit" class="retro-button">BUSCAR</button>
                <a href="administrador-usuarios.jsp" class="employee-clear">LIMPIAR</a>
            </form>

            <div class="employee-table-wrap">
                <table class="employee-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Cedula</th>
                            <th>Nombre</th>
                            <th>Rol</th>
                            <th>Acción</th>
                        </tr>
                    </thead>
                    <tbody>
                        <%
                    try (Connection conn = ConexionDB.obtenerConexion();
                         PreparedStatement ps = conn.prepareStatement(sqlSelect)) {
                        if (!busqueda.isEmpty()) {
                            ps.setString(1, "%" + busqueda + "%");
                        }
                        try (ResultSet rs = ps.executeQuery()) {
                        boolean hayUsuarios = false;
                        // Cada rs.next() mueve el cursor a la siguiente cuenta encontrada.
                        while (rs.next()) {
                            hayUsuarios = true;
                            String id = rs.getString("ID_USUARIO");
                            String cedula = rs.getString("CED_USUARIO");
                            String nombre = rs.getString("PRIMER_NOMBRE_USUARIO");
                            String rol = rs.getString("ROL");
                            rol = rol == null ? "" : rol.trim();
                            boolean esCliente = "1".equals(rol) || "CLIENTE".equalsIgnoreCase(rol);
                            boolean esEmpleado = "2".equals(rol) || "EMPLEADO".equalsIgnoreCase(rol);
                            boolean esAdministrador = "3".equals(rol) || "ADMIN".equalsIgnoreCase(rol)
                                    || "ADMINISTRADOR".equalsIgnoreCase(rol);
                            String nombreRol = rol.isEmpty() ? "SIN ROL" : rol;
                            if (esCliente) nombreRol = "CLIENTE";
                            if (esEmpleado) nombreRol = "EMPLEADO";
                            if (esAdministrador) nombreRol = "ADMINISTRADOR";
                %>
                        <tr>
                            <td><%= escapar(id) %></td>
                            <td><%= escapar(cedula) %></td>
                            <td><%= escapar(nombre) %></td>
                            <td><span class="status-badge"><%= escapar(nombreRol) %></span></td>
                            <td>
                                <% if (esCliente || esEmpleado) { %>
                                <form method="POST">
                                    <input type="hidden" name="cedula" value="<%= escapar(cedula) %>">
                                    <input type="hidden" name="nuevoRol" value="<%= esCliente ? "2" : "1" %>">
                                    <button type="submit" class="retro-button <%= esCliente ? "" : "btn-revocar" %>">
                                        <%= esCliente ? "OTORGAR" : "REVOCAR" %>
                                    </button>
                                </form>
                                <% } else { %>
                                <span>—</span>
                                <% } %>
                            </td>
                        </tr>
                        <% }
                        if (!hayUsuarios) { %>
                        <tr><td colspan="5">No se encontraron usuarios.</td></tr>
                        <% }
                        }
                    } catch (SQLException e) {
                        application.log("Error al consultar usuarios", e); %>
                        <tr><td colspan="5">No fue posible cargar los usuarios.</td></tr>
                        <% } %>
                    </tbody>
                </table>
            </div>
        </div>
    </main>

    <%@ include file="footer.jsp" %>

    <script src="${pageContext.request.contextPath}/js/script.js"></script>

</body>

</html>