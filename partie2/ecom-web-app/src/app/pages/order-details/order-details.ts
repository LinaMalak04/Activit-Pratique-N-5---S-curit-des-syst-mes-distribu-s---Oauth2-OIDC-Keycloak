import { Component, inject, OnInit, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EcomService, Order } from '../../services/ecom.service';

@Component({
  selector: 'app-order-details',
  imports: [CurrencyPipe, DatePipe, RouterLink],
  template: `
    <a routerLink="/orders" class="btn btn-link px-0">&larr; Retour aux commandes</a>
    @if (error()) { <div class="alert alert-danger">{{ error() }}</div> }
    @if (order(); as o) {
      <h3>Commande n°{{ o.id }} <span class="badge bg-secondary fs-6">{{ o.state }}</span></h3>
      <p>Client : <b>{{ o.customerId }}</b> &mdash; date : {{ o.date | date: 'dd/MM/yyyy' }}</p>
      <p class="text-muted small">Les noms des produits viennent d'inventory-service, appelé par order-service
        (OpenFeign) avec le jeton de l'utilisateur connecté.</p>
      <table class="table">
        <thead><tr><th>Produit</th><th class="text-end">Prix</th><th class="text-end">Qté</th><th class="text-end">Montant</th></tr></thead>
        <tbody>
          @for (pi of o.productItems; track pi.id) {
            <tr>
              <td>{{ pi.product?.name ?? pi.productId }} <small class="text-muted">({{ pi.productId }})</small></td>
              <td class="text-end">{{ pi.price | currency: 'MAD' }}</td>
              <td class="text-end">{{ pi.quantity }}</td>
              <td class="text-end">{{ pi.amount | currency: 'MAD' }}</td>
            </tr>
          }
        </tbody>
        <tfoot><tr><th colspan="3" class="text-end">Total</th><th class="text-end">{{ o.total | currency: 'MAD' }}</th></tr></tfoot>
      </table>
    }
  `
})
export class OrderDetails implements OnInit {
  private readonly ecom = inject(EcomService);
  private readonly route = inject(ActivatedRoute);
  protected readonly order = signal<Order | null>(null);
  protected readonly error = signal('');

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.ecom.order(id).subscribe({
      next: o => this.order.set(o),
      error: err => this.error.set(err.status === 403
        ? 'Accès refusé (HTTP 403) : cette commande appartient à un autre client.'
        : `Erreur HTTP ${err.status}`)
    });
  }
}
