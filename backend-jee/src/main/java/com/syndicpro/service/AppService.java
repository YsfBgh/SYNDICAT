package com.syndicpro.service;

import com.syndicpro.dto.CreateAppelRequest;
import com.syndicpro.dto.CreateInvitationRequest;
import com.syndicpro.dto.CreateLotRequest;
import com.syndicpro.dto.CreatePaiementRequest;
import com.syndicpro.dto.CreateResidenceRequest;
import com.syndicpro.exception.ApiException;
import com.syndicpro.model.User;
import com.syndicpro.repository.AppRepository;

import java.util.Map;

public class AppService {
    private final AppRepository appRepository = new AppRepository();

    public Map<String, Object> appData(User actor) {
        return appRepository.getAppData(actor);
    }

    public Object residences(User actor) {
        return appRepository.residences(actor);
    }

    public Object lots(User actor) {
        return appRepository.lots(actor);
    }

    public Object createLot(CreateLotRequest request, User actor) {
        requireManager(actor);
        if (request.residence == null || request.residence.isBlank()) throw new ApiException(400, "Residence requise");
        if (request.numero == null || request.numero.isBlank()) throw new ApiException(400, "Numero lot requis");
        if (request.surface < 0) throw new ApiException(400, "Surface invalide");
        if (request.quotePart <= 0) throw new ApiException(400, "Quote-part invalide");
        return appRepository.createLot(request, actor);
    }

    public Object appels(User actor) {
        return appRepository.appels(actor);
    }

    public Object paiements(User actor) {
        return appRepository.paiements(actor);
    }

    public Object invitations(User actor) {
        return appRepository.invitations(actor);
    }

    public Object createResidence(CreateResidenceRequest request, User actor) {
        requireManager(actor);
        if (request.nom == null || request.nom.isBlank()) throw new ApiException(400, "Nom residence requis");
        return appRepository.createResidence(request, actor);
    }

    public Object createAppel(CreateAppelRequest request, User actor) {
        requireManager(actor);
        if (request.residence == null || request.residence.isBlank()) throw new ApiException(400, "Residence requise");
        if (request.cotisation == null || request.cotisation.isBlank()) throw new ApiException(400, "Cotisation requise");
        if (request.montant <= 0) throw new ApiException(400, "Montant invalide");
        return appRepository.createAppel(request, actor);
    }

    public Object recordPayment(CreatePaiementRequest request, User actor) {
        requireManager(actor);
        if (request.coproprietaire == null || request.coproprietaire.isBlank()) throw new ApiException(400, "Coproprietaire requis");
        if (request.residence == null || request.residence.isBlank()) throw new ApiException(400, "Residence requise");
        if (request.appel == null || request.appel.isBlank()) throw new ApiException(400, "Appel requis");
        if (request.montant <= 0) throw new ApiException(400, "Montant invalide");
        return appRepository.recordPayment(request, actor);
    }

    public Object createInvitation(CreateInvitationRequest request, User actor) {
        requireManager(actor);
        if (request.email == null || request.email.isBlank()) throw new ApiException(400, "Email requis");
        if (request.lot == null || request.lot.isBlank()) throw new ApiException(400, "Lot requis");
        if (!appRepository.lotExists(request.lot, actor)) throw new ApiException(400, "Lot introuvable");
        return appRepository.createInvitation(request, actor);
    }

    private void requireManager(User actor) {
        if (!("SUPER_ADMIN".equals(actor.role) || "SYNDIC".equals(actor.role))) {
            throw new ApiException(403, "Acces reserve au super admin ou au syndic");
        }
    }
}
