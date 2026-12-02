import { Routes } from '@angular/router';
import { adminGuard, authGuard } from './core/guards/auth.guard';

// --- Importações da Área Pública (Loja) ---
import { HomeComponent } from './features/public/home/home.component';
import { HistoryComponent } from './features/public/history/history.component';
import { ProductListComponent } from './features/public/shop/product-list/product-list.component';
import { ProductDetailComponent } from './features/public/shop/product-detail/product-detail.component';
import { CartComponent } from './features/public/cart/cart.component';
import { LoginComponent } from './features/public/auth/login/login.component';
import { ForgotPasswordComponent } from './features/public/auth/forgot-password/forgot-password.component';
import { ContactComponent } from './features/public/contact/contact.component';
import { ProfileComponent } from './features/public/user/profile/profile.component';
import { CheckoutComponent } from './features/public/checkout/checkout.component';

// Importações da Área Admin
import { AdminLayoutComponent } from './features/admin/layout/admin-layout/admin-layout.component';
import { DashboardComponent } from './features/admin/dashboard/dashboard.component';
// 1. Importe a nova tela de Pedidos (que fizemos antes)
import { ListaPedidosComponent } from './features/admin/pedidos/lista-pedidos/lista-pedidos.component';
// 2. Importe a nova tela de Produtos (que acabamos de fazer)
import { ListaProdutosComponent } from './features/admin/produtos/lista-produtos/lista-produtos.component';
import { ControleEstoqueComponent } from './features/admin/estoque/controle-estoque/controle-estoque.component';
import { ListaClientesComponent } from './features/admin/clientes/lista-clientes/lista-clientes.component';
import { PainelConfiguracoesComponent } from './features/admin/configuracoes/painel-configuracoes/painel-configuracoes.component';
import { ListaNotificacoesComponent } from './features/admin/notificacoes/lista-notificacoes/lista-notificacoes.component';
import { ListaContatosComponent } from './features/admin/contatos/lista-contatos/lista-contatos.component';
export const routes: Routes = [
  // ==========================================
  // ROTAS PÚBLICAS (Suki Doces Website)
  // ==========================================
  { path: '', redirectTo: '/home', pathMatch: 'full' },
  { path: 'home', component: HomeComponent, data: { animation: 'home' }, title: 'SukiDoces | Home' },
  { path: 'login', component: LoginComponent, data: { animation: 'login' }, title: 'SukiDoces | Login' },
  { path: 'esqueci-senha', component: ForgotPasswordComponent, title: 'SukiDoces | Redefinir senha' },
  { path: 'contatos', component: ContactComponent, data: { animation: 'contatos' }, title: 'SukiDoces | Contatos' },
  { path: 'produtos', component: ProductListComponent, data: { animation: 'produtos' }, title: 'SukiDoces | Produtos' },
  { path: 'produtos/:id', component: ProductDetailComponent, data: { animation: 'produtos-id' }, title: 'SukiDoces | ...' },
  { path: 'carrinho', component: CartComponent, data: { animation: 'carrinho' }, title: 'SukiDoces | Carrinho' },
  { path: 'perfil', component: ProfileComponent, data: { animation: 'perfil' }, canActivate: [authGuard], title: 'SukiDoces | Meu Perfil' }, // Rota protegida, só acessível com token válido
  { path: 'checkout', component: CheckoutComponent, data: { animation: 'checkout' }, canActivate: [authGuard], title: 'SukiDoces | Checkout' }, // Rota protegida, só acessível com token válido
  { path: 'historia', component: HistoryComponent, data: { animation: 'historia' }, title: 'SukiDoces | Nossa História' },
  // ==========================================
  // ROTAS DO PAINEL ADMIN (Suki Doces Admin)
  // ==========================================
  {
    path: 'admin',
    component: AdminLayoutComponent, data: { animation: 'admin' }, canActivate: [adminGuard], // Protege toda a área admin, só acessível com token válido
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: DashboardComponent, title: 'SukiAdm | Dashboard' },
      
      // Rota de Pedidos
      { path: 'pedidos', component: ListaPedidosComponent, title: 'SukiAdm | Pedidos' },
      
      // Rota de Produtos 
      { path: 'produtos', component: ListaProdutosComponent, title: 'SukiAdm | Produtos' },
      
      { path: 'notificacoes', component: ListaNotificacoesComponent, title: 'SukiAdm | Notificações' },
      { path: 'contatos', component: ListaContatosComponent, title: 'SukiAdm | Contatos' },

      { path: 'clientes', component: ListaClientesComponent, title: 'SukiAdm | Clientes' },

      { path: 'estoque', component: ControleEstoqueComponent, title: 'SukiAdm | Estoque' },

      { path: 'configuracoes', component: PainelConfiguracoesComponent },

      // Rota de Categorias (A que acabamos de adicionar)
      { 
        path: 'categorias', 
        loadComponent: () => import('./features/admin/categorias/lista-categorias/lista-categorias.component').then(m => m.ListaCategoriasComponent), 
        title: 'SukiAdm | Categorias' 
      } // A última não precisa de vírgula, mas não tem problema se tiver.
    ]
  },

  // ==========================================
  // ROTA CORINGA (Sempre por último!)
  // ==========================================
  // Qualquer URL que não bater com as de cima, cai aqui e volta pra home
  { path: '**', redirectTo: 'home' } 
];
