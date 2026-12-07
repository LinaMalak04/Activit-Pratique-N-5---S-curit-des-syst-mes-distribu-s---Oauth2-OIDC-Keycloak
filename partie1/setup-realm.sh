#!/usr/bin/env bash
# Partie 1 - etapes 4 a 8 : realm, clients, roles, utilisateurs, affectation des roles.
# Ce script fait via l'API d'administration de Keycloak exactement ce qu'on fait a la
# main dans la console (http://localhost:8180/admin). Il peut etre relance sans risque.
set -u
KC=${KC:-http://localhost:8180}
REALM=ecom-realm

# Jeton de l'administrateur (compte "admin" du realm master, cree a l'etape 3)
TOKEN=$(curl -s -X POST "$KC/realms/master/protocol/openid-connect/token" \
  -d grant_type=password -d client_id=admin-cli -d username=admin -d password=admin |
  sed -E 's/.*"access_token":"([^"]+)".*/\1/')
H=(-H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json")
api() { # api METHODE CHEMIN [JSON]
  local code
  code=$(curl -s -o /tmp/kc_out -w "%{http_code}" -X "$1" "${H[@]}" "$KC/admin/realms$2" ${3:+-d "$3"})
  echo "$1 $2 -> $code"
}

echo "== 4. Realm =="
api POST "" "{\"realm\":\"$REALM\",\"enabled\":true,\"displayName\":\"E-Commerce Realm\"}"

echo "== 5. Clients =="
# Client confidentiel utilise avec Postman (mot de passe, refresh token, client credentials)
api POST "/$REALM/clients" '{
  "clientId":"ecom-client","name":"Client a securiser (Postman)","enabled":true,
  "publicClient":false,"secret":"ecom-client-secret-2026",
  "standardFlowEnabled":true,"directAccessGrantsEnabled":true,"serviceAccountsEnabled":true,
  "redirectUris":["*"]}'
# Client public pour l'application Angular de la partie 2 (Authorization Code + PKCE)
api POST "/$REALM/clients" '{
  "clientId":"ecom-app","name":"Frontend Angular","enabled":true,"publicClient":true,
  "standardFlowEnabled":true,"directAccessGrantsEnabled":true,
  "redirectUris":["http://localhost:4200/*"],"webOrigins":["http://localhost:4200"],
  "attributes":{"pkce.code.challenge.method":"S256","post.logout.redirect.uris":"http://localhost:4200/*"}}'

echo "== 7. Roles (realm) =="
api POST "/$REALM/roles" '{"name":"USER","description":"Utilisateur standard"}'
api POST "/$REALM/roles" '{"name":"ADMIN","description":"Administrateur"}'

echo "== 6. Utilisateurs =="
for u in user1:Lina:User1 user2:Malak:User2 admin1:Admin:Ecom; do
  IFS=: read -r login first last <<<"$u"
  api POST "/$REALM/users" "{\"username\":\"$login\",\"enabled\":true,\"emailVerified\":true,
    \"firstName\":\"$first\",\"lastName\":\"$last\",\"email\":\"$login@ecom.local\",
    \"credentials\":[{\"type\":\"password\",\"value\":\"1234\",\"temporary\":false}]}"
done

echo "== 8. Affectation des roles =="
role_json() { curl -s "${H[@]}" "$KC/admin/realms/$REALM/roles/$1"; }
user_id() { curl -s "${H[@]}" "$KC/admin/realms/$REALM/users?username=$1&exact=true" |
  sed -E 's/^\[\{"id":"([^"]+)".*/\1/'; }
USER_R=$(role_json USER); ADMIN_R=$(role_json ADMIN)
api POST "/$REALM/users/$(user_id user1)/role-mappings/realm" "[$USER_R]"
api POST "/$REALM/users/$(user_id user2)/role-mappings/realm" "[$USER_R]"
api POST "/$REALM/users/$(user_id admin1)/role-mappings/realm" "[$USER_R,$ADMIN_R]"
# Le compte de service du client (client credentials) recoit aussi le role USER
SA=$(curl -s "${H[@]}" "$KC/admin/realms/$REALM/clients?clientId=ecom-client" | sed -E 's/^\[\{"id":"([^"]+)".*/\1/')
SA_USER=$(curl -s "${H[@]}" "$KC/admin/realms/$REALM/clients/$SA/service-account-user" | sed -E 's/^\{"id":"([^"]+)".*/\1/')
api POST "/$REALM/users/$SA_USER/role-mappings/realm" "[$USER_R]"
echo "Termine."
