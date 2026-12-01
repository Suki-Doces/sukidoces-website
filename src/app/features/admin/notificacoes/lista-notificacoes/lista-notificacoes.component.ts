import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environments/environment';
import { AdminPageHeaderComponent } from 'src/app/shared/components/admin-page-header/admin-page-header.component';
import { AdminIconComponent, AdminIconName } from 'src/app/shared/components/admin-icon/admin-icon.component';

interface Notificacao {
  id: number;
  mensagem: string;
  tempo: string;
  icone: AdminIconName;
  lida: boolean;
  titulo: string;
  dataCriacao: string;
}

interface PaginacaoResponse {
  notifications?: any[];
  unreadCount?: number;
  pagination?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  data?: {
    notifications?: any[];
    unreadCount?: number;
    pagination?: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  };
}

@Component({
  selector: 'app-lista-notificacoes',
  imports: [CommonModule, AdminIconComponent, AdminPageHeaderComponent],
  templateUrl: './lista-notificacoes.component.html',
  styleUrls: ['./lista-notificacoes.component.css', '../../../../shared/styles/admin-page.css']
})
export class ListaNotificacoesComponent implements OnInit, OnDestroy {
  private http = inject(HttpClient);

  notificacoes: Notificacao[] = [];
  paginaAtual = 1;
  limite = 4;
  totalPaginas = 1;
  totalNotificacoes = 0;
  naoLidas: number | null = null;
  carregando = true;
  erroCarregamento = '';

  private apiUrl = `${environment.apiUrl}/admin/notificacoes`;

  private readonly INTERVALO_ATUALIZACAO_MS = 15000;
  private timerAtualizacao: ReturnType<typeof setInterval> | null = null;
  private readonly aoVoltarParaAba = () => {
    if (document.visibilityState === 'visible') this.carregarNotificacoes(false);
  };

  ngOnInit() {
    this.carregarNotificacoes(true);
    this.timerAtualizacao = setInterval(() => {
      if (document.visibilityState === 'visible') this.carregarNotificacoes(false);
    }, this.INTERVALO_ATUALIZACAO_MS);
    document.addEventListener('visibilitychange', this.aoVoltarParaAba);
  }

  ngOnDestroy() {
    if (this.timerAtualizacao) clearInterval(this.timerAtualizacao);
    document.removeEventListener('visibilitychange', this.aoVoltarParaAba);
  }

  carregarNotificacoes(exibirLoading = false) {
    if (exibirLoading) this.carregando = true;
    this.erroCarregamento = '';

    this.http
      .get<PaginacaoResponse>(`${this.apiUrl}?page=${this.paginaAtual}&limit=${this.limite}`)
      .subscribe({
        next: (resposta) => {
          const payload = resposta?.notifications ? resposta : resposta?.data;
          const listaBruta = Array.isArray(payload?.notifications) ? payload.notifications : [];

          this.notificacoes = listaBruta.map((n: any) => ({
            id: n.id_notificacao ?? n.id,
            mensagem: this.traduzirMensagem(n.mensagem ?? n.message ?? ''),
            tempo: n.data_criacao ? new Date(n.data_criacao).toLocaleDateString('pt-BR') : '',
            icone: this.getIconePorTipo(n.tipo ?? n.type ?? '', n.mensagem ?? n.message ?? ''),
            lida: Boolean(n.lido ?? n.isRead),
            titulo: this.traduzirTitulo(
              n.titulo || n.title || this.getTitulo(n.tipo ?? n.type ?? '', n.mensagem ?? n.message ?? '')
            ),
            dataCriacao: n.data_criacao ?? n.createdAt ?? ''
          }));

          this.totalNotificacoes = payload?.pagination?.total ?? this.notificacoes.length;
          this.totalPaginas = Math.max(1, payload?.pagination?.totalPages ?? 1);
          this.naoLidas = payload?.unreadCount ?? null;
          this.carregando = false;
        },
        error: (erro) => {
          console.error('Erro ao carregar notificações:', erro);
          this.erroCarregamento =
            erro?.error?.mensagem ||
            erro?.error?.message ||
            'Não foi possível carregar as notificações no momento.';
          this.carregando = false;
        }
      });
  }

  mudarPagina(novaPagina: number) {
    if (novaPagina > 0 && novaPagina <= this.totalPaginas) {
      this.paginaAtual = novaPagina;
      this.carregarNotificacoes(true);
    }
  }

  obterPaginasArray(): number[] {
    return Array.from({ length: this.totalPaginas }, (_, i) => i + 1);
  }

  getIconePorTipo(tipo: string, mensagem: string): AdminIconName {
    const msg = (mensagem || '').toLowerCase();

    if (tipo === 'contato') return 'mail';
    if (tipo === 'cancelamento') return 'package-x';
    if (tipo === 'usuario') return 'users';
    if (tipo === 'pedido') return 'package-check';
    if (tipo === 'venda' && (msg.includes('pago') || msg.includes('paid'))) return 'credit-card';
    if (tipo === 'venda') return 'shopping-bag';

    if (msg.includes('cancelado') || msg.includes('cancelled')) return 'package-x';
    if (
      msg.includes('enviado') ||
      msg.includes('entregue') ||
      msg.includes('status') ||
      msg.includes('atualizado') ||
      msg.includes('updated')
    ) {
      return 'package-check';
    }
    if ((msg.includes('pedido') || msg.includes('order')) && !msg.includes('pago') && !msg.includes('paid')) {
      return 'shopping-bag';
    }
    if (msg.includes('estoque') || msg.includes('stock')) return 'boxes';

    switch (tipo) {
      case 'usuario': return 'users';
      case 'venda': return 'credit-card';
      case 'carrinho': return 'boxes';
      default: return 'mail';
    }
  }

  getTitulo(tipo: string, mensagem: string): string {
    const msg = (mensagem || '').toLowerCase();
    if (tipo === 'contato') return 'Nova mensagem de contato';
    if (msg.includes('cancelado') || msg.includes('cancelled')) return 'Pedido cancelado';
    if (msg.includes('entregue') || msg.includes('delivered')) return 'Pedido entregue';
    if (
      msg.includes('enviado') ||
      msg.includes('status') ||
      msg.includes('atualizado') ||
      msg.includes('updated')
    ) {
      return 'Status do pedido atualizado';
    }
    if ((msg.includes('pedido') || msg.includes('order')) && !msg.includes('pago') && !msg.includes('paid')) {
      return 'Novo pedido recebido';
    }
    if (msg.includes('estoque') || msg.includes('stock')) return 'Atenção ao estoque';
    switch (tipo) {
      case 'usuario': return 'Novo cliente';
      case 'venda': return 'Nova venda';
      case 'carrinho': return 'Atividade no carrinho';
      default: return 'Nova mensagem de contato';
    }
  }

  private traduzirTitulo(titulo: string): string {
    const traducoes: Record<string, string> = {
      'new suki doces order!': 'Novo pedido Suki Doces',
      'new registration!': 'Novo cadastro',
      'payment confirmed!': 'Pagamento confirmado',
      'status update!': 'Atualização do pedido',
      'order cancelled': 'Pedido cancelado',
      'order canceled': 'Pedido cancelado'
    };

    return traducoes[titulo.trim().toLowerCase()] ?? titulo;
  }

  private traduzirMensagem(mensagem: string): string {
    const cadastro = /^New registration!\s+(.+)\s+created an account\.$/i.exec(mensagem);
    if (cadastro) return `Novo cadastro: ${cadastro[1]} criou uma conta.`;

    const pedidoCriado = /^Order #(\d+) of R\$ ([\d.,]+)(?: \((website|mobile app)\))?\.$/i.exec(mensagem);
    if (pedidoCriado) {
      const valor = pedidoCriado[2].replace(/\.(\d{2})$/, ',$1');
      const origem =
        pedidoCriado[3]?.toLowerCase() === 'website'
          ? ' (site)'
          : pedidoCriado[3]
            ? ' (aplicativo móvel)'
            : '';
      return `Pedido #${pedidoCriado[1]} no valor de R$ ${valor}${origem}.`;
    }

    const pagamento = /^Order #(\d+) paid\.$/i.exec(mensagem);
    if (pagamento) return `Pedido #${pagamento[1]} pago.`;

    const status = /^Order #(\d+) was updated to:\s*(.+)\.$/i.exec(mensagem);
    if (status) return `Pedido #${status[1]} atualizado para: ${status[2]}.`;

    const cancelamento = /^Order #(\d+) was cancelled by the customer\.$/i.exec(mensagem);
    if (cancelamento) return `Pedido #${cancelamento[1]} cancelado pelo cliente.`;

    return mensagem;
  }

  get naoLidasTotal(): number {
    return this.naoLidas ?? this.notificacoes.filter(n => !n.lida).length;
  }

  get textoNaoLidas(): string {
    const n = this.naoLidasTotal;
    return n === 0 ? 'Nenhuma não lida' : n === 1 ? '1 não lida' : `${n} não lidas`;
  }

  tempoRelativo(iso: string): string {
    const data = new Date(iso);
    if (isNaN(data.getTime())) return '';
    const minutos = Math.floor((Date.now() - data.getTime()) / 60000);
    if (minutos < 1) return 'Agora mesmo';
    if (minutos < 60) return `Há ${minutos} ${minutos === 1 ? 'minuto' : 'minutos'}`;
    const horas = Math.floor(minutos / 60);
    if (horas < 24) return `Há ${horas} ${horas === 1 ? 'hora' : 'horas'}`;
    const dias = Math.floor(horas / 24);
    if (dias < 7) return `Há ${dias} ${dias === 1 ? 'dia' : 'dias'}`;
    return data.toLocaleDateString('pt-BR');
  }

  get inicioRegistros(): number {
    return this.totalNotificacoes === 0 ? 0 : (this.paginaAtual - 1) * this.limite + 1;
  }

  get fimRegistros(): number {
    return Math.min(this.paginaAtual * this.limite, this.totalNotificacoes);
  }

  marcarComoLida(notificacao: Notificacao) {
    if (notificacao.lida) return;

    this.http.put(`${this.apiUrl}/${notificacao.id}/read`, {}).subscribe({
      next: () => {
        notificacao.lida = true;
        if (this.naoLidas !== null) {
          this.naoLidas = Math.max(0, this.naoLidas - 1);
        }
      },
      error: (err) => console.error('Erro ao marcar notificação como lida:', err)
    });
  }

  marcarTodasComoLidas() {
    this.http.put(`${this.apiUrl}/read-all`, {}).subscribe({
      next: () => {
        this.notificacoes.forEach(n => (n.lida = true));
        this.naoLidas = 0;
      },
      error: (err) => console.error('Erro ao marcar como lidas na API', err)
    });
  }

  fecharNotificacao(id: number) {
    this.http.delete(`${this.apiUrl}/${id}`).subscribe({
      next: () => {
        const removida = this.notificacoes.find(n => n.id === id);
        this.notificacoes = this.notificacoes.filter(n => n.id !== id);
        this.totalNotificacoes = Math.max(0, this.totalNotificacoes - 1);
        if (removida && !removida.lida && this.naoLidas !== null) {
          this.naoLidas = Math.max(0, this.naoLidas - 1);
        }
        this.totalPaginas = Math.max(1, Math.ceil(this.totalNotificacoes / this.limite));
        if (this.paginaAtual > this.totalPaginas) {
          this.paginaAtual = this.totalPaginas;
        }
        this.carregarNotificacoes(false);
      },
      error: (err) => console.error('Erro ao deletar notificação na API', err)
    });
  }
}
