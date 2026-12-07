#!/usr/bin/env bash
# Partie 1 - etape 9 : memes requetes que la collection Postman, en curl.
# Les JWT sont decodes avec node (header + payload, sans verifier la signature).
KC=http://localhost:8180; R=ecom-realm; TOK=$KC/realms/$R/protocol/openid-connect/token
CID=ecom-client; CS=ecom-client-secret-2026
jwt() { node -e 'const [h,p]=process.argv[1].split(".");const d=s=>JSON.parse(Buffer.from(s,"base64url"));console.log("header :",JSON.stringify(d(h)));console.log("payload:",JSON.stringify(d(p),null,2))' "$1"; }
field() { node -e 'const o=JSON.parse(process.argv[1]);console.log(o[process.argv[2]]??"")' "$1" "$2"; }
title() { echo; echo "=================== $* ==================="; }

title "1. Authentification par mot de passe (user1)"
R1=$(curl -s -X POST $TOK -d grant_type=password -d client_id=$CID -d client_secret=$CS -d username=user1 -d password=1234 -d scope=openid)
echo "token_type=$(field "$R1" token_type) expires_in=$(field "$R1" expires_in) refresh_expires_in=$(field "$R1" refresh_expires_in) scope=$(field "$R1" scope)"
AT=$(field "$R1" access_token); RT=$(field "$R1" refresh_token)
title "2a. Contenu de l'ACCESS TOKEN"; jwt "$AT"
title "2b. Contenu du REFRESH TOKEN"; jwt "$RT"

title "1bis. Mauvais mot de passe"
curl -s -w "  -> HTTP %{http_code}\n" -X POST $TOK -d grant_type=password -d client_id=$CID -d client_secret=$CS -d username=user1 -d password=mauvais

title "3. Authentification avec le Refresh Token"
R2=$(curl -s -X POST $TOK -d grant_type=refresh_token -d client_id=$CID -d client_secret=$CS -d refresh_token=$RT)
AT2=$(field "$R2" access_token)
echo "Nouvel access token obtenu sans mot de passe : expires_in=$(field "$R2" expires_in)"
jwt "$AT2" | grep -E '"(preferred_username|iat|exp|sid|session_state)"'

title "4. Authentification avec Client ID et Client Secret (client_credentials)"
R3=$(curl -s -X POST $TOK -d grant_type=client_credentials -d client_id=$CID -d client_secret=$CS)
echo "champs de la reponse : $(node -e 'console.log(Object.keys(JSON.parse(process.argv[1])).join(", "))' "$R3")"
jwt "$(field "$R3" access_token)" | grep -E '"(preferred_username|azp|clientId|typ)"|"USER"'
echo "Avec un mauvais secret :"
curl -s -w "  -> HTTP %{http_code}\n" -X POST $TOK -d grant_type=client_credentials -d client_id=$CID -d client_secret=faux

title "5. Changer les parametres des tokens"
ADM=$(field "$(curl -s -X POST $KC/realms/master/protocol/openid-connect/token -d grant_type=password -d client_id=admin-cli -d username=admin -d password=admin)" access_token)
curl -s -o /dev/null -w "PUT realm -> HTTP %{http_code}\n" -X PUT "$KC/admin/realms/$R" \
  -H "Authorization: Bearer $ADM" -H "Content-Type: application/json" \
  -d '{"accessTokenLifespan":120,"ssoSessionIdleTimeout":600,"ssoSessionMaxLifespan":36000,"revokeRefreshToken":true,"refreshTokenMaxReuse":0}'
R4=$(curl -s -X POST $TOK -d grant_type=password -d client_id=$CID -d client_secret=$CS -d username=user1 -d password=1234)
echo "Apres changement : expires_in=$(field "$R4" expires_in) refresh_expires_in=$(field "$R4" refresh_expires_in)"
RT4=$(field "$R4" refresh_token)
R5=$(curl -s -X POST $TOK -d grant_type=refresh_token -d client_id=$CID -d client_secret=$CS -d refresh_token=$RT4)
echo "1re utilisation du refresh token -> $( [ -n "$(field "$R5" access_token)" ] && echo OK)"
echo -n "2e utilisation du MEME refresh token (Revoke Refresh Token actif) -> "
curl -s -w "  HTTP %{http_code}\n" -X POST $TOK -d grant_type=refresh_token -d client_id=$CID -d client_secret=$CS -d refresh_token=$RT4
