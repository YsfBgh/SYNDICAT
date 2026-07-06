package com.syndicpro.exception;

import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.ext.ExceptionMapper;
import jakarta.ws.rs.ext.Provider;

import java.util.Map;

@Provider
public class ApiExceptionMapper implements ExceptionMapper<Throwable> {
    @Override
    public Response toResponse(Throwable error) {
        if (error instanceof ApiException apiError) {
            return Response
                .status(apiError.getStatus())
                .type(MediaType.APPLICATION_JSON)
                .entity(Map.of("error", apiError.getMessage()))
                .build();
        }

        error.printStackTrace();
        return Response
            .serverError()
            .type(MediaType.APPLICATION_JSON)
            .entity(Map.of("error", "Erreur serveur"))
            .build();
    }
}
