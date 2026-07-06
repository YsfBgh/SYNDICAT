package com.syndicpro.security;

import com.auth0.jwt.JWT;
import com.auth0.jwt.algorithms.Algorithm;
import com.auth0.jwt.interfaces.DecodedJWT;
import com.syndicpro.config.Env;
import com.syndicpro.model.User;

import java.time.Instant;
import java.util.Date;

public class JwtService {
    private final Algorithm algorithm;

    public JwtService() {
        String secret = Env.get("JWT_SECRET");
        if (secret == null || secret.length() < 32) {
            throw new IllegalStateException("JWT_SECRET must be configured with at least 32 characters");
        }
        this.algorithm = Algorithm.HMAC256(secret);
    }

    public String createToken(User user) {
        Instant now = Instant.now();
        return JWT.create()
            .withSubject(String.valueOf(user.id))
            .withClaim("email", user.email)
            .withClaim("role", user.role)
            .withIssuedAt(Date.from(now))
            .withExpiresAt(Date.from(now.plusSeconds(24 * 60 * 60)))
            .sign(algorithm);
    }

    public long verifyAndGetUserId(String token) {
        DecodedJWT jwt = JWT.require(algorithm).build().verify(token);
        return Long.parseLong(jwt.getSubject());
    }
}
