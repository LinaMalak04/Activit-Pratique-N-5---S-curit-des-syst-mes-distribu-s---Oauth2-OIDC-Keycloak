import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Product {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

export interface ProductItem {
  id: number;
  productId: string;
  price: number;
  quantity: number;
  amount: number;
  product?: Product;
}

export interface Order {
  id: number;
  date: string;
  state: string;
  customerId: string;
  total: number;
  productItems: ProductItem[];
}

const INVENTORY = 'http://localhost:8091/api';
const ORDERS = 'http://localhost:8092/api';

/** Appels aux micro-services : l'intercepteur keycloak-angular ajoute le header Authorization. */
@Injectable({ providedIn: 'root' })
export class EcomService {
  private readonly http = inject(HttpClient);

  products(): Observable<Product[]> {
    return this.http.get<Product[]>(`${INVENTORY}/products`);
  }

  saveProduct(product: Partial<Product>): Observable<Product> {
    return this.http.post<Product>(`${INVENTORY}/products`, product);
  }

  deleteProduct(id: string): Observable<void> {
    return this.http.delete<void>(`${INVENTORY}/products/${id}`);
  }

  orders(): Observable<Order[]> {
    return this.http.get<Order[]>(`${ORDERS}/orders`);
  }

  order(id: number): Observable<Order> {
    return this.http.get<Order>(`${ORDERS}/orders/${id}`);
  }

  createOrder(lines: { productId: string; quantity: number }[]): Observable<Order> {
    return this.http.post<Order>(`${ORDERS}/orders`, lines);
  }
}
