import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { environment } from '../../../../../environments/environment';
import { AdminPageHeaderComponent } from 'src/app/shared/components/admin-page-header/admin-page-header.component';
import { AdminIconComponent } from 'src/app/shared/components/admin-icon/admin-icon.component';

interface Cliente {
  id_cliente: number;
  nome: string;
  email: string;
  telefone?: string | null;
  valor_total?: number | string;
  total_pedidos?: number;
  status: 'ativo' | 'inativo';
}

interface ClienteForm {
  id_cliente?: number;
  nome: string;
  email: string;
  senha?: string;
  status: 'ativo' | 'inativo';
}

interface PaginacaoClientes {
  clientes: Cliente[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  estatisticas?: {
    novosClientesUltimos7Dias: number;
  };
}

@Component({
    selector: 'app-lista-clientes',
    imports: [CommonModule, FormsModule, AdminIconComponent, AdminPageHeaderComponent],
    templateUrl: './lista-clientes.component.html',
    styleUrls: ['./lista-clientes.component.css', '../../../../shared/styles/admin-page.css']
})
export class ListaClientesComponent implements OnInit {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/admin/clientes`;

  clientes: Cliente[] = [];
  busca = '';
  totalClientes: number = 0;
  novosClientes: number = 0;
  carregando = true;
  salvando = false;
  erro = '';

  // Paginação
  paginaAtual = 1;
  limite = 5;
  totalPaginas = 1;

  // Controles do Modal
  isModalOpen = false;
  isEditMode = false;
  clienteParaExcluir: Cliente | null = null;
  excluindo = false;
  erroExclusao = '';
  clienteForm: ClienteForm = {
    nome: '',
    email: '',
    senha: '',
    status: 'ativo'
  };

  get clientesFiltrados(): Cliente[] {
    const termo = this.busca.trim().toLocaleLowerCase();
    if (!termo) return this.clientes;
    return this.clientes.filter((cliente) =>
      [cliente.nome, cliente.telefone, cliente.email]
        .some((campo) => (campo ?? '').toLocaleLowerCase().includes(termo))
    );
  }

  get inicioRegistros(): number {
    return this.totalClientes === 0 ? 0 : (this.paginaAtual - 1) * this.limite + 1;
  }

  get fimRegistros(): number {
    return Math.min(this.paginaAtual * this.limite, this.totalClientes);
  }

  ngOnInit() {
    this.carregarClientes();
  }

  carregarClientes() {
    this.carregando = true;
    this.erro = '';
    this.http.get<PaginacaoClientes>(`${this.apiUrl}?page=${this.paginaAtual}&limit=${this.limite}`).subscribe({
      next: (dados) => {
        this.clientes = dados.clientes;
        this.totalClientes = dados.pagination.total;
        this.totalPaginas = Math.max(1, dados.pagination.totalPages);
        this.novosClientes = dados.estatisticas?.novosClientesUltimos7Dias ?? 0;
        this.carregando = false;
      },
      error: (erro) => {
        console.error('Erro ao buscar clientes:', erro);
        this.erro = 'Não foi possível carregar os clientes. Tente novamente.';
        this.carregando = false;
      }
    });
  }

  mudarPagina(novaPagina: number) {
    if (novaPagina > 0 && novaPagina <= this.totalPaginas) {
      this.paginaAtual = novaPagina;
      this.carregarClientes();
    }
  }

  obterPaginasArray(): number[] {
    const paginas: number[] = [];
    for (let i = 1; i <= this.totalPaginas; i++) {
      paginas.push(i);
    }
    return paginas;
  }

  abrirModal(modo: 'adicionar' | 'editar', cliente?: Cliente) {
    this.clienteParaExcluir = null;
    this.isEditMode = modo === 'editar';
    
    if (this.isEditMode && cliente) {
      this.clienteForm = { 
        id_cliente: cliente.id_cliente,
        nome: cliente.nome,
        email: cliente.email,
        status: cliente.status 
      }; 
    } else {
      this.clienteForm = { nome: '', email: '', senha: '', status: 'ativo' };
    }

    this.erro = '';
    this.isModalOpen = true;
  }

  fecharModal() {
    this.isModalOpen = false;
    this.salvando = false;
  }

  salvarCliente() {
    this.salvando = true;
    if (this.isEditMode) {
      this.http.put(`${this.apiUrl}/${this.clienteForm.id_cliente}`, this.clienteForm).subscribe({
        next: () => {
          this.carregarClientes();
          this.fecharModal();
        },
        error: (erro) => {
          console.error('Erro ao atualizar cliente:', erro);
          this.salvando = false;
          alert(erro.error?.mensagem || 'Erro ao atualizar cliente.');
        }
      });
    } else {
      this.http.post(this.apiUrl, this.clienteForm).subscribe({
        next: () => {
          this.paginaAtual = 1;
          this.carregarClientes();
          this.fecharModal();
        },
        error: (erro) => {
          console.error('Erro ao adicionar cliente:', erro);
          this.salvando = false;
          alert(erro.error?.mensagem || 'Erro ao adicionar cliente.');
        }
      });
    }
  }

  abrirConfirmacaoExclusao(cliente: Cliente) {
    this.isModalOpen = false;
    this.clienteParaExcluir = cliente;
    this.erroExclusao = '';
  }

  cancelarExclusao() {
    if (this.excluindo) return;
    this.clienteParaExcluir = null;
    this.erroExclusao = '';
  }

  confirmarExclusao() {
    const cliente = this.clienteParaExcluir;
    if (!cliente || this.excluindo) return;

    this.excluindo = true;
    this.erroExclusao = '';
    this.http.delete(`${this.apiUrl}/${cliente.id_cliente}`).subscribe({
      next: () => {
        this.totalClientes = Math.max(0, this.totalClientes - 1);
        this.totalPaginas = Math.max(1, Math.ceil(this.totalClientes / this.limite));
        if (this.paginaAtual > this.totalPaginas) {
          this.paginaAtual = this.totalPaginas;
        }
        this.clienteParaExcluir = null;
        this.excluindo = false;
        this.carregarClientes();
      },
      error: (erro) => {
        console.error('Erro ao deletar cliente:', erro);
        this.erroExclusao = erro.error?.mensagem || 'Não foi possível excluir o cliente. Tente novamente.';
        this.excluindo = false;
      }
    });
  }
}