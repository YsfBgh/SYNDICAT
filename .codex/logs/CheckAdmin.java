import java.sql.*;
public class CheckAdmin {
  public static void main(String[] args) throws Exception {
    String url = "jdbc:postgresql://localhost:5433/postgres";
    String user = "postgres";
    String password = "123";
    try (Connection c = DriverManager.getConnection(url,user,password);
         PreparedStatement ps = c.prepareStatement("select id,email,role,status,verified,password_hash from users where lower(email)=?")) {
      ps.setString(1, "admin@syndicat.com");
      ResultSet rs = ps.executeQuery();
      while(rs.next()) System.out.println(rs.getLong(1)+"|"+rs.getString(2)+"|"+rs.getString(3)+"|"+rs.getString(4)+"|"+rs.getBoolean(5)+"|hash="+(rs.getString(6)==null?0:rs.getString(6).length()));
    }
  }
}
