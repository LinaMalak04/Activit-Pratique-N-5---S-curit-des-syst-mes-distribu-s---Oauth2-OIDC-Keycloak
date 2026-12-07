import { Component, inject, OnInit, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { EcomService, Product } from '../../services/ecom.service';
import { SecurityService } from '../../services/security.service';

@Component({
  selector: 'app-products',
  imports: [CurrencyPipe, RouterLink],
  template: `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h3 class="mb-0">Produits <small class="text-muted fs-6">(inventory-service)</small></h3>
      @if (security.hasRole('ADMIN')) {
        <a class="btn btn-primary btn-sm" routerLink="/new-product"><i class="bi bi-plus-lg"></i> Nouveau produit</a>
      }
    </div>
    @if (message()) { <div class="alert" [class]="messageClass()">{{ message() }}</div> }
    <table class="table table-striped align-middle">
      <thead><tr><th>ID</th><th>Nom</th><th class="text-end">Prix</th><th class="text-end">Stock</th><th></th></tr></thead>
      <tbody>
        @for (p of products(); track p.id) {
          <tr>
            <td>{{ p.id }}</td><td>{{ p.name }}</td>
            <td class="text-end">{{ p.price | currency: 'MAD' }}</td>
            <td class="text-end">{{ p.quantity }}</td>
            <td class="text-end">
              <button class="btn btn-outline-success btn-sm me-1" (click)="order(p)" title="Commander">
                <i class="bi bi-cart-plus"></i> Commander
              </button>
              <!-- Le bouton est visible pour tous afin de montrer le refus (403) cote serveur -->
              <button class="btn btn-outline-danger btn-sm" (click)="remove(p)" title="Supprimer (ADMIN)">
                <i class="bi bi-trash"></i>
              </button>
            </td>
          </tr>
        }
      </tbody>
    </table>
  `
})
export class Products implements OnInit {
  private readonly ecom = inject(EcomService);
  protected readonly security = inject(SecurityService);
  protected readonly products = signal<Product[]>([]);
  protected readonly message = signal('');
  protected readonly messageClass = signal('alert-info');

  ngOnInit(): void {
    this.load();
  }

  private load(): void {
    this.ecom.products().subscribe({
      next: data => this.products.set(data),
      error: err => this.show(err)
    });
  }

  order(p: Product): void {
    this.ecom.createOrder([{ productId: p.id, quantity: 1 }]).subscribe({
      next: o => this.info(`Commande n°${o.id} créée pour « ${p.name} ».`, 'alert-success'),
      error: err => this.show(err)
    });
  }

  remove(p: Product): void {
    if (!confirm(`Supprimer « ${p.name} » ?`)) return;
    this.ecom.deleteProduct(p.id).subscribe({
      next: () => { this.info(`Produit ${p.id} supprimé.`, 'alert-success'); this.load(); },
      error: err => this.show(err)
    });
  }

  private info(text: string, cls: string): void {
    this.message.set(text);
    this.messageClass.set(cls);
  }

  private show(err: HttpErrorResponse): void {
    const text = err.status === 403
      ? 'Accès refusé (HTTP 403) : cette action est réservée au rôle ADMIN.'
      : `Erreur HTTP ${err.status} : ${err.message}`;
    this.info(text, 'alert-danger');
  }
}
