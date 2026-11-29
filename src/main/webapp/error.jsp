<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" isErrorPage="true" %>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <link rel="stylesheet" href="${pageContext.request.contextPath}/css/style.css">
    <title>Error | Rewind &amp; Relive</title>
</head>
<body class="login-page">
<main class="login-screen">
    <section class="retro-window login-window">
        <div class="window-header"><span>error.exe</span></div>
        <div class="login-content">
            <h1>Ocurrio un problema</h1>
            <p>No fue posible completar la operacion. Intenta nuevamente.</p>
            <a class="retro-button login-register" href="${pageContext.request.contextPath}/index.jsp">VOLVER AL INICIO</a>
        </div>
    </section>
</main>
</body>
</html>
