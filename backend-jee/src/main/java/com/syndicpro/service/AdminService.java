package com.syndicpro.service;

import com.syndicpro.dto.CreateSyndicRequest;
import com.syndicpro.exception.ApiException;
import com.syndicpro.model.User;
import com.syndicpro.repository.AdminRepository;

public class AdminService {
    private final AdminRepository adminRepository = new AdminRepository();

    public Object syndics(User actor) {
        requireSuperAdmin(actor);
        return adminRepository.syndics();
    }

    public Object coproprietaires(User actor) {
        requireSuperAdmin(actor);
        return adminRepository.coproprietaires();
    }

    public Object createSyndic(CreateSyndicRequest request, User actor) {
        requireSuperAdmin(actor);
        if (request.fullName == null || request.fullName.isBlank()) throw new ApiException(400, "Nom requis");
        if (request.email == null || request.email.isBlank()) throw new ApiException(400, "Email requis");
        if (request.password == null || request.password.length() < 8) {
            throw new ApiException(400, "Mot de passe minimum 8 caracteres");
        }
        return adminRepository.createSyndic(request);
    }

    public Object updateSyndicStatus(long userId, String status, User actor) {
        requireSuperAdmin(actor);
        return adminRepository.updateSyndicStatus(userId, status);
    }

    public Object deleteSyndic(long userId, User actor) {
        requireSuperAdmin(actor);
        return adminRepository.deleteSyndic(userId);
    }

    private void requireSuperAdmin(User actor) {
        if (actor == null || !"SUPER_ADMIN".equals(actor.role)) {
            throw new ApiException(403, "Acces reserve au super admin");
        }
    }
}
