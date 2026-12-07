import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-forbidden',
  imports: [RouterLink],
  template: `
    <div class="alert alert-danger">
      <h4><i class="bi bi-slash-circle"></i> Accès refusé</h4>
      Vous êtes connecté, mais votre compte n'a pas le rôle nécessaire pour cette page.
    </div>
    <a routerLink="/" class="btn btn-secondary">Retour à l'accueil</a>
  `
})
export class Forbidden {}
