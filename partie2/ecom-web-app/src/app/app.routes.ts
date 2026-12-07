import { Routes } from '@angular/router';
import { canActivateAuthRole } from './services/auth.guard';
import { Home } from './pages/home/home';
import { Products } from './pages/products/products';
import { NewProduct } from './pages/new-product/new-product';
import { Orders } from './pages/orders/orders';
import { OrderDetails } from './pages/order-details/order-details';
import { Forbidden } from './pages/forbidden/forbidden';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'products', component: Products, canActivate: [canActivateAuthRole], data: { role: 'USER' } },
  { path: 'new-product', component: NewProduct, canActivate: [canActivateAuthRole], data: { role: 'ADMIN' } },
  { path: 'orders', component: Orders, canActivate: [canActivateAuthRole], data: { role: 'USER' } },
  { path: 'orders/:id', component: OrderDetails, canActivate: [canActivateAuthRole], data: { role: 'USER' } },
  { path: 'forbidden', component: Forbidden },
  { path: '**', redirectTo: '' }
];
