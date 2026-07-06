package com.syndicpro.repository;

import com.syndicpro.config.Database;
import com.syndicpro.dto.CreateSyndicRequest;
import org.mindrot.jbcrypt.BCrypt;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class AdminRepository {
    public List<Map<String, Object>> syndics() {
        return queryList("""
            SELECT u.id, u.organization_id, u.prenom, u.nom, u.email, u.telephone, u.ville,
                   u.status, u.verified, o.nom AS organisation, o.plan, o.statut AS organisation_statut,
                   COALESCE((SELECT COUNT(*) FROM residences r WHERE r.organization_id = u.organization_id), 0) AS residences_count,
                   COALESCE((SELECT COUNT(*) FROM users c WHERE c.organization_id = u.organization_id AND c.role = 'COPROPRIETAIRE'), 0) AS coproprietaires_count
            FROM users u
            LEFT JOIN organizations o ON o.id = u.organization_id
            WHERE u.role = 'SYNDIC'
            ORDER BY u.id DESC
        """, this::mapSyndic);
    }

    public List<Map<String, Object>> coproprietaires() {
        return queryList("""
            SELECT u.id, u.organization_id, u.prenom, u.nom, u.email, u.telephone, u.status,
                   o.nom AS organisation, COALESCE(u.ville, o.ville, '') AS ville
            FROM users u
            LEFT JOIN organizations o ON o.id = u.organization_id
            WHERE u.role = 'COPROPRIETAIRE'
            ORDER BY u.id DESC
        """, rs -> mapOf(
            "id", rs.getLong("id"),
            "organizationId", rs.getLong("organization_id"),
            "nom", rs.getString("prenom") + " " + rs.getString("nom"),
            "email", rs.getString("email"),
            "telephone", rs.getString("telephone"),
            "organisation", rs.getString("organisation"),
            "ville", rs.getString("ville"),
            "status", rs.getString("status")
        ));
    }

    public Map<String, Object> createSyndic(CreateSyndicRequest request) {
        String[] names = request.fullName.trim().split("\\s+", 2);
        String city = blankToDefault(request.city, "Tanger");
        String organisation = blankToDefault(request.organisation, request.fullName.trim());
        String plan = blankToDefault(request.plan, "STARTER").toUpperCase();

        try (Connection connection = Database.getConnection()) {
            long organizationId = Database.findOrCreateOrganization(connection, organisation, city, plan);
            String sql = """
                INSERT INTO users(organization_id, prenom, nom, email, telephone, role, organisation, ville, password_hash, verified, status)
                VALUES (?, ?, ?, ?, ?, 'SYNDIC', ?, ?, ?, TRUE, 'ACTIF')
                RETURNING id
            """;
            try (PreparedStatement statement = connection.prepareStatement(sql)) {
                statement.setLong(1, organizationId);
                statement.setString(2, names[0]);
                statement.setString(3, names.length > 1 ? names[1] : "Syndic");
                statement.setString(4, request.email.trim().toLowerCase());
                statement.setString(5, request.phone);
                statement.setString(6, organisation);
                statement.setString(7, city);
                statement.setString(8, BCrypt.hashpw(request.password, BCrypt.gensalt(10)));
                statement.executeQuery().next();
            }
            return findSyndicByEmail(request.email);
        } catch (Exception error) {
            throw new IllegalStateException("Cannot create syndic", error);
        }
    }

    public Map<String, Object> updateSyndicStatus(long userId, String status) {
        String normalized = normalizeUserStatus(status);
        try (Connection connection = Database.getConnection();
             PreparedStatement statement = connection.prepareStatement("""
                 UPDATE users SET status = ? WHERE id = ? AND role = 'SYNDIC'
             """)) {
            statement.setString(1, normalized);
            statement.setLong(2, userId);
            statement.executeUpdate();
            return findSyndicById(userId);
        } catch (Exception error) {
            throw new IllegalStateException("Cannot update syndic status", error);
        }
    }

    public Map<String, Object> deleteSyndic(long userId) {
        Map<String, Object> syndic = findSyndicById(userId);
        long organizationId = ((Number) syndic.get("organizationId")).longValue();
        try (Connection connection = Database.getConnection()) {
            try (PreparedStatement users = connection.prepareStatement("""
                UPDATE users SET status = 'SUSPENDU' WHERE organization_id = ?
            """)) {
                users.setLong(1, organizationId);
                users.executeUpdate();
            }
            try (PreparedStatement org = connection.prepareStatement("""
                UPDATE organizations SET statut = 'SUPPRIMEE' WHERE id = ?
            """)) {
                org.setLong(1, organizationId);
                org.executeUpdate();
            }
            return findSyndicById(userId);
        } catch (Exception error) {
            throw new IllegalStateException("Cannot delete syndic", error);
        }
    }

    public Map<String, Object> findSyndicById(long userId) {
        return queryList("""
            SELECT u.id, u.organization_id, u.prenom, u.nom, u.email, u.telephone, u.ville,
                   u.status, u.verified, o.nom AS organisation, o.plan, o.statut AS organisation_statut,
                   COALESCE((SELECT COUNT(*) FROM residences r WHERE r.organization_id = u.organization_id), 0) AS residences_count,
                   COALESCE((SELECT COUNT(*) FROM users c WHERE c.organization_id = u.organization_id AND c.role = 'COPROPRIETAIRE'), 0) AS coproprietaires_count
            FROM users u
            LEFT JOIN organizations o ON o.id = u.organization_id
            WHERE u.role = 'SYNDIC' AND u.id = 
        """ + userId, this::mapSyndic).stream().findFirst().orElseThrow();
    }

    private Map<String, Object> findSyndicByEmail(String email) {
        String normalized = email.trim().toLowerCase().replace("'", "''");
        return queryList("""
            SELECT u.id, u.organization_id, u.prenom, u.nom, u.email, u.telephone, u.ville,
                   u.status, u.verified, o.nom AS organisation, o.plan, o.statut AS organisation_statut,
                   COALESCE((SELECT COUNT(*) FROM residences r WHERE r.organization_id = u.organization_id), 0) AS residences_count,
                   COALESCE((SELECT COUNT(*) FROM users c WHERE c.organization_id = u.organization_id AND c.role = 'COPROPRIETAIRE'), 0) AS coproprietaires_count
            FROM users u
            LEFT JOIN organizations o ON o.id = u.organization_id
            WHERE u.role = 'SYNDIC' AND LOWER(u.email) = '
        """ + normalized + "'", this::mapSyndic).stream().findFirst().orElseThrow();
    }

    private Map<String, Object> mapSyndic(ResultSet rs) throws Exception {
        return mapOf(
            "id", rs.getLong("id"),
            "organizationId", rs.getLong("organization_id"),
            "nom", rs.getString("prenom") + " " + rs.getString("nom"),
            "email", rs.getString("email"),
            "telephone", rs.getString("telephone"),
            "ville", rs.getString("ville"),
            "organisation", rs.getString("organisation"),
            "plan", rs.getString("plan"),
            "status", rs.getString("status"),
            "organisationStatut", rs.getString("organisation_statut"),
            "verified", rs.getBoolean("verified"),
            "residences", rs.getInt("residences_count"),
            "coproprietaires", rs.getInt("coproprietaires_count")
        );
    }

    private String normalizeUserStatus(String status) {
        if ("INACTIF".equalsIgnoreCase(status)) return "INACTIF";
        if ("SUSPENDU".equalsIgnoreCase(status)) return "SUSPENDU";
        return "ACTIF";
    }

    private String blankToDefault(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value.trim();
    }

    private interface RowMapper {
        Map<String, Object> map(ResultSet rs) throws Exception;
    }

    private List<Map<String, Object>> queryList(String sql, RowMapper mapper) {
        try (Connection connection = Database.getConnection();
             Statement statement = connection.createStatement();
             ResultSet rs = statement.executeQuery(sql)) {
            java.util.ArrayList<Map<String, Object>> rows = new java.util.ArrayList<>();
            while (rs.next()) rows.add(mapper.map(rs));
            return rows;
        } catch (Exception error) {
            throw new IllegalStateException("Cannot query admin data", error);
        }
    }

    private Map<String, Object> mapOf(Object... values) {
        Map<String, Object> map = new LinkedHashMap<>();
        for (int i = 0; i < values.length; i += 2) {
            map.put(String.valueOf(values[i]), values[i + 1]);
        }
        return map;
    }
}
