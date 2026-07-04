package com.syndicpro;

import com.syndicpro.config.Database;
import com.syndicpro.config.Env;
import com.syndicpro.config.JaxRsApplication;
import org.glassfish.grizzly.http.server.HttpServer;
import org.glassfish.jersey.grizzly2.httpserver.GrizzlyHttpServerFactory;

import java.net.URI;

public class Main {
    public static void main(String[] args) throws Exception {
        if (args.length > 0 && "--init-db".equals(args[0])) {
            Database.init();
            System.out.println("SyndicPro JEE database initialized.");
            return;
        }

        int port = Integer.parseInt(Env.get("PORT", "5000"));
        URI baseUri = URI.create("http://0.0.0.0:" + port + "/");

        Database.init();

        HttpServer server = GrizzlyHttpServerFactory.createHttpServer(baseUri, new JaxRsApplication());
        Runtime.getRuntime().addShutdownHook(new Thread(server::shutdownNow));

        System.out.println("SyndicPro JEE API running on http://127.0.0.1:" + port);
        Thread.currentThread().join();
    }
}
