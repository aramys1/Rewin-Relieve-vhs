import com.conexion.ConexionDB;

import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.ResultSetMetaData;
import java.util.ArrayList;
import java.util.List;

/**
 * Ejecuta sentencias SQL contra la misma base Oracle que usa la aplicación.
 * Uso: java -cp "..\target\classes;<ojdbc>" SqlRunner.java "SELECT ..."
 * También acepta varias sentencias separadas por ';' al final de línea.
 * La salida es JSON para que las pruebas de Playwright puedan interpretarla.
 */
public class SqlRunner {

    public static void main(String[] args) throws Exception {
        String entrada = args.length > 0
                ? String.join(" ", args)
                : new String(System.in.readAllBytes(), StandardCharsets.UTF_8);

        List<String> sentencias = new ArrayList<>();
        for (String parte : entrada.split(";")) {
            if (!parte.isBlank()) {
                sentencias.add(parte.trim());
            }
        }

        List<String> resultados = new ArrayList<>();
        try (Connection con = ConexionDB.obtenerConexion()) {
            con.setAutoCommit(true);
            for (String sql : sentencias) {
                resultados.add(ejecutar(con, sql));
            }
        }
        System.out.println("[" + String.join(",", resultados) + "]");
    }

    private static String ejecutar(Connection con, String sql) throws Exception {
        try (PreparedStatement ps = con.prepareStatement(sql)) {
            boolean hayResultados = ps.execute();
            if (hayResultados) {
                try (ResultSet rs = ps.getResultSet()) {
                    ResultSetMetaData meta = rs.getMetaData();
                    int columnas = meta.getColumnCount();
                    StringBuilder json = new StringBuilder("{\"columns\":[");
                    for (int i = 1; i <= columnas; i++) {
                        if (i > 1) json.append(',');
                        json.append(comillas(meta.getColumnLabel(i)));
                    }
                    json.append("],\"rows\":[");
                    boolean primero = true;
                    while (rs.next()) {
                        if (!primero) json.append(',');
                        primero = false;
                        json.append('[');
                        for (int i = 1; i <= columnas; i++) {
                            if (i > 1) json.append(',');
                            Object valor = rs.getObject(i);
                            json.append(valor == null ? "null" : comillas(String.valueOf(valor)));
                        }
                        json.append(']');
                    }
                    json.append("]}");
                    return json.toString();
                }
            }
            return "{\"updated\":" + ps.getUpdateCount() + "}";
        }
    }

    private static String comillas(String valor) {
        StringBuilder salida = new StringBuilder("\"");
        for (char c : valor.toCharArray()) {
            switch (c) {
                case '"' -> salida.append("\\\"");
                case '\\' -> salida.append("\\\\");
                case '\n' -> salida.append("\\n");
                case '\r' -> salida.append("\\r");
                case '\t' -> salida.append("\\t");
                default -> salida.append(c);
            }
        }
        return salida.append('"').toString();
    }
}
