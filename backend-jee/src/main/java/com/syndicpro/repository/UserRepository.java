package com.syndicpro.repository;

import com.syndicpro.config.Database;
import com.syndicpro.model.User;
import org.mindrot.jbcrypt.BCrypt;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.Locale;
import java.util.Optional;

public class UserRepository {
    public record Invitation(String email, String lot, Long organizationId) {
    }

    public Optional<User> findByEmail(String email) {
        String sql = "SELECT * FROM users WHERE LOWER(email) = ?";
        try (Connection connection = Database.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, normalize(email));
            ResultSet rs = statement.executeQuery();
            return rs.next() ? Optional.of(mapUser(rs)) : Optional.empty();
        } catch (Exception error) {
            throw new IllegalStateException("Cannot find user by email", error);
        }
    }

    public Optional<User> findById(long id) {
        try (Connection connection = Database.getConnection();
             PreparedStatement statement = connection.prepareStatement("SELECT * FROM users WHERE id = ?")) {
            statement.setLong(1, id);
            ResultSet rs = statement.executeQuery();
            return rs.next() ? Optional.of(mapUser(rs)) : Optional.empty();
        } catch (Exception error) {
            throw new IllegalStateException("Cannot find user by id", error);
        }
    }

    public User create(Long organizationId, String prenom, String nom, String email, String phone, String role,
                       String organisation, String ville, String passwordHash, boolean verified) {
        String sql = """
            INSERT INTO users(organization_id, prenom, nom, email, telephone, role, organisation, ville, password_hash, verified, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIF')
        """;
        try (Connection connection = Database.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            if (organizationId == null) {
                statement.setNull(1, java.sql.Types.BIGINT);
            } else {
                statement.setLong(1, organizationId);
            }
            statement.setString(2, prenom);
            statement.setString(3, nom);
            statement.setString(4, normalize(email));
            statement.setString(5, phone);
            statement.setString(6, role);
            statement.setString(7, organisation);
            statement.setString(8, ville);
            statement.setString(9, passwordHash);
            statement.setBoolean(10, verified);
            statement.executeUpdate();

            ResultSet keys = statement.getGeneratedKeys();
            keys.next();
            return findById(keys.getLong(1)).orElseThrow();
        } catch (Exception error) {
            throw new IllegalStateException("Cannot create user", error);
        }
    }

    public User markVerified(String email) {
        try (Connection connection = Database.getConnection();
             PreparedStatement statement = connection.prepareStatement("UPDATE users SET verified = TRUE WHERE LOWER(email) = ?")) {
            statement.setString(1, normalize(email));
            statement.executeUpdate();
            return findByEmail(email).orElseThrow();
        } catch (Exception error) {
            throw new IllegalStateException("Cannot verify user", error);
        }
    }

    public User updatePassword(String email, String passwordHash) {
        try (Connection connection = Database.getConnection();
             PreparedStatement statement = connection.prepareStatement("UPDATE users SET password_hash = ? WHERE LOWER(email) = ?")) {
            statement.setString(1, passwordHash);
            statement.setString(2, normalize(email));
            statement.executeUpdate();
            return findByEmail(email).orElseThrow();
        } catch (Exception error) {
            throw new IllegalStateException("Cannot update password", error);
        }
    }

    public void createOtp(String email, String code, String purpose) {
        String sql = "INSERT INTO otp_challenges(email, code_hash, purpose, expires_at, used) VALUES (?, ?, ?, ?, FALSE)";
        try (Connection connection = Database.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, normalize(email));
            statement.setString(2, BCrypt.hashpw(code, BCrypt.gensalt(10)));
            statement.setString(3, purpose);
            statement.setTimestamp(4, Timestamp.valueOf(LocalDateTime.now().plusMinutes(10)));
            statement.executeUpdate();
        } catch (Exception error) {
            throw new IllegalStateException("Cannot create otp challenge", error);
        }
    }

    public boolean consumeOtp(String email, String code, String purpose) {
        String select = """
            SELECT id, code_hash FROM otp_challenges
            WHERE LOWER(email) = ? AND purpose = ? AND used = FALSE AND expires_at > CURRENT_TIMESTAMP
            ORDER BY id DESC LIMIT 1
        """;
        try (Connection connection = Database.getConnection();
             PreparedStatement statement = connection.prepareStatement(select)) {
            statement.setString(1, normalize(email));
            statement.setString(2, purpose);
            ResultSet rs = statement.executeQuery();
            String rawCode = code == null ? "" : code.trim();
            long id = 0;
            boolean matched = false;
            while (rs.next()) {
                if (BCrypt.checkpw(rawCode, rs.getString("code_hash"))) {
                    id = rs.getLong("id");
                    matched = true;
                    break;
                }
            }
            if (!matched) return false;

            try (PreparedStatement update = connection.prepareStatement("UPDATE otp_challenges SET used = TRUE WHERE id = ?")) {
                update.setLong(1, id);
                update.executeUpdate();
            }
            return true;
        } catch (Exception error) {
            throw new IllegalStateException("Cannot consume otp", error);
        }
    }

    public Optional<Invitation> findUsableInvitation(String token) {
        String sql = """
            SELECT email, lot, organization_id
            FROM invitations
            WHERE token = ? AND statut = 'ENVOYE' AND expiry >= CURRENT_DATE
        """;
        try (Connection connection = Database.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, token == null ? "" : token.trim());
            ResultSet rs = statement.executeQuery();
            if (!rs.next()) return Optional.empty();
            Long organizationId = rs.getObject("organization_id") == null ? null : rs.getLong("organization_id");
            return Optional.of(new Invitation(rs.getString("email"), rs.getString("lot"), organizationId));
        } catch (Exception error) {
            throw new IllegalStateException("Cannot find invitation", error);
        }
    }

    public Optional<String> findResidenceForLot(String lot) {
        String sql = "SELECT residence FROM lots WHERE numero = ? LIMIT 1";
        try (Connection connection = Database.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, lot);
            ResultSet rs = statement.executeQuery();
            return rs.next() ? Optional.ofNullable(rs.getString("residence")) : Optional.empty();
        } catch (Exception error) {
            throw new IllegalStateException("Cannot find residence for lot", error);
        }
    }

    public void markInvitationAccepted(String token) {
        try (Connection connection = Database.getConnection();
             PreparedStatement statement = connection.prepareStatement("UPDATE invitations SET statut = 'ACCEPTE' WHERE token = ?")) {
            statement.setString(1, token == null ? "" : token.trim());
            statement.executeUpdate();
        } catch (Exception error) {
            throw new IllegalStateException("Cannot accept invitation", error);
        }
    }

    private User mapUser(ResultSet rs) throws Exception {
        User user = new User();
        user.id = rs.getLong("id");
        user.organizationId = rs.getObject("organization_id") == null ? null : rs.getLong("organization_id");
        user.prenom = rs.getString("prenom");
        user.nom = rs.getString("nom");
        user.email = rs.getString("email");
        user.telephone = rs.getString("telephone");
        user.role = rs.getString("role");
        user.organisation = rs.getString("organisation");
        user.ville = rs.getString("ville");
        user.passwordHash = rs.getString("password_hash");
        user.verified = rs.getBoolean("verified");
        user.status = rs.getString("status");
        return user;
    }

    private String normalize(String email) {
        return String.valueOf(email).trim().toLowerCase(Locale.ROOT);
    }
}
