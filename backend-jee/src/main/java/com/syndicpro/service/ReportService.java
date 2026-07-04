package com.syndicpro.service;

import com.syndicpro.config.Database;
import com.syndicpro.exception.ApiException;
import com.syndicpro.model.User;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;

import java.io.ByteArrayOutputStream;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

public class ReportService {
    public byte[] exerciceReport(int year, User actor) {
        if (actor == null) throw new ApiException(401, "Token manquant");
        try {
            List<String> lines = new ArrayList<>();
            lines.add("SyndicPro - Rapport comptable exercice " + year);
            lines.add("Genere le " + LocalDate.now());
            lines.add("");
            lines.add("Appels de fonds");
            double called = appendQuery(lines, """
                SELECT residence, cotisation, montant, paye, statut
                FROM appels
                WHERE exercice = ?
            """ + tenantAnd(actor) + " ORDER BY residence, cotisation", year);
            lines.add("");
            lines.add("Paiements");
            double paid = appendQuery(lines, """
                SELECT residence, appel AS cotisation, montant, montant AS paye, statut
                FROM paiements
                WHERE EXTRACT(YEAR FROM date_paiement) = ?
            """ + tenantAnd(actor) + " ORDER BY residence, appel", year);
            lines.add("");
            lines.add("Total appele: " + Math.round(called) + " MAD");
            lines.add("Total paye: " + Math.round(paid) + " MAD");
            lines.add("Reste a recouvrer: " + Math.round(Math.max(called - paid, 0)) + " MAD");
            return renderPdf(lines);
        } catch (Exception error) {
            throw new IllegalStateException("Cannot generate exercice report", error);
        }
    }

    public byte[] paymentReceipt(long paymentId, User actor) {
        if (actor == null) throw new ApiException(401, "Token manquant");
        String sql = """
            SELECT id, coproprietaire, residence, appel, montant, mode, date_paiement, statut
            FROM paiements
            WHERE id = ?
        """ + tenantAnd(actor);

        try (Connection connection = Database.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setLong(1, paymentId);
            ResultSet rs = statement.executeQuery();
            if (!rs.next()) throw new ApiException(404, "Paiement introuvable");

            List<String> lines = List.of(
                "SyndicPro - Recu de paiement",
                "Reference paiement: #" + rs.getLong("id"),
                "Date: " + rs.getString("date_paiement"),
                "",
                "Coproprietaire: " + rs.getString("coproprietaire"),
                "Residence: " + rs.getString("residence"),
                "Appel: " + rs.getString("appel"),
                "Mode: " + rs.getString("mode"),
                "Statut: " + rs.getString("statut"),
                "",
                "Montant paye: " + Math.round(rs.getDouble("montant")) + " MAD"
            );
            return renderPdf(lines);
        } catch (ApiException error) {
            throw error;
        } catch (Exception error) {
            throw new IllegalStateException("Cannot generate payment receipt", error);
        }
    }

    private double appendQuery(List<String> lines, String sql, int year) throws Exception {
        double total = 0;
        try (Connection connection = Database.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, year);
            ResultSet rs = statement.executeQuery();
            while (rs.next()) {
                double montant = rs.getDouble("montant");
                total += montant;
                lines.add("- " + rs.getString("residence") + " | " + rs.getString("cotisation")
                    + " | " + Math.round(montant) + " MAD | paye " + Math.round(rs.getDouble("paye"))
                    + " | " + rs.getString("statut"));
            }
        }
        if (total == 0) lines.add("- Aucune donnee");
        return total;
    }

    private String tenantAnd(User actor) {
        if ("SUPER_ADMIN".equals(actor.role)) return "";
        if (actor.organizationId == null) throw new ApiException(403, "Organisation manquante");
        return " AND organization_id = " + actor.organizationId;
    }

    private byte[] renderPdf(List<String> lines) throws Exception {
        try (PDDocument document = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            PDPage page = new PDPage(PDRectangle.A4);
            document.addPage(page);
            PDPageContentStream content = new PDPageContentStream(document, page);
            content.setLeading(16);
            content.beginText();
            content.setFont(PDType1Font.HELVETICA_BOLD, 15);
            content.newLineAtOffset(52, 790);

            boolean first = true;
            int row = 0;
            for (String line : lines) {
                if (row > 42) {
                    content.endText();
                    content.close();
                    page = new PDPage(PDRectangle.A4);
                    document.addPage(page);
                    content = new PDPageContentStream(document, page);
                    content.setLeading(16);
                    content.beginText();
                    content.newLineAtOffset(52, 790);
                    row = 0;
                    first = true;
                }
                content.setFont(first ? PDType1Font.HELVETICA_BOLD : PDType1Font.HELVETICA, first ? 15 : 10);
                content.showText(clean(line));
                content.newLine();
                first = false;
                row++;
            }
            content.endText();
            content.close();
            document.save(out);
            return out.toByteArray();
        }
    }

    private String clean(String value) {
        return value == null ? "" : value.replaceAll("[^\\x20-\\x7E]", " ");
    }
}
