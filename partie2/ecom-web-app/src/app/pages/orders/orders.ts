import { Component, inject, OnInit, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { EcomService, Order } from '../../services/ecom.service';
import { SecurityService } from '../../services/security.service';

@Component({
  selector: 'app-orders',
  imports: [CurrencyPipe, DatePipe, RouterLink],
  template: `
    <h3>Commandes <small class="text-muted fs-6">(order-service)</small></h3>
    <p class="text-muted">
      @if (security.hasRole('ADMIN')) { Rôle ADMIN : toutes les commandes sont visibles. }
      @else { Rôle USER : seules vos commandes sont visibles. }
    </p>
    @if (error()) { <div class="alert alert-danger">{{ error() }}</div> }
    <table class="table table-hover align-middle">
      <thead><tr><th>N°</th><th>Date</th><th>Client</th><th>État</th><th class="text-end">Total</th><th></th></tr></thead>
      <tbody>
        @for (o of orders(); track o.id) {
          <tr>
            <td>{{ o.id }}</td><td>{{ o.date | date: 'dd/MM/yyyy' }}</td><td>{{ o.customerId }}</td>
            <td><span class="badge bg-secondary">{{ o.state }}</span></td>
            <td class="text-end">{{ o.total | currency: 'MAD' }}</td>
            <td class="text-end"><a class="btn btn-outline-primary btn-sm" [routerLink]="['/orders', o.id]">Détails</a></td>
          </tr>
        }
      </tbody>
    </table>
  `
})
export class Orders implements OnInit {
  private readonly ecom = inject(EcomService);
  protected readonly security = inject(SecurityService);
  protected readonly orders = signal<Order[]>([]);
  protected readonly error = signal('');

  ngOnInit(): void {
    this.ecom.orders().subscribe({
      next: data => this.orders.set(data),
      error: err => this.error.set(`Erreur HTTP ${err.status}`)
    });
  }
}
