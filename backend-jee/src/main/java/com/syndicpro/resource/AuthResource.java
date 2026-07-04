package com.syndicpro.resource;

import com.syndicpro.dto.InvitationActivationRequest;
import com.syndicpro.dto.LoginRequest;
import com.syndicpro.dto.OtpRequest;
import com.syndicpro.dto.RegisterRequest;
import com.syndicpro.dto.ResetPasswordRequest;
import com.syndicpro.model.User;
import com.syndicpro.service.AuthService;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;

import java.util.Map;

@Path("/api/auth")
@Consumes(MediaType.APPLICATION_JSON)
@Produces(MediaType.APPLICATION_JSON)
public class AuthResource {
    private final AuthService authService = new AuthService();

    @POST
    @Path("/login")
    public Map<String, Object> login(LoginRequest request) {
        return authService.login(request);
    }

    @POST
    @Path("/register")
    public Map<String, Object> register(RegisterRequest request) {
        return authService.register(request);
    }

    @POST
    @Path("/verify-otp")
    public Map<String, Object> verifyOtp(OtpRequest request) {
        return authService.verifyOtp(request);
    }

    @POST
    @Path("/resend-otp")
    public Map<String, Object> resendOtp(OtpRequest request) {
        return authService.resendOtp(request);
    }

    @POST
    @Path("/request-password-reset")
    public Map<String, Object> requestPasswordReset(Map<String, String> body) {
        return authService.requestPasswordReset(body);
    }

    @POST
    @Path("/reset-password")
    public Map<String, Object> resetPassword(ResetPasswordRequest request) {
        return authService.resetPassword(request);
    }

    @POST
    @Path("/activate-invitation")
    public Map<String, Object> activateInvitation(InvitationActivationRequest request) {
        return authService.activateInvitation(request);
    }

    @GET
    @Path("/me")
    public Map<String, Object> me(@Context ContainerRequestContext request) {
        return authService.me((User) request.getProperty("user"));
    }
}
