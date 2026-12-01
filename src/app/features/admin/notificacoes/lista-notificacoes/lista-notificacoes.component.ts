import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environments/environment';
import { AdminPageHeaderComponent } from 'src/app/shared/components/admin-page-header/admin-page-header.component';
import { AdminIconComponent, AdminIconName } from 'src/app/shared/components/admin-icon/admin-icon.component';

// Define o formato esperado para exibir a notificação no front
interface Notificacao {
  id: number;
  mensagem: string;
  tempo: string;
  icone: AdminIconName;
  lida: boolean;
  titulo: string;
  dataCriacao: string;
}

// Define o formato da resposta que vem da API (com paginação)
interface PaginacaoResponse {
  notifications: any[];
  unreadCount?: number;
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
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
  
  // Estado inicial das notificações
  notificacoes: Notificacao[] = [];
  paginaAtual = 1;
  limite = 4;
  totalPaginas = 1;
  totalNotificacoes = 0;
  naoLidas: number | null = null;

  private apiUrl = `${environment.apiUrl}/admin/notificacoes`;

  /** Polling: a página se atualiza sozinha com novos pedidos, mensagens e mudanças de status. */
  private readonly INTERVALO_ATUALIZACAO_MS = 15000;
  private timerAtualizacao: ReturnType<typeof setInterval> | null = null;
  private readonly aoVoltarParaAba = () => {
    if (document.visibilityState === 'visible') this.carregarNotificacoes();
  };

  ngOnInit() {
    this.carregarNotificacoes();
    this.timerAtualizacao = setInterval(() => {
      // Não consulta a API enquanto a aba está em segundo plano.
      if (document.visibilityState === 'visible') this.carregarNotificacoes();
    }, this.INTERVALO_ATUALIZACAO_MS);
    document.addEventListener('visibilitychange', this.aoVoltarParaAba);
  }

  ngOnDestroy() {
    if (this.timerAtualizacao) clearInterval(this.timerAtualizacao);
    document.removeEventListener('visibilitychange', this.aoVoltarParaAba);
  }

  // Busca dados da API e transforma o formato do banco (n) para o formato do componente
  carregarNotificacoes() {
    this.http.get<PaginacaoResponse>(`${this.apiUrl}?page=${this.paginaAtual}&limit=${this.limite}`).subscribe({
      next: (dados) => {
        // Mapeia os dados brutos da API para a interface Notificacao
        this.notificacoes = dados.notifications.map((n: any) => {
          return {
            id: n.id_notificacao,
            mensagem: n.mensagem,
            tempo: new Date(n.data_criacao).toLocaleDateString('pt-BR'),
            icone: this.getIconePorTipo(n.tipo, n.mensagem), // Passa tipo e mensagem para decidir o ícone
            lida: n.lido,
            titulo: n.titulo || this.getTitulo(n.tipo, n.mensagem),
            dataCriacao: n.data_criacao
          };
        });
        
        // Atualiza controle de paginação
        this.totalNotificacoes = dados.pagination.total;
        this.totalPaginas = Math.max(1, dados.pagination.totalPages);
        this.naoLidas = dados.unreadCount ?? null;
      },
      error: (erro) => {
        console.error('Erro ao carregar notificações:', erro);
      }
    });
  }

  // Navegação entre páginas
  mudarPagina(novaPagina: number) {
    if (novaPagina > 0 && novaPagina <= this.totalPaginas) {
      this.paginaAtual = novaPagina;
      this.carregarNotificacoes();
    }
  }

  // Cria um array de números para o loop de paginação no HTML (ex: [1, 2, 3])
  obterPaginasArray(): number[] {
    return Array.from({ length: this.totalPaginas }, (_, i) => i + 1);
  }

  // Lógica de prioridade para os ícones
  // O código lê de cima para baixo: a regra mais específica deve vir primeiro
  getIconePorTipo(tipo: string, mensagem: string): AdminIconName {
    const msg = (mensagem || '').toLowerCase();

    // Tipos enviados pelo backend têm prioridade sobre as palavras da mensagem
    if (tipo === 'contato') return 'mail';
    if (tipo === 'cancelamento') return 'package-x';
    if (tipo === 'usuario') return 'users';
    if (tipo === 'pedido') return 'package-check';
    if (tipo === 'venda' && msg.includes('pago')) return 'credit-card';

    // 1. Cancelamento tem prioridade máxima
    if (msg.includes('cancelado')) {
      return 'package-x';
    }

    // 2. Mudança de status (refresh)
    if (msg.includes('enviado') || msg.includes('entregue') || msg.includes('status') || msg.includes('atualizado')) {
      return 'package-check';
    }

    // 3. Novo pedido (pendente) - apenas se for pedido E não for pago
    if (msg.includes('pedido') && !msg.includes('pago')) {
      return 'shopping-bag';
    }

    if (msg.includes('estoque')) {
      return 'boxes';
    }

    // 4. Regras padrão para outros tipos caso não caia nas regras acima
    switch(tipo) {
      case 'usuario': return 'users';
      case 'venda':   return 'credit-card';
      case 'carrinho': return 'boxes';
      default: return 'mail';
    }
  }

  getTitulo(tipo: string, mensagem: string): string {
    const msg = (mensagem || '').toLowerCase();
    if (tipo === 'contato') return 'Nova mensagem de contato';
    if (msg.includes('cancelado')) return 'Pedido cancelado';
    if (msg.includes('entregue')) return 'Pedido entregue';
    if (msg.includes('enviado') || msg.includes('status') || msg.includes('atualizado')) return 'Status do pedido atualizado';
    if (msg.includes('pedido') && !msg.includes('pago')) return 'Novo pedido recebido';
    if (msg.includes('estoque')) return 'Atenção ao estoque';
    switch(tipo) {
      case 'usuario': return 'Novo cliente';
      case 'venda': return 'Nova venda';
      case 'carrinho': return 'Atividade no carrinho';
      default: return 'Nova mensagem de contato';
    }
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

  // Requisição para marcar todas as mensagens como lidas
  marcarTodasComoLidas() {
    this.http.put(`${this.apiUrl}/read-all`, {}).subscribe({
      next: () => {
        this.notificacoes.forEach(n => n.lida = true);
        this.naoLidas = 0;
      },
      error: (err) => console.error('Erro ao marcar como lidas na API', err)
    });
  }

  // Deleta uma notificação específica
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
        this.carregarNotificacoes();
      },
      error: (err) => console.error('Erro ao deletar notificação na API', err)
    });
  }
}