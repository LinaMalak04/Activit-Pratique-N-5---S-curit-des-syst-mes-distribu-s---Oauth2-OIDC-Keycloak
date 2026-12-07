import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners, provideZoneChangeDetection } from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  AutoRefreshTokenService,
  createInterceptorCondition,
  INCLUDE_BEARER_TOKEN_INTERCEPTOR_CONFIG,
  IncludeBearerTokenCondition,
  includeBearerTokenInterceptor,
  provideKeycloak,
  UserActivityService,
  withAutoRefreshToken
} from 'keycloak-angular';

import { routes } from './app.routes';

/** Le jeton n'est ajoute qu'aux appels vers nos micro-services (8091 et 8092). */
const microservicesCondition = createInterceptorCondition<IncludeBearerTokenCondition>({
  urlPattern: /^http:\/\/localhost:(8091|8092)(\/.*)?$/i
});

registerLocaleData(localeFr);

export const appConfig: ApplicationConfig = {
  providers: [
    { provide: LOCALE_ID, useValue: 'fr' },
    provideKeycloak({
      config: {
        url: 'http://localhost:8180',
        realm: 'ecom-realm',
        clientId: 'ecom-app'
      },
      initOptions: {
        onLoad: 'check-sso',                      // l'utilisateur n'est pas force a se connecter
        silentCheckSsoRedirectUri: window.location.origin + '/silent-check-sso.html',
        pkceMethod: 'S256',
        checkLoginIframe: false
      },
      // Rafraichit automatiquement l'access token (valable 120 s) avec le refresh token
      features: [withAutoRefreshToken({ onInactivityTimeout: 'logout', sessionTimeout: 600000 })],
      providers: [AutoRefreshTokenService, UserActivityService]
    }),
    { provide: INCLUDE_BEARER_TOKEN_INTERCEPTOR_CONFIG, useValue: [microservicesCondition] },
    provideHttpClient(withInterceptors([includeBearerTokenInterceptor])),
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes)
  ]
};
