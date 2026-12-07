# TP Keycloak : OAuth2 / OpenID Connect et sécurisation d'une architecture micro-services Spring + Angular

- **Partie 1** : prise en main de Keycloak 19 (realm, client, utilisateurs, rôles, tests des jetons avec Postman).
- **Partie 2** : sécuriser une architecture micro-services Spring Boot + Angular avec Keycloak.

| Composant | Technologie | Port |
|---|---|---|
| Keycloak | 19.0.3 (Quarkus), mode dev, JDK 17 | **8180** (le 8080 est déjà pris sur la machine) |
| inventory-service | Spring Boot 3.5.6, OAuth2 Resource Server, JPA/H2 | 8091 |
| order-service | Spring Boot 3.5.6, OAuth2 Resource Server, OpenFeign, JPA/H2 | 8092 |
| ecom-web-app | Angular 20 + keycloak-angular 20 + keycloak-js 26 + Bootstrap 5 | 4200 |

```
TP-Keycloak/
├── start-keycloak.bat            # démarre Keycloak 19 (JDK 17 portable, admin/admin)
├── partie1/
│   ├── setup-realm.sh            # étapes 4 à 8 via l'API d'administration
│   ├── TP-Keycloak.postman_collection.json   # étape 9 : collection Postman (12 requêtes + tests)
│   ├── test-tokens.sh            # mêmes tests en curl
│   └── resultats-tests.txt       # sortie réelle de test-tokens.sh
├── partie2/
│   ├── inventory-service/  order-service/  ecom-web-app/
│   ├── test-api.sh / resultats-test-api.txt
└── captures/partie1  captures/partie2
```

---

## Partie 1 : Keycloak 19

### 1. Télécharger Keycloak 19
`keycloak-19.0.3.zip` téléchargé depuis les releases GitHub de Keycloak puis décompressé dans `keycloak-dist/`.

> Keycloak 19 ne fonctionne qu'avec Java 11 ou 17. Avec Java 21, le démarrage échoue
> (`Java 21 (65) is not supported by the current version of Byte Buddy`). Un JDK 17 portable
> (Temurin) est donc placé dans `jdk17/` et utilisé uniquement pour Keycloak.

### 2. Démarrer Keycloak
```bat
start-keycloak.bat
:: équivaut à : bin\kc.bat start-dev --http-port=8180
```
`start-dev` = mode développement (HTTP, base H2 intégrée, pas de cache des thèmes).

![accueil](captures/partie1/01-demarrage-keycloak-accueil.png)

### 3. Créer un compte Admin
Au premier démarrage, les variables `KEYCLOAK_ADMIN=admin` / `KEYCLOAK_ADMIN_PASSWORD=admin` créent l'administrateur du realm `master`
(sans elles, il faut le créer depuis http://localhost:8180 en local).

![login admin](captures/partie1/02-login-console-admin.png)

### 4 à 8. Realm, client, utilisateurs, rôles, affectation
Tout est fait par `partie1/setup-realm.sh`, qui appelle l'API d'administration (`/admin/realms/...`) comme le fait la console.

| Élément | Valeur |
|---|---|
| Realm | `ecom-realm` |
| Client à sécuriser | `ecom-client` : confidentiel (*Client authentication = On*), secret `ecom-client-secret-2026`, *Standard flow*, *Direct access grants* (mot de passe), *Service accounts* (client credentials) |
| Client du front (partie 2) | `ecom-app` : public, Authorization Code + PKCE S256, redirect `http://localhost:4200/*` |
| Rôles du realm | `USER`, `ADMIN` |
| Utilisateurs (mot de passe `1234`) | `user1` → USER, `user2` → USER, `admin1` → USER + ADMIN |

| | |
|---|---|
| ![realm](captures/partie1/03-realm-ecom-realm.png) | ![clients](captures/partie1/04-liste-clients.png) |
| ![client](captures/partie1/06-client-ecom-client-capabilities.png) | ![secret](captures/partie1/07-client-ecom-client-credentials.png) |
| ![users](captures/partie1/08-liste-utilisateurs.png) | ![roles](captures/partie1/10-roles-du-realm.png) |
| ![user1](captures/partie1/11-roles-affectes-user1.png) | ![admin1](captures/partie1/12-roles-affectes-admin1.png) |

### 9. Tests avec Postman
Importer `partie1/TP-Keycloak.postman_collection.json` dans Postman (*Import*), puis lancer les requêtes dans l'ordre
(ou *Run collection*). Chaque requête a des tests (onglet *Test Results*) et affiche les JWT décodés dans la *Console* Postman.
Endpoint des jetons : `POST http://localhost:8180/realms/ecom-realm/protocol/openid-connect/token` (body `x-www-form-urlencoded`).

| Test | Paramètres | Résultat obtenu |
|---|---|---|
| Authentification par mot de passe | `grant_type=password`, `client_id`, `client_secret`, `username=user1`, `password=1234` | 200 : `access_token`, `refresh_token`, `id_token`, `expires_in=300`, `refresh_expires_in=1800` |
| Mauvais mot de passe | `password=mauvais` | 401 `invalid_grant` |
| Authentification avec le Refresh Token | `grant_type=refresh_token`, `refresh_token=...` | 200 : nouveau couple de jetons, **même session** (`sid`), sans redonner le mot de passe |
| Authentification avec Client ID / Client Secret | `grant_type=client_credentials` | 200 : access token du compte `service-account-ecom-client`, **pas de refresh token** |
| Mauvais secret | `client_secret=faux` | 401 `unauthorized_client` |
| Changer les paramètres des tokens | `PUT /admin/realms/ecom-realm` (jeton admin) | 204, voir plus bas |

Sortie complète : [`partie1/resultats-tests.txt`](partie1/resultats-tests.txt).

#### Analyse des deux JWT (Access Token et Refresh Token)
Un JWT = `header.payload.signature`, chaque partie encodée en Base64URL.

**Access Token** (extrait réel)
```json
header : {"alg":"RS256","typ":"JWT","kid":"VsSefOwYfJeQ7qeIrdCabWsIbz5_XhtH51DveHNuwmc"}
{
  "exp": 1796602412, "iat": 1796602112,                 // valable 300 s
  "iss": "http://localhost:8180/realms/ecom-realm",       // émetteur = le realm
  "aud": "account",
  "sub": "046da59d-a53e-4416-a1d2-886cb3c02de6",          // id de l'utilisateur
  "typ": "Bearer",
  "azp": "ecom-client",                                    // client qui a demandé le jeton
  "sid": "8c974774-...",                                   // session Keycloak
  "realm_access": { "roles": ["default-roles-ecom-realm","offline_access","uma_authorization","USER"] },
  "resource_access": { "account": { "roles": ["manage-account","manage-account-links","view-profile"] } },
  "scope": "openid email profile",
  "preferred_username": "user1", "name": "Lina User1", "email": "user1@ecom.local", "email_verified": true
}
```
- Signé en **RS256** (clé privée du realm) : n'importe quel micro-service peut le vérifier avec la **clé publique**
  publiée sur `/realms/ecom-realm/protocol/openid-connect/certs` (le `kid` indique laquelle), sans appeler Keycloak à chaque requête.
- Contient l'**identité** et les **rôles** (`realm_access.roles`) : c'est ce que lisent les micro-services pour autoriser.
- Durée de vie **courte** (5 min par défaut) : il n'est pas révocable, on limite donc le risque en cas de vol.

**Refresh Token** (extrait réel)
```json
header : {"alg":"HS256","typ":"JWT","kid":"0869aaac-..."}
{
  "exp": 1796603912, "iat": 1796602112,                  // valable 1800 s
  "iss": "http://localhost:8180/realms/ecom-realm",
  "aud": "http://localhost:8180/realms/ecom-realm",        // destiné à Keycloak lui-même
  "sub": "046da59d-...", "typ": "Refresh", "azp": "ecom-client",
  "sid": "8c974774-...", "scope": "openid email profile"
}
```
- Signé en **HS256** (clé secrète symétrique connue de Keycloak seul) : seul Keycloak peut le vérifier,
  son audience est le realm lui-même. Il n'est **jamais** envoyé aux micro-services.
- **Pas de rôles ni de profil** : il sert uniquement à obtenir un nouvel access token.
- Durée plus longue (30 min = *SSO Session Idle*), liée à la session (`sid`) : si la session est fermée (logout), il devient invalide.

#### Changer les paramètres des tokens
Console : *Realm settings → Tokens* et *Realm settings → Sessions* (ou requête 09 de la collection).

| Paramètre | Défaut | Nouvelle valeur | Effet vérifié |
|---|---|---|---|
| Access Token Lifespan | 5 min | **2 min** | `expires_in=120`, `exp - iat = 120` |
| SSO Session Idle (durée du refresh token) | 30 min | **10 min** | `refresh_expires_in=600` |
| SSO Session Max | 10 h | 10 h | |
| Revoke Refresh Token / Max Reuse | Off | **On / 0** | un refresh token ne sert qu'une fois : la 2e utilisation donne `400 invalid_grant` (« Maximum allowed refresh token reuse exceeded ») |

| | |
|---|---|
| ![tokens](captures/partie1/13-parametres-tokens.png) | ![sessions](captures/partie1/14-parametres-sessions.png) |

---

## Lancer la partie 1
1. `start-keycloak.bat` (attendre « Listening on: http://0.0.0.0:8180 »). Console : http://localhost:8180/admin (admin / admin).
2. La 1re fois : `bash partie1/setup-realm.sh`.
3. Importer `partie1/TP-Keycloak.postman_collection.json` dans Postman, ou lancer `bash partie1/test-tokens.sh`.
