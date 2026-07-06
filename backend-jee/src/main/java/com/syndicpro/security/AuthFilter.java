package com.syndicpro.security;

import com.syndicpro.exception.ApiException;
import com.syndicpro.model.User;
import com.syndicpro.repository.UserRepository;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.container.ContainerRequestFilter;
import jakarta.ws.rs.ext.Provider;

import java.util.List;

@Provider
public class AuthFilter implements ContainerRequestFilter {
    private static final List<String> PUBLIC_PATHS = List.of(
        "api/health",
        "api/auth/login",
        "api/auth/register",
        "api/auth/verify-otp",
        "api/auth/resend-otp",
        "api/auth/request-password-reset",
        "api/auth/reset-password",
        "api/auth/activate-invitation",
        "api/webhooks/stripe"
    );

    private final JwtService jwtService = new JwtService();
    private final UserRepository userRepository = new UserRepository();

    @Override
    public void filter(ContainerRequestContext request) {
        String path = request.getUriInfo().getPath();
        if ("OPTIONS".equalsIgnoreCase(request.getMethod()) || isPublic(path)) {
            return;
        }

        String header = request.getHeaderString("Authorization");
        if (header == null || !header.startsWith("Bearer ")) {
            throw new ApiException(401, "Token manquant");
        }

        String token = header.substring("Bearer ".length());
        long userId = jwtService.verifyAndGetUserId(token);
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ApiException(401, "Utilisateur introuvable"));

        request.setProperty("user", user);
    }

    private boolean isPublic(String path) {
        return PUBLIC_PATHS.stream().anyMatch(path::equals);
    }
}
