# SyndicPro Backend JEE

Backend Java/JEE pour SyndicPro. Il n'utilise pas Spring Boot.

Architecture respectee :

```text
React Frontend
  -> REST Controller JAX-RS
  -> Service Layer
  -> DAO / Repository JDBC
  -> PostgreSQL
```

## Stack

- Java 17+
- Jakarta REST / JAX-RS avec Jersey
- Grizzly HTTP pour lancer l'API localement
- PostgreSQL
- BCrypt pour les mots de passe
- JWT Bearer pour securiser les routes privees
- SMTP pour envoyer les OTP par email

## Configuration obligatoire

Le backend lit les variables système, `backend-jee/.env`, puis `server/.env`.

Exemple :

```env
APP_ENV=production
PORT=5000

DB_HOST=localhost
DB_PORT=5433
DB_NAME=postgres
DB_USER=postgres
DB_PASSWORD=change_me

JWT_SECRET=change_this_with_a_long_random_secret_at_least_32_chars

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@example.com
SMTP_PASSWORD=your-app-password
SMTP_FROM=your-email@example.com
SMTP_TLS=true
```

En production :

- `JWT_SECRET` doit etre long et secret.
- SMTP doit etre configure pour que l'inscription, la recuperation de mot de passe et la verification OTP fonctionnent.
- Les comptes et les donnees sont crees par l'application, sans jeu de donnees fictif.

## Commandes

Depuis la racine :

```bash
npm run setup:db
npm run dev
```

Directement :

```bash
cd backend-jee
..\.tools\apache-maven-3.9.9\bin\mvn.cmd exec:java
```

Health check :

```text
GET http://127.0.0.1:5000/api/health
```

## Endpoints principaux

Auth :

```text
POST /api/auth/login
POST /api/auth/register
POST /api/auth/verify-otp
POST /api/auth/resend-otp
POST /api/auth/request-password-reset
POST /api/auth/reset-password
POST /api/auth/activate-invitation
GET  /api/auth/me
```

Application :

```text
GET  /api/app-data
GET  /api/dashboard/portfolio
GET  /api/residences
POST /api/residences
GET  /api/lots
POST /api/lots
GET  /api/appels
POST /api/appels
GET  /api/paiements
POST /api/paiements
GET  /api/invitations
POST /api/invitations
```

## Structure

```text
src/main/java/com/syndicpro
  config/       JAX-RS + PostgreSQL + env loader
  dto/          Objets de requete HTTP
  exception/    Gestion d'erreurs API
  model/        Objets metier simples
  repository/   DAO JDBC vers PostgreSQL
  resource/     Controllers REST JAX-RS
  security/     JWT, filtre auth, CORS
  service/      Regles metier, OTP, email
```
