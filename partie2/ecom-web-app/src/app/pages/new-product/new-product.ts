import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { EcomService } from '../../services/ecom.service';

@Component({
  selector: 'app-new-product',
  imports: [FormsModule],
  template: `
    <h3>Nouveau produit <span class="badge bg-danger fs-6">ADMIN</span></h3>
    @if (error()) { <div class="alert alert-danger">{{ error() }}</div> }
    <form class="card card-body" style="max-width: 480px" (ngSubmit)="save()">
      <div class="mb-2"><label class="form-label">Nom</label>
        <input class="form-control" name="name" [(ngModel)]="name" required /></div>
      <div class="mb-2"><label class="form-label">Prix (MAD)</label>
        <input class="form-control" type="number" name="price" [(ngModel)]="price" /></div>
      <div class="mb-3"><label class="form-label">Quantité</label>
        <input class="form-control" type="number" name="quantity" [(ngModel)]="quantity" /></div>
      <button class="btn btn-primary" [disabled]="!name">Enregistrer</button>
    </form>
  `
})
export class NewProduct {
  private readonly ecom = inject(EcomService);
  private readonly router = inject(Router);
  protected name = '';
  protected price = 0;
  protected quantity = 1;
  protected readonly error = signal('');

  save(): void {
    this.ecom.saveProduct({ name: this.name, price: this.price, quantity: this.quantity }).subscribe({
      next: () => this.router.navigateByUrl('/products'),
      error: err => this.error.set(`Erreur HTTP ${err.status}`)
    });
  }
}
