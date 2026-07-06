package com.syndicpro.config;

import com.syndicpro.exception.ApiExceptionMapper;
import com.syndicpro.resource.AdminResource;
import com.syndicpro.resource.AppResource;
import com.syndicpro.resource.AuthResource;
import com.syndicpro.resource.HealthResource;
import com.syndicpro.resource.ReportResource;
import com.syndicpro.resource.StripePaymentResource;
import com.syndicpro.security.AuthFilter;
import com.syndicpro.security.CorsFilter;
import org.glassfish.jersey.jackson.JacksonFeature;
import org.glassfish.jersey.server.ResourceConfig;

public class JaxRsApplication extends ResourceConfig {
    public JaxRsApplication() {
        register(JacksonFeature.class);
        register(CorsFilter.class);
        register(AuthFilter.class);
        register(ApiExceptionMapper.class);

        register(HealthResource.class);
        register(AuthResource.class);
        register(AdminResource.class);
        register(AppResource.class);
        register(ReportResource.class);
        register(StripePaymentResource.class);
    }
}
