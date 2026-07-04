package com.syndicpro.service;

import com.syndicpro.dto.InvitationActivationRequest;
import com.syndicpro.dto.LoginRequest;
import com.syndicpro.dto.OtpRequest;
import com.syndicpro.dto.RegisterRequest;
import com.syndicpro.dto.ResetPasswordRequest;
import com.syndicpro.config.Database;
import com.syndicpro.exception.ApiException;
import com.syndicpro.model.User;
import com.syndicpro.repository.UserRepository;
import com.syndicpro.security.JwtService;
import org.mindrot.jbcrypt.BCrypt;

import java.sql.Connection;
import java.security.SecureRandom;
import java.util.LinkedHashMap;
import java.util.Map;

public class AuthService {
    private static final SecureRandom OTP_RANDOM = new SecureRandom();

    private final UserRepository userRepository = new UserRepository();
    private final JwtService jwtService = new JwtService();
    private final MailService mailService = new MailService();

    public Map<String, Object> login(LoginRequest request) {
        if (isBlank(request.email) || isBlank(request.password)) {
            throw new ApiException(400, "Email et mot de passe requis");
        }

        User user = userRepository.findByEmail(request.email)
            .orElseThrow(() -> new ApiException(401, "Email ou mot de passe incorrect"));

        if (!"ACTIF".equals(user.status)) {
            throw new ApiException(403, "Compte inactif ou suspendu");
        }
        if (!BCrypt.checkpw(request.password, user.passwordHash)) {
            throw new ApiException(401, "Email ou mot de passe incorrect");
        }
        if (!user.verified) {
            createOtp(user.email, "LOGIN");
            return Map.of("requiresVerification", true, "email", user.email);
        }

        return session(user);
    }

    public Map<String, Object> register(RegisterRequest request) {
        if (isBlank(request.fullName) || isBlank(request.email) || isBlank(request.password)) {
            throw new ApiException(400, "Nom, email et mot de passe sont requis");
        }
        if (request.password.length() < 8) {
            throw new ApiException(400, "Le mot de passe doit contenir au moins 8 caracteres");
        }
        if ("COPROPRIETAIRE".equalsIgnoreCase(request.role)) {
            throw new ApiException(403, "Le coproprietaire est cree par invitation du syndic");
        }
        if (userRepository.findByEmail(request.email).isPresent()) {
            throw new ApiException(409, "Un compte existe deja avec cet email");
        }
        mailService.ensureConfigured();

        String[] names = request.fullName.trim().split("\\s+", 2);
        String prenom = names[0];
        String nom = names.length > 1 ? names[1] : "Utilisateur";
        String hash = BCrypt.hashpw(request.password, BCrypt.gensalt(10));
        String organizationName = emptyToDefault(request.organisation, request.fullName.trim());
        String city = emptyToDefault(request.city, "Tanger");
        long organizationId;
        try (Connection connection = Database.getConnection()) {
            organizationId = Database.findOrCreateOrganization(connection, organizationName, city, request.plan);
        } catch (Exception error) {
            throw new IllegalStateException("Cannot create organization", error);
        }

        User user = userRepository.create(
            organizationId,
            prenom,
            nom,
            request.email,
            request.phone,
            "SYNDIC",
            organizationName,
            city,
            hash,
            false
        );
        createOtp(user.email, "REGISTER");
        return Map.of("email", user.email);
    }

    public Map<String, Object> verifyOtp(OtpRequest request) {
        boolean consumed = userRepository.consumeOtp(request.email, request.code, "REGISTER")
            || userRepository.consumeOtp(request.email, request.code, "LOGIN");
        if (!consumed) {
            throw new ApiException(400, "Code de verification incorrect ou expire");
        }
        User user = userRepository.markVerified(request.email);
        return session(user);
    }

    public Map<String, Object> resendOtp(OtpRequest request) {
        if (isBlank(request.email)) throw new ApiException(400, "Email requis");
        createOtp(request.email, "REGISTER");
        return Map.of("email", request.email);
    }

    public Map<String, Object> requestPasswordReset(Map<String, String> body) {
        String email = body.get("email");
        userRepository.findByEmail(email).orElseThrow(() -> new ApiException(404, "Utilisateur introuvable"));
        createOtp(email, "RESET_PASSWORD");
        return Map.of("email", email);
    }

    public Map<String, Object> resetPassword(ResetPasswordRequest request) {
        if (!userRepository.consumeOtp(request.email, request.code, "RESET_PASSWORD")) {
            throw new ApiException(400, "Code de verification incorrect ou expire");
        }
        if (isBlank(request.password) || request.password.length() < 8) {
            throw new ApiException(400, "Le nouveau mot de passe doit contenir au moins 8 caracteres");
        }

        String hash = BCrypt.hashpw(request.password, BCrypt.gensalt(10));
        User user = userRepository.updatePassword(request.email, hash);
        return session(user);
    }

    public Map<String, Object> activateInvitation(InvitationActivationRequest request) {
        if (isBlank(request.token) || isBlank(request.fullName) || isBlank(request.password)) {
            throw new ApiException(400, "Lien, nom et mot de passe sont requis");
        }
        if (request.password.length() < 8) {
            throw new ApiException(400, "Le mot de passe doit contenir au moins 8 caracteres");
        }

        UserRepository.Invitation invitation = userRepository.findUsableInvitation(request.token)
            .orElseThrow(() -> new ApiException(400, "Invitation introuvable, expiree ou deja utilisee"));
        if (userRepository.findByEmail(invitation.email()).isPresent()) {
            throw new ApiException(409, "Un compte existe deja avec cet email");
        }
        String residence = userRepository.findResidenceForLot(invitation.lot())
            .orElseThrow(() -> new ApiException(400, "Lot associe a l'invitation introuvable"));

        String[] names = request.fullName.trim().split("\\s+", 2);
        String hash = BCrypt.hashpw(request.password, BCrypt.gensalt(10));
        User user = userRepository.create(
            invitation.organizationId(),
            names[0],
            names.length > 1 ? names[1] : "Coproprietaire",
            invitation.email(),
            null,
            "COPROPRIETAIRE",
            residence,
            null,
            hash,
            true
        );
        userRepository.markInvitationAccepted(request.token);
        return session(user);
    }

    public Map<String, Object> me(User user) {
        return Map.of("user", safeUser(user));
    }

    private void createOtp(String email, String purpose) {
        mailService.ensureConfigured();
        String code = String.valueOf(OTP_RANDOM.nextInt(900000) + 100000);
        userRepository.createOtp(email, code, purpose);
        mailService.sendOtp(email, code, purpose);
    }

    private Map<String, Object> session(User user) {
        return Map.of("token", jwtService.createToken(user), "user", safeUser(user));
    }

    private Map<String, Object> safeUser(User user) {
        Map<String, Object> safe = new LinkedHashMap<>();
        safe.put("id", user.id);
        safe.put("organizationId", user.organizationId);
        safe.put("prenom", user.prenom);
        safe.put("nom", user.nom);
        safe.put("email", user.email);
        safe.put("telephone", user.telephone);
        safe.put("role", user.role);
        safe.put("organisation", user.organisation);
        safe.put("ville", user.ville);
        safe.put("verified", user.verified);
        safe.put("status", user.status);
        return safe;
    }

    private boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }

    private String emptyToDefault(String value, String fallback) {
        return isBlank(value) ? fallback : value.trim();
    }
}
