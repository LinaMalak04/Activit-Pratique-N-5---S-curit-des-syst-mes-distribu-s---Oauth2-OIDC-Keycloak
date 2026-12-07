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

## Partie 2 : Architecture micro-services Spring + Angular sécurisée par Keycloak

```
            (1) login (Authorization Code + PKCE)
 Angular  ───────────────────────────────────────►  Keycloak (ecom-realm)
 :4200    ◄─────────────── access token (JWT) ────  :8180
    │                                                   ▲ clés publiques (JWKS)
    │ (2) Authorization: Bearer <JWT>                   │
    ├──────────► inventory-service :8091 ───────────────┤  vérifie signature + iss + exp
    └──────────► order-service :8092 ───────────────────┘
                     │ (3) OpenFeign + même JWT (propagation du jeton)
                     └──────► inventory-service
```

### Back-end (Spring Boot, Resource Servers)
- Dépendance `spring-boot-starter-oauth2-resource-server` ; dans `application.properties` :
  `spring.security.oauth2.resourceserver.jwt.issuer-uri=http://localhost:8180/realms/ecom-realm` (+ `jwk-set-uri`).
- `SecurityConfig` : API **stateless**, CSRF désactivé, CORS pour `http://localhost:4200`, toute requête doit être authentifiée,
  `oauth2ResourceServer(jwt)`.
- `JwtAuthConverter` : Spring ne lit par défaut que le claim `scope` ; ce convertisseur ajoute les rôles de
  `realm_access.roles` comme *authorities* (`USER`, `ADMIN`) et prend `preferred_username` comme nom.
- Règles par méthode avec `@EnableMethodSecurity` + `@PreAuthorize` :

| Service | Endpoint | Règle |
|---|---|---|
| inventory | `GET /api/products`, `GET /api/products/{id}` | USER |
| inventory | `POST /api/products`, `DELETE /api/products/{id}` | ADMIN |
| order | `GET /api/orders` | USER : ses commandes ; ADMIN : toutes |
| order | `GET /api/orders/{id}` | propriétaire ou ADMIN ; produits récupérés dans inventory via Feign |
| order | `POST /api/orders` | USER ; prix lu dans inventory via Feign |

- `FeignTokenInterceptor` (order-service) : recopie le JWT de l'utilisateur courant dans l'en-tête `Authorization`
  des appels Feign vers inventory-service, qui applique donc ses propres règles avec l'identité de l'utilisateur.

Résultats de `partie2/test-api.sh` ([sortie complète](partie2/resultats-test-api.txt)) :
```
GET /api/products sans jeton                -> HTTP 401
GET /api/products avec jeton invalide       -> HTTP 401
GET /api/products (user1, USER)             -> HTTP 200
POST /api/products (user1, USER) refusé     -> HTTP 403
POST /api/products (admin1, ADMIN)          -> HTTP 201
DELETE /api/products/P05 (user1) refusé     -> HTTP 403
GET /api/orders/1 (user1, via Feign+jeton)  -> HTTP 200
GET /api/orders/3 (user1, commande de user2)-> HTTP 403
user1 voit 3 commande(s), admin1 voit 5 commande(s)
```

### Front-end (Angular 20 + keycloak-angular)
- `app.config.ts` : `provideKeycloak({ config: {url, realm: 'ecom-realm', clientId: 'ecom-app'}, initOptions: { onLoad: 'check-sso', pkceMethod: 'S256', silentCheckSsoRedirectUri } })`.
- `includeBearerTokenInterceptor` : ajoute `Authorization: Bearer <jeton>` **uniquement** aux URL des micro-services (8091, 8092).
- `withAutoRefreshToken` : le jeton (2 min) est rafraîchi automatiquement avec le refresh token tant que l'utilisateur est actif.
- `auth.guard.ts` (`createAuthGuard`) : non connecté → page de login Keycloak ; connecté sans le rôle demandé (`data: { role: 'ADMIN' }`) → page « Accès refusé ».
- Menu adapté aux rôles (lien « Nouveau produit » seulement pour ADMIN), nom et rôles affichés, Login / Logout / Mon compte.

Tests dans le navigateur avec `user1` (USER) puis `admin1` (USER + ADMIN) :

| | |
|---|---|
| ![](captures/partie2/01-accueil-non-connecte.png) Non connecté | ![](captures/partie2/02-page-login-keycloak.png) Redirection vers Keycloak |
| ![](captures/partie2/03-accueil-user1-jeton.png) user1 connecté + JWT décodé | ![](captures/partie2/04-produits-user1.png) Produits (USER) |
| ![](captures/partie2/05-produits-user1-suppression-403.png) Suppression refusée (403) | ![](captures/partie2/07-commandes-user1.png) user1 ne voit que ses commandes |
| ![](captures/partie2/08-detail-commande-user1.png) Détail (produits via Feign) | ![](captures/partie2/09-commande-autre-client-403.png) Commande d'un autre client (403) |
| ![](captures/partie2/10-guard-new-product-user1.png) Guard : route ADMIN | ![](captures/partie2/11-admin1-formulaire-nouveau-produit.png) admin1 : nouveau produit |
| ![](captures/partie2/12-produits-admin1-apres-ajout.png) Produit ajouté | ![](captures/partie2/13-commandes-admin1.png) admin1 voit toutes les commandes |

---

## Lancer le projet
1. `start-keycloak.bat` (attendre « Listening on: http://0.0.0.0:8180 »). Console : http://localhost:8180/admin (admin / admin).
2. Seulement la 1re fois (ou si la base H2 de Keycloak a été effacée) : `bash partie1/setup-realm.sh`.
3. Micro-services (JDK 21) :
   ```
   cd partie2/inventory-service && mvn spring-boot:run
   cd partie2/order-service && mvn spring-boot:run
   ```
4. Front : `cd partie2/ecom-web-app && npm install && npx ng serve` → http://localhost:4200
   (comptes : `user1 / 1234`, `admin1 / 1234`).
