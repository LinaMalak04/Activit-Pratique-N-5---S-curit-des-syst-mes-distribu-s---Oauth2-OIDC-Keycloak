import { ActivatedRouteSnapshot, CanActivateFn, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { inject } from '@angular/core';
import { AuthGuardData, createAuthGuard } from 'keycloak-angular';

/**
 * Garde generique : la route doit etre ouverte a un utilisateur connecte qui possede
 * le role indique dans data.role (ex. { role: 'ADMIN' }).
 * Non connecte -> redirection vers la page de login Keycloak.
 * Connecte sans le role -> page "acces refuse".
 */
const isAccessAllowed = async (
  route: ActivatedRouteSnapshot,
  state: RouterStateSnapshot,
  authData: AuthGuardData
): Promise<boolean | UrlTree> => {
  const { authenticated, grantedRoles, keycloak } = authData;
  if (!authenticated) {
    await keycloak.login({ redirectUri: window.location.origin + state.url });
    return false;
  }
  const required = route.data['role'] as string | undefined;
  if (!required || grantedRoles.realmRoles.includes(required)) return true;
  return inject(Router).parseUrl('/forbidden');
};

export const canActivateAuthRole = createAuthGuard<CanActivateFn>(isAccessAllowed);
