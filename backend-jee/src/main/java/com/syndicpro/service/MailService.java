package com.syndicpro.service;

import com.syndicpro.config.Env;
import com.syndicpro.exception.ApiException;
import jakarta.mail.Message;
import jakarta.mail.PasswordAuthentication;
import jakarta.mail.Session;
import jakarta.mail.Transport;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;

import java.util.Properties;

public class MailService {
    public void ensureConfigured() {
        String host = Env.get("SMTP_HOST");
        String user = Env.get("SMTP_USER");
        String password = Env.get("SMTP_PASSWORD");
        String from = Env.get("SMTP_FROM", user);

        if (isBlank(host) || isBlank(user) || isBlank(password) || isBlank(from)) {
            throw new ApiException(500, "SMTP non configure");
        }
    }

    public void sendOtp(String to, String code, String purpose) {
        ensureConfigured();

        String host = Env.get("SMTP_HOST");
        String user = Env.get("SMTP_USER");
        String password = Env.get("SMTP_PASSWORD");
        String from = Env.get("SMTP_FROM", user);

        try {
            Properties props = new Properties();
            props.put("mail.smtp.auth", "true");
            props.put("mail.smtp.starttls.enable", Env.get("SMTP_TLS", "true"));
            props.put("mail.smtp.host", host);
            props.put("mail.smtp.port", Env.get("SMTP_PORT", "587"));

            Session session = Session.getInstance(props, new jakarta.mail.Authenticator() {
                @Override
                protected PasswordAuthentication getPasswordAuthentication() {
                    return new PasswordAuthentication(user, password);
                }
            });

            Message message = new MimeMessage(session);
            message.setFrom(new InternetAddress(from, "SyndicPro"));
            message.setRecipients(Message.RecipientType.TO, InternetAddress.parse(to));
            message.setSubject("Code de verification SyndicPro");
            message.setText("""
                Bonjour,

                Votre code de verification SyndicPro est : %s

                Ce code expire dans 10 minutes.
                Operation : %s

                Si vous n'etes pas a l'origine de cette demande, ignorez ce message.
                """.formatted(code, purpose));

            Transport.send(message);
        } catch (Exception error) {
            throw new ApiException(500, "Impossible d'envoyer l'email OTP");
        }
    }

    private boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }
}
