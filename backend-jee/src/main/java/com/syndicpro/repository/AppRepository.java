package com.syndicpro.repository;

import com.syndicpro.config.Database;
import com.syndicpro.dto.CreateAppelRequest;
import com.syndicpro.dto.CreateInvitationRequest;
import com.syndicpro.dto.CreateLotRequest;
import com.syndicpro.dto.CreatePaiementRequest;
import com.syndicpro.dto.CreateResidenceRequest;
import com.syndicpro.model.User;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public class AppRepository {
    public Map<String, Object> getAppData(User actor) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("organisation", organisation(actor));
        data.put("residences", residences(actor));
        data.put("lots", lots(actor));
        data.put("coproprietaires", coproprietaires(actor));
        data.put("appels", appels(actor));
        data.put("repartitionPreview", repartitionPreview(actor));
        data.put("paiements", paiements(actor));
        data.put("finances", finances(actor));
        data.put("fournisseurs", fournisseurs());
        data.put("depenses", depenses(actor));
        data.put("invitations", invitations(actor));
        data.put("auditLogs", auditLogs());
        data.put("notifications", notifications(actor));
        data.put("platformTenants", platformTenants(actor));
        return data;
    }

    public List<Map<String, Object>> residences(User actor) {
        return queryList("""
            SELECT id, nom, quartier, adresse, lots, coproprietaires, taux_recouvrement,
                   solde_banque, solde_caisse, impayes, statut
            FROM residences
        """ + tenantWhere(actor) + " ORDER BY id DESC", rs -> mapOf(
            "id", rs.getLong("id"),
            "nom", rs.getString("nom"),
            "quartier", rs.getString("quartier"),
            "adresse", rs.getString("adresse"),
            "lots", rs.getInt("lots"),
            "coproprietaires", rs.getInt("coproprietaires"),
            "tauxRecouvrement", rs.getInt("taux_recouvrement"),
            "soldeBanque", rs.getDouble("solde_banque"),
            "soldeCaisse", rs.getDouble("solde_caisse"),
            "impayes", rs.getDouble("impayes"),
            "statut", rs.getString("statut")
        ));
    }

    public List<Map<String, Object>> allResidences() {
        return queryList("""
            SELECT id, nom, quartier, adresse, lots, coproprietaires, taux_recouvrement,
                   solde_banque, solde_caisse, impayes, statut
            FROM residences ORDER BY id DESC
        """, rs -> mapOf(
            "id", rs.getLong("id"),
            "nom", rs.getString("nom"),
            "quartier", rs.getString("quartier"),
            "adresse", rs.getString("adresse"),
            "lots", rs.getInt("lots"),
            "coproprietaires", rs.getInt("coproprietaires"),
            "tauxRecouvrement", rs.getInt("taux_recouvrement"),
            "soldeBanque", rs.getDouble("solde_banque"),
            "soldeCaisse", rs.getDouble("solde_caisse"),
            "impayes", rs.getDouble("impayes"),
            "statut", rs.getString("statut")
        ));
    }

    public List<Map<String, Object>> lots(User actor) {
        return queryList("SELECT * FROM lots" + tenantWhere(actor) + " ORDER BY id DESC", rs -> mapOf(
            "id", rs.getLong("id"),
            "residence", rs.getString("residence"),
            "numero", rs.getString("numero"),
            "type", rs.getString("type"),
            "surface", rs.getDouble("surface"),
            "quotePart", rs.getDouble("quote_part"),
            "proprietaire", rs.getString("proprietaire")
        ));
    }

    public List<Map<String, Object>> appels(User actor) {
        return queryList("SELECT * FROM appels" + tenantWhere(actor) + " ORDER BY id DESC", rs -> mapOf(
            "id", rs.getLong("id"),
            "residence", rs.getString("residence"),
            "cotisation", rs.getString("cotisation"),
            "repartition", rs.getString("repartition"),
            "exercice", rs.getInt("exercice"),
            "montant", rs.getDouble("montant"),
            "dateEmission", rs.getString("date_emission"),
            "dateLimite", rs.getString("date_limite"),
            "statut", rs.getString("statut"),
            "lignes", rs.getInt("lignes"),
            "paye", rs.getDouble("paye")
        ));
    }

    public List<Map<String, Object>> paiements(User actor) {
        return queryList("SELECT * FROM paiements" + tenantWhere(actor) + " ORDER BY id DESC", rs -> mapOf(
            "id", rs.getLong("id"),
            "coproprietaire", rs.getString("coproprietaire"),
            "residence", rs.getString("residence"),
            "appel", rs.getString("appel"),
            "montant", rs.getDouble("montant"),
            "mode", rs.getString("mode"),
            "date", rs.getString("date_paiement"),
            "statut", rs.getString("statut")
        ));
    }

    public List<Map<String, Object>> invitations(User actor) {
        return queryList("SELECT * FROM invitations" + tenantWhere(actor) + " ORDER BY id DESC", rs -> mapOf(
            "id", rs.getLong("id"),
            "email", rs.getString("email"),
            "lot", rs.getString("lot"),
            "canal", rs.getString("canal"),
            "expiry", rs.getString("expiry"),
            "statut", rs.getString("statut"),
            "token", rs.getString("token")
        ));
    }

    public List<Map<String, Object>> auditLogs() {
        return queryList("SELECT * FROM audit_logs ORDER BY id DESC", rs -> mapOf(
            "id", rs.getLong("id"),
            "date", rs.getString("log_date"),
            "acteur", rs.getString("acteur"),
            "action", rs.getString("action"),
            "cible", rs.getString("cible")
        ));
    }

    public Map<String, Object> createLot(CreateLotRequest request, User actor) {
        String sql = """
            INSERT INTO lots(organization_id, residence, numero, type, surface, quote_part, proprietaire)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """;
        try (Connection connection = Database.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setLong(1, actorOrganizationId(actor));
            statement.setString(2, request.residence);
            statement.setString(3, request.numero);
            statement.setString(4, request.type == null || request.type.isBlank() ? "Appartement" : request.type);
            statement.setDouble(5, request.surface);
            statement.setDouble(6, request.quotePart);
            statement.setString(7, request.proprietaire == null || request.proprietaire.isBlank() ? "Non affecte" : request.proprietaire);
            statement.executeUpdate();

            try (PreparedStatement update = connection.prepareStatement("""
                UPDATE residences
                SET lots = (SELECT COUNT(*) FROM lots WHERE residence = ?)
                WHERE nom = ? AND organization_id = ?
            """)) {
                update.setString(1, request.residence);
                update.setString(2, request.residence);
                update.setLong(3, actorOrganizationId(actor));
                update.executeUpdate();
            }

            addAudit(actorName(actor), "Creation lot", request.residence + " - " + request.numero);
            return lots(actor).get(0);
        } catch (Exception error) {
            throw new IllegalStateException("Cannot create lot", error);
        }
    }

    public Map<String, Object> createResidence(CreateResidenceRequest request, User actor) {
        String sql = """
            INSERT INTO residences(organization_id, nom, quartier, adresse, lots, coproprietaires, taux_recouvrement, solde_banque, solde_caisse, impayes, statut)
            VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, 0, 'ACTIVE')
        """;
        try (Connection connection = Database.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setLong(1, actorOrganizationId(actor));
            statement.setString(2, request.nom);
            statement.setString(3, request.quartier);
            statement.setString(4, request.adresse);
            statement.setInt(5, request.lots);
            statement.setInt(6, request.coproprietaires);
            statement.setDouble(7, request.soldeBanque);
            statement.setDouble(8, request.soldeCaisse);
            statement.executeUpdate();
            addAudit(actorName(actor), "Creation residence", request.nom);
            return residences(actor).get(0);
        } catch (Exception error) {
            throw new IllegalStateException("Cannot create residence", error);
        }
    }

    public Map<String, Object> createAppel(CreateAppelRequest request, User actor) {
        String sql = """
            INSERT INTO appels(organization_id, residence, cotisation, repartition, exercice, montant, date_emission, date_limite, statut, lignes, paye)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ENVOYE', ?, 0)
        """;
        int lignes = Math.max(countLotsForResidence(request.residence, actor), 1);
        try (Connection connection = Database.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setLong(1, actorOrganizationId(actor));
            statement.setString(2, request.residence);
            statement.setString(3, request.cotisation);
            statement.setString(4, request.repartition == null ? "QUOTE_PART" : request.repartition);
            statement.setInt(5, request.exercice == 0 ? LocalDate.now().getYear() : request.exercice);
            statement.setDouble(6, request.montant);
            statement.setString(7, LocalDate.now().toString());
            statement.setString(8, request.dateLimite);
            statement.setInt(9, lignes);
            statement.executeUpdate();
            addAudit(actorName(actor), "Creation appel de fonds", request.residence + " - " + request.cotisation);
            return appels(actor).get(0);
        } catch (Exception error) {
            throw new IllegalStateException("Cannot create appel", error);
        }
    }

    public Map<String, Object> recordPayment(CreatePaiementRequest request, User actor) {
        String sql = """
            INSERT INTO paiements(organization_id, coproprietaire, residence, appel, montant, mode, date_paiement, statut)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'VALIDE')
        """;
        try (Connection connection = Database.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setLong(1, actorOrganizationId(actor));
            statement.setString(2, request.coproprietaire);
            statement.setString(3, request.residence);
            statement.setString(4, request.appel);
            statement.setDouble(5, request.montant);
            statement.setString(6, request.mode == null ? "Virement" : request.mode);
            statement.setString(7, LocalDate.now().toString());
            statement.executeUpdate();

            try (PreparedStatement update = connection.prepareStatement("""
                UPDATE appels SET paye = LEAST(montant, paye + ?)
                WHERE residence = ? AND cotisation = ? AND organization_id = ?
            """)) {
                update.setDouble(1, request.montant);
                update.setString(2, request.residence);
                update.setString(3, request.appel);
                update.setLong(4, actorOrganizationId(actor));
                update.executeUpdate();
            }

            try (PreparedStatement movement = connection.prepareStatement("""
                INSERT INTO mouvements_financiers(organization_id, date_mouvement, type, origine, residence, montant)
                VALUES (?, ?, 'ENTREE', ?, ?, ?)
            """)) {
                movement.setLong(1, actorOrganizationId(actor));
                movement.setString(2, LocalDate.now().toString());
                movement.setString(3, "Paiement " + (request.mode == null ? "Virement" : request.mode));
                movement.setString(4, request.residence);
                movement.setDouble(5, request.montant);
                movement.executeUpdate();
            }

            addAudit(actorName(actor), "Validation paiement", request.coproprietaire + " - " + request.mode);
            return paiements(actor).get(0);
        } catch (Exception error) {
            throw new IllegalStateException("Cannot record payment", error);
        }
    }

    public Map<String, Object> createInvitation(CreateInvitationRequest request, User actor) {
        String sql = "INSERT INTO invitations(organization_id, email, lot, canal, expiry, statut, token) VALUES (?, ?, ?, ?, ?, 'ENVOYE', ?)";
        try (Connection connection = Database.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setLong(1, actorOrganizationId(actor));
            statement.setString(2, request.email);
            statement.setString(3, request.lot);
            statement.setString(4, request.canal == null ? "Email" : request.canal);
            statement.setString(5, LocalDate.now().plusDays(7).toString());
            statement.setString(6, UUID.randomUUID().toString());
            statement.executeUpdate();
            addAudit(actorName(actor), "Envoi invitation", request.email + " - " + request.lot);
            return invitations(actor).get(0);
        } catch (Exception error) {
            throw new IllegalStateException("Cannot create invitation", error);
        }
    }

    public boolean lotExists(String lot, User actor) {
        String sql = "SELECT 1 FROM lots WHERE numero = ? AND organization_id = ? LIMIT 1";
        try (Connection connection = Database.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, lot);
            statement.setLong(2, actorOrganizationId(actor));
            ResultSet rs = statement.executeQuery();
            return rs.next();
        } catch (Exception error) {
            throw new IllegalStateException("Cannot verify lot", error);
        }
    }

    private Map<String, Object> organisation(User actor) {
        List<Map<String, Object>> residences = residences(actor);
        int lots = residences.stream().mapToInt(item -> ((Number) item.get("lots")).intValue()).sum();
        List<Map<String, Object>> orgRows = queryList("""
            SELECT nom, ville, plan, statut FROM organizations
        """ + (isSuperAdmin(actor) ? " ORDER BY id LIMIT 1" : " WHERE id = " + actorOrganizationId(actor)), rs -> mapOf(
            "nom", rs.getString("nom"),
            "ville", rs.getString("ville"),
            "plan", rs.getString("plan"),
            "statut", rs.getString("statut")
        ));
        Map<String, Object> org = orgRows.stream().findFirst().orElse(mapOf(
            "nom", "Administration SyndicPro",
            "ville", "",
            "plan", "",
            "statut", "ACTIVE"
        ));
        String name = String.valueOf(org.get("nom"));

        return mapOf(
            "nom", name,
            "type", isSuperAdmin(actor) ? "PLATEFORME" : "SYNDIC",
            "plan", org.get("plan"),
            "statut", org.get("statut"),
            "maxResidences", 10,
            "residencesActives", residences.size(),
            "lotsGeres", lots,
            "mrr", 0,
            "trialEndsAt", "",
            "organizationId", actor.organizationId
        );
    }

    private List<Map<String, Object>> coproprietaires(User actor) {
        String where = " WHERE role = 'COPROPRIETAIRE'";
        if (!isSuperAdmin(actor)) {
            where += " AND organization_id = " + actorOrganizationId(actor);
        }
        return queryList("""
            SELECT id, prenom, nom, email, telephone, organisation, status
            FROM users
        """ + where + " ORDER BY id DESC", rs -> mapOf(
            "id", rs.getLong("id"),
            "nom", rs.getString("prenom") + " " + rs.getString("nom"),
            "email", rs.getString("email"),
            "telephone", rs.getString("telephone"),
            "lots", "",
            "residence", rs.getString("organisation"),
            "statut", rs.getString("status"),
            "solde", 0
        ));
    }

    private List<Map<String, Object>> repartitionPreview(User actor) {
        List<Map<String, Object>> lotRows = lots(actor);
        double baseAmount = appels(actor).stream()
            .findFirst()
            .map(row -> ((Number) row.get("montant")).doubleValue())
            .orElse(0.0);
        double equalAmount = lotRows.isEmpty() ? 0 : baseAmount / lotRows.size();
        List<Map<String, Object>> preview = new ArrayList<>();
        for (Map<String, Object> lot : lotRows.stream().limit(4).toList()) {
            double quotePart = ((Number) lot.get("quotePart")).doubleValue();
            preview.add(mapOf(
                "lot", lot.get("numero"),
                "proprietaire", lot.get("proprietaire"),
                "quotePart", quotePart,
                "egalitaire", Math.round(equalAmount),
                "quotePartMontant", Math.round(baseAmount * quotePart)
            ));
        }
        return preview;
    }

    private Map<String, Object> finances(User actor) {
        return mapOf(
            "banques", queryList("SELECT nom, residence, rib, solde FROM banques" + tenantWhere(actor) + " ORDER BY id DESC", rs -> mapOf(
                "nom", rs.getString("nom"),
                "residence", rs.getString("residence"),
                "rib", rs.getString("rib"),
                "solde", rs.getDouble("solde")
            )),
            "caisses", queryList("SELECT type, residence, solde FROM caisses" + tenantWhere(actor) + " ORDER BY id DESC", rs -> mapOf(
                "type", rs.getString("type"),
                "residence", rs.getString("residence"),
                "solde", rs.getDouble("solde")
            )),
            "mouvements", queryList("SELECT date_mouvement, type, origine, residence, montant FROM mouvements_financiers" + tenantWhere(actor) + " ORDER BY id DESC", rs -> mapOf(
                "date", rs.getString("date_mouvement"),
                "type", rs.getString("type"),
                "origine", rs.getString("origine"),
                "residence", rs.getString("residence"),
                "montant", rs.getDouble("montant")
            ))
        );
    }

    private List<Map<String, Object>> fournisseurs() {
        return queryList("SELECT nom, categorie, telephone, solde FROM fournisseurs ORDER BY id DESC", rs -> mapOf(
            "nom", rs.getString("nom"),
            "categorie", rs.getString("categorie"),
            "telephone", rs.getString("telephone"),
            "solde", rs.getDouble("solde")
        ));
    }

    private List<Map<String, Object>> depenses(User actor) {
        return queryList("SELECT date_depense, residence, categorie, fournisseur, montant, statut FROM depenses" + tenantWhere(actor) + " ORDER BY id DESC", rs -> mapOf(
            "date", rs.getString("date_depense"),
            "residence", rs.getString("residence"),
            "categorie", rs.getString("categorie"),
            "fournisseur", rs.getString("fournisseur"),
            "montant", rs.getDouble("montant"),
            "statut", rs.getString("statut")
        ));
    }

    private List<String> notifications(User actor) {
        List<String> items = new ArrayList<>();
        double unpaid = appels(actor).stream()
            .mapToDouble(row -> ((Number) row.get("montant")).doubleValue() - ((Number) row.get("paye")).doubleValue())
            .filter(value -> value > 0)
            .sum();
        long activeInvitations = invitations(actor).stream()
            .filter(row -> !"EXPIRE".equals(row.get("statut")))
            .count();

        if (unpaid > 0) items.add("Montant impaye a suivre : " + Math.round(unpaid) + " MAD.");
        if (activeInvitations > 0) items.add(activeInvitations + " invitations coproprietaires en cours.");
        if (items.isEmpty()) items.add("Aucune alerte prioritaire.");
        return items;
    }

    private List<Map<String, Object>> platformTenants(User actor) {
        if (!isSuperAdmin(actor)) {
            return List.of();
        }
        return queryList("""
            SELECT o.id, o.nom AS organisation, COALESCE(o.ville, '') AS ville, o.plan, o.statut,
                   COUNT(u.id) AS users_count,
                   COALESCE((SELECT COUNT(*) FROM residences r WHERE r.organization_id = o.id), 0) AS residences_count
            FROM organizations o
            LEFT JOIN users u ON u.organization_id = o.id
            GROUP BY o.id, o.nom, o.ville, o.plan, o.statut
            ORDER BY o.id DESC
        """, rs -> mapOf(
            "id", rs.getLong("id"),
            "organisation", rs.getString("organisation"),
            "ville", rs.getString("ville"),
            "plan", rs.getString("plan"),
            "residences", rs.getInt("residences_count"),
            "mrr", 0,
            "statut", rs.getString("statut"),
            "users", rs.getInt("users_count")
        ));
    }

    private int countLotsForResidence(String residence, User actor) {
        return (int) lots(actor).stream()
            .filter(lot -> String.valueOf(residence).contains(String.valueOf(lot.get("residence"))))
            .count();
    }

    private String tenantWhere(User actor) {
        if (isSuperAdmin(actor)) return "";
        return " WHERE organization_id = " + actorOrganizationId(actor);
    }

    private boolean isSuperAdmin(User actor) {
        return actor != null && "SUPER_ADMIN".equals(actor.role);
    }

    private long actorOrganizationId(User actor) {
        if (actor == null || actor.organizationId == null) {
            throw new IllegalStateException("Actor organization is missing");
        }
        return actor.organizationId;
    }

    private String actorName(User actor) {
        if (actor == null) return "Systeme";
        return (actor.prenom + " " + actor.nom).trim();
    }

    private void addAudit(String acteur, String action, String cible) throws Exception {
        try (Connection connection = Database.getConnection();
             PreparedStatement statement = connection.prepareStatement("""
                 INSERT INTO audit_logs(log_date, acteur, action, cible) VALUES (?, ?, ?, ?)
             """)) {
            statement.setString(1, LocalDateTime.now().toString().substring(0, 16).replace('T', ' '));
            statement.setString(2, acteur == null ? "Systeme" : acteur);
            statement.setString(3, action);
            statement.setString(4, cible);
            statement.executeUpdate();
        }
    }

    private interface RowMapper {
        Map<String, Object> map(ResultSet rs) throws Exception;
    }

    private List<Map<String, Object>> queryList(String sql, RowMapper mapper) {
        try (Connection connection = Database.getConnection();
             Statement statement = connection.createStatement();
             ResultSet rs = statement.executeQuery(sql)) {
            List<Map<String, Object>> rows = new ArrayList<>();
            while (rs.next()) rows.add(mapper.map(rs));
            return rows;
        } catch (Exception error) {
            throw new IllegalStateException("Cannot query app data", error);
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
