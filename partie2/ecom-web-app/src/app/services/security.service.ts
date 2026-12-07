import { effect, inject, Injectable, signal } from '@angular/core';
import Keycloak from 'keycloak-js';
import { KEYCLOAK_EVENT_SIGNAL, KeycloakEventType } from 'keycloak-angular';

export interface UserInfo {
  username: string;
  fullName: string;
  email: string;
  roles: string[];
}

/** Petite facade autour de keycloak-js pour les composants. */
@Injectable({ providedIn: 'root' })
export class SecurityService {
  private readonly keycloak = inject(Keycloak);
  private readonly events = inject(KEYCLOAK_EVENT_SIGNAL);

  readonly authenticated = signal(false);
  readonly user = signal<UserInfo | null>(null);
  /** Date d'expiration de l'access token courant (mise a jour a chaque refresh). */
  readonly tokenExpiry = signal<Date | null>(null);

  constructor() {
    this.sync();
    effect(() => {
      const event = this.events();
      if ([KeycloakEventType.Ready, KeycloakEventType.AuthSuccess, KeycloakEventType.AuthRefreshSuccess,
           KeycloakEventType.AuthLogout, KeycloakEventType.TokenExpired].includes(event.type)) {
        this.sync();
      }
    });
  }

  private sync(): void {
    const kc = this.keycloak;
    this.authenticated.set(!!kc.authenticated);
    if (kc.authenticated && kc.tokenParsed) {
      const t = kc.tokenParsed as Record<string, any>;
      const ignored = ['offline_access', 'uma_authorization', 'default-roles-ecom-realm'];
      this.user.set({
        username: t['preferred_username'],
        fullName: t['name'] ?? t['preferred_username'],
        email: t['email'] ?? '',
        roles: (t['realm_access']?.roles ?? []).filter((r: string) => !ignored.includes(r))
      });
      this.tokenExpiry.set(t['exp'] ? new Date(t['exp'] * 1000) : null);
    } else {
      this.user.set(null);
      this.tokenExpiry.set(null);
    }
  }

  hasRole(role: string): boolean {
    return this.user()?.roles.includes(role) ?? false;
  }

  login(): void {
    this.keycloak.login({ redirectUri: window.location.href });
  }

  logout(): void {
    this.keycloak.logout({ redirectUri: window.location.origin });
  }

  accountManagement(): void {
    this.keycloak.accountManagement();
  }

  /** Contenu decode de l'access token, affiche sur la page d'accueil. */
  tokenClaims(): Record<string, unknown> | undefined {
    return this.keycloak.tokenParsed as Record<string, unknown> | undefined;
  }
}
