import { Component, HostListener, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ImageFormatPipe } from 'src/app/shared/pipes/image-format.pipe';
import { Subscription, interval } from 'rxjs';
import { environment } from 'src/environments/environment';
import { AdminPageHeaderComponent } from 'src/app/shared/components/admin-page-header/admin-page-header.component';
import { AdminIconComponent } from 'src/app/shared/components/admin-icon/admin-icon.component';
import { statusBadgeClass } from 'src/app/shared/utils/admin-status';

/** Intervalo de atualização automática: pedidos feitos no app aparecem sem recarregar a página. */
const POLLING_MS = 15000;

interface Pedido {
  id_pedido: number;
  cliente_nome: string;
  cliente_email: string;
  data_pedido: Date | string;
  status: 'pendente' | 'pago' | 'enviado' | 'entregue' | 'cancelado';
  valor_total: number;
  metodo_pagamento: string;
  /** Canal da compra: 'web' (site), 'mobile' (app) ou null (pedidos antigos). */
  origem?: 'web' | 'mobile' | null;
  itens?: {
    nome: string;
    quantidade: number;
    imagem?: string;
  }[];
}

@Component({
    selector: 'app-lista-pedidos',
    imports: [CommonModule, FormsModule, ImageFormatPipe, AdminIconComponent, AdminPageHeaderComponent],
    templateUrl: './lista-pedidos.component.html',
    styleUrls: ['./lista-pedidos.component.css', '../../../../shared/styles/admin-page.css']
})
export class ListaPedidosComponent implements OnInit, OnDestroy {
  private http = inject(HttpClient);
  // Garante que o caminho base está correto para o padrão do seu server.js
  private apiUrl = `${environment.apiUrl}/pedidos`;

  pedidos: Pedido[] = [];
  pedidosFiltrados: Pedido[] = [];
  pedidosPaginados: Pedido[] = [];

  filtroStatus: string = 'todos';
  busca: string = '';
  isLoading = true;

  paginaAtual = 1;
  itensPorPagina = 5;
  totalPaginas = 1;

  get totalPedidos() { return this.pedidos.length; }
  get totalConcluidos() { return this.pedidos.filter(p => p.status === 'entregue').length; }
  get totalPendentes() { return this.pedidos.filter(p => p.status === 'pendente').length; }
  get totalCancelados() { return this.pedidos.filter(p => p.status === 'cancelado').length; }
  get totalVendas() {
    return this.pedidos
      .filter(p => ['pago', 'enviado', 'entregue'].includes(p.status))
      .reduce((sum, p) => sum + Number(p.valor_total), 0);
  }

  pedidoSelecionado: Pedido | null = null;
  pedidoAcao: Pedido | null = null;
  statusDestino: 'enviado' | 'entregue' | null = null;
  atualizandoStatus = false;
  statusAtualizado = false;
  mensagemStatus = '';
  erroStatus = '';

  private pollingSub?: Subscription;

  ngOnInit() {
    this.carregarPedidos();
    this.pollingSub = interval(POLLING_MS).subscribe(() => this.carregarPedidos(true));
  }

  ngOnDestroy() {
    this.pollingSub?.unsubscribe();
  }

  /** @param silencioso atualização em segundo plano: mantém filtros e página atuais. */
  carregarPedidos(silencioso = false) {
    if (!silencioso) this.isLoading = true;
    this.http.get<Pedido[]>(this.apiUrl).subscribe({
      next: (dados) => {
        this.pedidos = dados;
        if (silencioso) {
          const pagina = this.paginaAtual;
          this.aplicarFiltros();
          this.mudarPagina(Math.min(pagina, this.totalPaginas));
        } else {
          this.aplicarFiltros();
        }
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Erro ao buscar pedidos:', err);
        this.isLoading = false;
      }
    });
  }

  aplicarFiltros() {
    this.pedidosFiltrados = this.pedidos.filter(p => {
      const matchStatus = this.filtroStatus === 'todos' || p.status === this.filtroStatus;
      const termo = this.busca.toLowerCase();
      const matchBusca = !termo || 
                         p.id_pedido.toString().includes(termo) || 
                         p.cliente_nome.toLowerCase().includes(termo) || 
                         p.cliente_email?.toLowerCase().includes(termo);
      return matchStatus && matchBusca;
    });

    this.paginaAtual = 1;
    this.atualizarPaginacao();
  }

  atualizarPaginacao() {
    this.totalPaginas = Math.max(1, Math.ceil(this.pedidosFiltrados.length / this.itensPorPagina));
    const inicio = (this.paginaAtual - 1) * this.itensPorPagina;
    this.pedidosPaginados = this.pedidosFiltrados.slice(inicio, inicio + this.itensPorPagina);
  }

  mudarPagina(pagina: number) {
    if (pagina >= 1 && pagina <= this.totalPaginas) {
      this.paginaAtual = pagina;
      this.atualizarPaginacao();
    }
  }

  obterPaginasArray(): number[] {
    return Array.from({ length: this.totalPaginas }, (_, i) => i + 1);
  }

  getBadgeClass(status: string): string {
    return statusBadgeClass(status);
  }

  resumoItens(pedido: Pedido): string {
    return (pedido.itens ?? []).map(it => `${it.quantidade}× ${it.nome}`).join(' · ');
  }

  get inicioRegistros(): number {
    return this.pedidosFiltrados.length === 0 ? 0 : (this.paginaAtual - 1) * this.itensPorPagina + 1;
  }

  get fimRegistros(): number {
    return Math.min(this.paginaAtual * this.itensPorPagina, this.pedidosFiltrados.length);
  }

  abrirDetalhes(pedido: Pedido) {
    this.pedidoSelecionado = pedido;
  }

  @HostListener('document:keydown.escape')
  fecharDetalhes() {
    if (this.pedidoAcao) {
      this.fecharModalStatus();
    } else {
      this.pedidoSelecionado = null;
    }
  }

  setFiltroStatus(status: string, event: Event) {
    event.preventDefault();
    this.filtroStatus = status;
    this.aplicarFiltros();
  }

  updateStatus(pedido: Pedido, novoStatus: 'enviado' | 'entregue') {
    this.pedidoAcao = pedido;
    this.statusDestino = novoStatus;
    this.atualizandoStatus = false;
    this.statusAtualizado = false;
    this.mensagemStatus = '';
    this.erroStatus = '';
  }

  fecharModalStatus() {
    if (this.atualizandoStatus) return;
    this.pedidoAcao = null;
    this.statusDestino = null;
    this.statusAtualizado = false;
    this.mensagemStatus = '';
    this.erroStatus = '';
  }

  confirmarAtualizacaoStatus() {
    const pedido = this.pedidoAcao;
    const novoStatus = this.statusDestino;
    if (!pedido || !novoStatus || this.atualizandoStatus) return;

    this.atualizandoStatus = true;
    this.erroStatus = '';
    this.http.patch<{mensagem: string, pedido: Pedido}>(
      `${this.apiUrl}/${pedido.id_pedido}/status`,
      { status: novoStatus }
    ).subscribe({
      next: (resposta) => {
        pedido.status = resposta.pedido.status;
        this.aplicarFiltros();
        this.mensagemStatus = resposta.mensagem || 'O status do pedido foi atualizado.';
        this.statusAtualizado = true;
        this.atualizandoStatus = false;
      },
      error: (err) => {
        console.error('Erro ao atualizar status do pedido:', err);
        this.erroStatus = err.error?.mensagem || 'Não foi possível atualizar o status do pedido.';
        this.atualizandoStatus = false;
      }
    });
  }

  formatarData(data: Date | string): string {
    return new Date(data).toLocaleDateString('pt-BR', {
      day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  }

  formatarOrigem(origem?: string | null): string {
    if (origem === 'mobile') return 'App';
    if (origem === 'web') return 'Site';
    return '—';
  }

  formatarMetodo(metodo: string): string {
    const metodos: any = { pix: 'PIX', cartao: 'Cartão', boleto: 'Boleto' };
    return metodos[metodo] || metodo;
  }
}