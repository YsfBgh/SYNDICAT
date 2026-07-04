package com.syndicpro.resource;

import com.syndicpro.dto.CreateSyndicRequest;
import com.syndicpro.dto.UpdateStatusRequest;
import com.syndicpro.model.User;
import com.syndicpro.service.AdminService;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;

@Path("/api/admin")
@Consumes(MediaType.APPLICATION_JSON)
@Produces(MediaType.APPLICATION_JSON)
public class AdminResource {
    private final AdminService adminService = new AdminService();

    @GET
    @Path("/syndics")
    public Object syndics(@Context ContainerRequestContext context) {
        return adminService.syndics(user(context));
    }

    @POST
    @Path("/syndics")
    public Object createSyndic(CreateSyndicRequest request, @Context ContainerRequestContext context) {
        return adminService.createSyndic(request, user(context));
    }

    @POST
    @Path("/syndics/{id}/status")
    public Object updateSyndicStatus(@PathParam("id") long id, UpdateStatusRequest request, @Context ContainerRequestContext context) {
        return adminService.updateSyndicStatus(id, request == null ? null : request.status, user(context));
    }

    @DELETE
    @Path("/syndics/{id}")
    public Object deleteSyndic(@PathParam("id") long id, @Context ContainerRequestContext context) {
        return adminService.deleteSyndic(id, user(context));
    }

    @GET
    @Path("/coproprietaires")
    public Object coproprietaires(@Context ContainerRequestContext context) {
        return adminService.coproprietaires(user(context));
    }

    private User user(ContainerRequestContext context) {
        return (User) context.getProperty("user");
    }
}
