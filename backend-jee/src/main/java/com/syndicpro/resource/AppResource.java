package com.syndicpro.resource;

import com.syndicpro.dto.CreateAppelRequest;
import com.syndicpro.dto.CreateInvitationRequest;
import com.syndicpro.dto.CreateLotRequest;
import com.syndicpro.dto.CreatePaiementRequest;
import com.syndicpro.dto.CreateResidenceRequest;
import com.syndicpro.model.User;
import com.syndicpro.service.AppService;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;

import java.util.Map;

@Path("/api")
@Consumes(MediaType.APPLICATION_JSON)
@Produces(MediaType.APPLICATION_JSON)
public class AppResource {
    private final AppService appService = new AppService();

    @GET
    @Path("/app-data")
    public Map<String, Object> appData(@Context ContainerRequestContext context) {
        return appService.appData(user(context));
    }

    @GET
    @Path("/dashboard/portfolio")
    public Map<String, Object> dashboard(@Context ContainerRequestContext context) {
        return appService.appData(user(context));
    }

    @GET
    @Path("/residences")
    public Object residences(@Context ContainerRequestContext context) {
        return appService.residences(user(context));
    }

    @POST
    @Path("/residences")
    public Object createResidence(CreateResidenceRequest request, @Context ContainerRequestContext context) {
        return appService.createResidence(request, user(context));
    }

    @GET
    @Path("/lots")
    public Object lots(@Context ContainerRequestContext context) {
        return appService.lots(user(context));
    }

    @POST
    @Path("/lots")
    public Object createLot(CreateLotRequest request, @Context ContainerRequestContext context) {
        return appService.createLot(request, user(context));
    }

    @GET
    @Path("/appels")
    public Object appels(@Context ContainerRequestContext context) {
        return appService.appels(user(context));
    }

    @POST
    @Path("/appels")
    public Object createAppel(CreateAppelRequest request, @Context ContainerRequestContext context) {
        return appService.createAppel(request, user(context));
    }

    @GET
    @Path("/paiements")
    public Object paiements(@Context ContainerRequestContext context) {
        return appService.paiements(user(context));
    }

    @POST
    @Path("/paiements")
    public Object recordPayment(CreatePaiementRequest request, @Context ContainerRequestContext context) {
        return appService.recordPayment(request, user(context));
    }

    @GET
    @Path("/invitations")
    public Object invitations(@Context ContainerRequestContext context) {
        return appService.invitations(user(context));
    }

    @POST
    @Path("/invitations")
    public Object createInvitation(CreateInvitationRequest request, @Context ContainerRequestContext context) {
        return appService.createInvitation(request, user(context));
    }

    private User user(ContainerRequestContext context) {
        return (User) context.getProperty("user");
    }
}
