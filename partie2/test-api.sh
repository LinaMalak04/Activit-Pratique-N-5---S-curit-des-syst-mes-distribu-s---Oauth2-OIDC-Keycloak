#!/usr/bin/env bash
# Verifie la securite des micro-services avec de vrais jetons Keycloak.
TOK=http://localhost:8180/realms/ecom-realm/protocol/openid-connect/token
token() { curl -s -X POST $TOK -d grant_type=password -d client_id=ecom-app -d username=$1 -d password=1234 |
  node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).access_token))'; }
call() { # call LIBELLE METHODE URL [TOKEN] [BODY]
  local auth=(); [ -n "${4:-}" ] && auth=(-H "Authorization: Bearer $4")
  local out code
  out=$(curl -s -w "\n%{http_code}" -X "$2" "${auth[@]}" -H "Content-Type: application/json" ${5:+-d "$5"} "$3")
  code=${out##*$'\n'}; out=${out%$'\n'*}
  printf "%-55s -> HTTP %s  %s\n" "$1" "$code" "$(echo "$out" | cut -c1-110)"
}
U1=$(token user1); A1=$(token admin1)
echo "--- inventory-service (8091) ---"
call "GET /api/products sans jeton" GET http://localhost:8091/api/products
call "GET /api/products avec jeton invalide" GET http://localhost:8091/api/products "abc.def.ghi"
call "GET /api/products (user1, USER)" GET http://localhost:8091/api/products "$U1"
call "POST /api/products (user1, USER) refuse" POST http://localhost:8091/api/products "$U1" '{"name":"Souris","price":150,"quantity":40}'
call "POST /api/products (admin1, ADMIN)" POST http://localhost:8091/api/products "$A1" '{"id":"P05","name":"Souris","price":150,"quantity":40}'
call "DELETE /api/products/P05 (user1) refuse" DELETE http://localhost:8091/api/products/P05 "$U1"
call "DELETE /api/products/P05 (admin1)" DELETE http://localhost:8091/api/products/P05 "$A1"
echo "--- order-service (8092) ---"
call "GET /api/me (user1)" GET http://localhost:8092/api/me "$U1"
call "GET /api/orders sans jeton" GET http://localhost:8092/api/orders
call "GET /api/orders (user1 : ses commandes)" GET http://localhost:8092/api/orders "$U1"
call "GET /api/orders (admin1 : toutes)" GET "http://localhost:8092/api/orders" "$A1"
call "GET /api/orders/1 (user1, via Feign + jeton)" GET http://localhost:8092/api/orders/1 "$U1"
call "GET /api/orders/3 (user1, commande de user2)" GET http://localhost:8092/api/orders/3 "$U1"
call "POST /api/orders (user1)" POST http://localhost:8092/api/orders "$U1" '[{"productId":"P04","quantity":1}]'
echo "--- nombre de commandes ---"
for u in U1 A1; do printf "%s voit %s commande(s)\n" "$u" "$(curl -s -H "Authorization: Bearer ${!u}" http://localhost:8092/api/orders | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).length))')"; done
