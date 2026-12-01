import java.sql.*;
import com.conexion.ConexionDB;

/** Fixture local de pruebas. Solo acepta identificadores aleatorios de ocho dígitos. */
public class Fixtures {
  static Connection c;
  static String run;
  static String user(String suffix) { return "QA" + run + suffix; }
  static String movie(String suffix) { return "QA_" + run + "_" + suffix; }
  static int id(String sql, String value) throws Exception {
    try (PreparedStatement p=c.prepareStatement(sql)) { p.setString(1,value); try(ResultSet r=p.executeQuery()){if(!r.next()) throw new Exception("No encontrado: " + value); return r.getInt(1);} }
  }
  static int uid(String suffix) throws Exception { return id("SELECT id_usuario FROM usuario WHERE ced_usuario=?",user(suffix)); }
  static int mid(String suffix) throws Exception { return id("SELECT id_pelicula FROM peliculas WHERE titulo=?",movie(suffix)); }
  static int exec(String sql, Object... args) throws Exception {
    try(PreparedStatement p=c.prepareStatement(sql)){for(int i=0;i<args.length;i++)p.setObject(i+1,args[i]); return p.executeUpdate();}
  }
  static void rows(String sql, Object... args) throws Exception {
    try(PreparedStatement p=c.prepareStatement(sql)){for(int i=0;i<args.length;i++)p.setObject(i+1,args[i]); try(ResultSet r=p.executeQuery()){int n=r.getMetaData().getColumnCount(); while(r.next()){for(int i=1;i<=n;i++){if(i>1)System.out.print("|"); Object v=r.getObject(i);System.out.print(v==null?"NULL":v.toString());}System.out.println();}}}
  }
  public static void main(String[] a) throws Exception {
    if(a.length<2 || !a[0].matches("[0-9]{8}")) throw new IllegalArgumentException("Identificador inválido");
    run=a[0]; String action=a[1];
    try(Connection con=ConexionDB.obtenerConexion()){c=con; try(Statement s=c.createStatement()){s.execute("ALTER SESSION DISABLE PARALLEL DML");} c.setAutoCommit(false);
      try {
        switch(action){
        case "setup":
          String password=System.getenv("QA_PASSWORD"); if(password==null || password.isBlank())throw new Exception("Falta QA_PASSWORD");
          try(PreparedStatement p=c.prepareStatement("SELECT (SELECT COUNT(*) FROM usuario WHERE ced_usuario IN (?,?,?)) + (SELECT COUNT(*) FROM peliculas WHERE titulo IN (?,?,?,?,?,?)) FROM dual")){
            p.setString(1,user("A"));p.setString(2,user("B"));p.setString(3,user("R")); for(int i=0;i<6;i++)p.setString(i+4,movie(new String[]{"RETURN","PAIR1","PAIR2","SAFE","LAST","INVENTORY"}[i]));
            try(ResultSet r=p.executeQuery()){r.next();if(r.getInt(1)!=0)throw new Exception("Identificadores ya utilizados; no se modifica nada");}}
          for(String x:new String[]{"A","B"})exec("INSERT INTO usuario(ced_usuario,primer_nombre_usuario,primer_apellido_usuario,rol,contrasena) VALUES(?, 'QA','AUTOMATIZACION','1',?)",user(x),password);
          for(String x:new String[]{"RETURN","PAIR1","PAIR2","SAFE","LAST"}) {
            exec("INSERT INTO peliculas(titulo,precio_unidad,fecha_estreno,sinopsis,id_clasificacion) VALUES(?,?,DATE '1990-01-01','Fixture automatizada',(SELECT MIN(id_clasificacion) FROM clasificacion))",movie(x),x.equals("PAIR1")?2.5:x.equals("PAIR2")?3:4);
            exec("INSERT INTO vhs(estado_fisico_vhs,id_pelicula) VALUES(?,?)",x.equals("RETURN")?"ALQUILADO":"DISPONIBLE",mid(x));
          }
          exec("INSERT INTO alquiler(estado_alquiler,fecha_alquiler,fecha_limite,id_usuario_cliente,id_vhs,id_usuario_empleado) SELECT 'PENDIENTE',SYSDATE-1,SYSDATE+10,?,v.id_vhs,(SELECT MIN(id_usuario) FROM usuario WHERE rol='2') FROM vhs v WHERE v.id_pelicula=?",uid("A"),mid("RETURN"));
          c.commit(); System.out.println("SETUP_OK"); break;
        case "ids":
          rows("SELECT p.id_pelicula,v.id_vhs FROM peliculas p JOIN vhs v ON v.id_pelicula=p.id_pelicula WHERE p.titulo=?",movie(a[2])); break;
        case "rental":
          rows("SELECT a.id_alquiler,a.estado_alquiler,TO_CHAR(a.fecha_devolucion,'YYYY-MM-DD HH24:MI:SS'),v.estado_fisico_vhs FROM alquiler a JOIN vhs v ON v.id_vhs=a.id_vhs JOIN peliculas p ON p.id_pelicula=v.id_pelicula WHERE p.titulo=? ORDER BY a.id_alquiler",movie(a[2])); break;
        case "counts":
          rows("SELECT (SELECT COUNT(*) FROM alquiler al JOIN usuario u ON u.id_usuario=al.id_usuario_cliente WHERE u.ced_usuario=? AND al.id_vhs IN (SELECT v.id_vhs FROM vhs v JOIN peliculas p ON p.id_pelicula=v.id_pelicula WHERE p.titulo=?)),(SELECT COUNT(*) FROM vhs v JOIN peliculas p ON p.id_pelicula=v.id_pelicula WHERE p.titulo=? AND v.estado_fisico_vhs='DISPONIBLE') FROM dual",user(a[2]),movie(a[3]),movie(a[3])); break;
        case "registration":
          rows("SELECT u.rol,(SELECT COUNT(*) FROM usuarioemail e WHERE e.id_usuario=u.id_usuario AND e.email=?),(SELECT COUNT(*) FROM TarjetaUsuario su WHERE su.id_usuario=u.id_usuario) FROM usuario u WHERE u.ced_usuario=?", "qa."+run+"@example.invalid",user("R")); break;
        case "inventory":
          rows("SELECT p.id_pelicula,(SELECT COUNT(*) FROM vhs v WHERE v.id_pelicula=p.id_pelicula),(SELECT COUNT(*) FROM peliculasgeneros g WHERE g.id_pelicula=p.id_pelicula),(SELECT COUNT(*) FROM publicacion pub WHERE pub.id_pelicula=p.id_pelicula) FROM peliculas p WHERE p.titulo=?",movie("INVENTORY")); break;
        case "verify":
          rows("SELECT (SELECT COUNT(*) FROM usuario WHERE ced_usuario IN (?,?,?)), (SELECT COUNT(*) FROM peliculas WHERE titulo IN (?,?,?,?,?,?)), (SELECT COUNT(*) FROM usuarioemail WHERE email=?) FROM dual", user("A"),user("B"),user("R"),movie("RETURN"),movie("PAIR1"),movie("PAIR2"),movie("SAFE"),movie("LAST"),movie("INVENTORY"),"qa."+run+"@example.invalid"); break;
        case "cleanup":
          // Los alquileres solo se eliminan si pertenecen a usuarios Y películas de esta ejecución.
          exec("DELETE FROM alquiler WHERE id_usuario_cliente IN (SELECT id_usuario FROM usuario WHERE ced_usuario IN (?,?)) AND id_vhs IN (SELECT v.id_vhs FROM vhs v JOIN peliculas p ON p.id_pelicula=v.id_pelicula WHERE p.titulo IN (?,?,?,?,?))",user("A"),user("B"),movie("RETURN"),movie("PAIR1"),movie("PAIR2"),movie("SAFE"),movie("LAST"));
          for(String x:new String[]{"RETURN","PAIR1","PAIR2","SAFE","LAST","INVENTORY"}) {
            exec("DELETE FROM publicacion WHERE id_pelicula IN (SELECT id_pelicula FROM peliculas WHERE titulo=?)",movie(x));
            exec("DELETE FROM peliculasgeneros WHERE id_pelicula IN (SELECT id_pelicula FROM peliculas WHERE titulo=?)",movie(x));
            exec("DELETE FROM vhs WHERE id_pelicula IN (SELECT id_pelicula FROM peliculas WHERE titulo=?)",movie(x));
            exec("DELETE FROM peliculas WHERE titulo=?",movie(x));
          }
          for(String x:new String[]{"A","B","R"}) {
            exec("DELETE FROM TarjetaUsuario WHERE id_usuario IN (SELECT id_usuario FROM usuario WHERE ced_usuario=?)",user(x));
            exec("DELETE FROM usuarioemail WHERE id_usuario IN (SELECT id_usuario FROM usuario WHERE ced_usuario=?)",user(x));
            exec("DELETE FROM usuariotelefono WHERE id_usuario IN (SELECT id_usuario FROM usuario WHERE ced_usuario=?)",user(x));
            exec("DELETE FROM usuario WHERE ced_usuario=?",user(x));
          }
          c.commit(); System.out.println("CLEANUP_OK"); break;
        default: throw new Exception("Acción desconocida");
        }
      }catch(Exception e){c.rollback(); throw e;}
    }
  }
}
