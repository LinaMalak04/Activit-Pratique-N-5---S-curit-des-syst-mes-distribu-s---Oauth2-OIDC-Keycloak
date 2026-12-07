import { Component, computed, inject } from '@angular/core';
import { DatePipe, JsonPipe } from '@angular/common';
import { SecurityService } from '../../services/security.service';

@Component({
  selector: 'app-home',
  imports: [JsonPipe, DatePipe],
  template: `
    <h2>Architecture micro-services sécurisée par Keycloak</h2>
    <p class="text-muted">
      Angular (client public <code>ecom-app</code>, Authorization Code + PKCE) &rarr;
      inventory-service (8091) et order-service (8092), resource servers OAuth2 qui vérifient le JWT.
    </p>
    @if (security.user(); as user) {
      <div class="alert alert-success">
        Connecté en tant que <b>{{ user.username }}</b> &mdash; rôles : <b>{{ user.roles.join(', ') }}</b>.
        Access token valable jusqu'à {{ security.tokenExpiry() | date: 'HH:mm:ss' }}
        (renouvelé automatiquement avec le refresh token).
      </div>
      <div class="card">
        <div class="card-header">Contenu décodé de l'access token (JWT)</div>
        <pre class="card-body mb-0 small">{{ claims() | json }}</pre>
      </div>
    } @else {
      <div class="alert alert-secondary">
        Vous n'êtes pas connecté. Cliquez sur <b>Login</b> : vous serez redirigé vers la page de connexion Keycloak.
        <br />Comptes de test : <code>user1 / 1234</code> (USER), <code>admin1 / 1234</code> (USER + ADMIN).
      </div>
    }
  `
})
export class Home {
  protected readonly security = inject(SecurityService);
  protected readonly claims = computed(() => {
    this.security.tokenExpiry(); // se recalcule a chaque nouveau jeton
    const c = this.security.tokenClaims();
    if (!c) return {};
    const { exp, iat, iss, aud, sub, typ, azp, preferred_username, realm_access, scope } = c as any;
    return { iss, sub, typ, azp, aud, preferred_username, realm_access, scope,
             iat: new Date(iat * 1000).toLocaleTimeString(), exp: new Date(exp * 1000).toLocaleTimeString() };
  });
}
