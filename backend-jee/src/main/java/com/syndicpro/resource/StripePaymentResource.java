package com.syndicpro.resource;

import com.syndicpro.dto.StripeCheckoutRequest;
import com.syndicpro.model.User;
import com.syndicpro.service.StripePaymentService;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.HeaderParam;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;

import java.util.Map;

@Path("/api")
@Produces(MediaType.APPLICATION_JSON)
public class StripePaymentResource {
    private final StripePaymentService stripePaymentService = new StripePaymentService();

    @POST
    @Path("/payments/stripe/checkout-session")
    @Consumes(MediaType.APPLICATION_JSON)
    public Map<String, Object> createCheckoutSession(StripeCheckoutRequest request, @Context ContainerRequestContext context) {
        return stripePaymentService.createCheckoutSession(request, user(context));
    }

    @POST
    @Path("/webhooks/stripe")
    @Consumes(MediaType.APPLICATION_JSON)
    public Map<String, Object> webhook(String payload, @HeaderParam("Stripe-Signature") String signature) {
        return stripePaymentService.handleWebhook(payload, signature);
    }

    private User user(ContainerRequestContext context) {
        return (User) context.getProperty("user");
    }
}
