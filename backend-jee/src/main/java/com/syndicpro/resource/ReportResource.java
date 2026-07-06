package com.syndicpro.resource;

import com.syndicpro.model.User;
import com.syndicpro.service.ReportService;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

@Path("/api")
public class ReportResource {
    private final ReportService reportService = new ReportService();

    @GET
    @Path("/reports/exercice/{year}.pdf")
    @Produces("application/pdf")
    public Response exercice(@PathParam("year") int year, @Context ContainerRequestContext context) {
        byte[] pdf = reportService.exerciceReport(year, user(context));
        return pdf("rapport-exercice-" + year + ".pdf", pdf);
    }

    @GET
    @Path("/paiements/{id}/receipt.pdf")
    @Produces("application/pdf")
    public Response receipt(@PathParam("id") long id, @Context ContainerRequestContext context) {
        byte[] pdf = reportService.paymentReceipt(id, user(context));
        return pdf("recu-paiement-" + id + ".pdf", pdf);
    }

    private Response pdf(String filename, byte[] bytes) {
        return Response.ok(bytes, "application/pdf")
            .header("Content-Disposition", "attachment; filename=\"" + filename + "\"")
            .type(MediaType.valueOf("application/pdf"))
            .build();
    }

    private User user(ContainerRequestContext context) {
        return (User) context.getProperty("user");
    }
}
