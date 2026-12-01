import { HttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ListaNotificacoesComponent } from './lista-notificacoes.component';

describe('ListaNotificacoesComponent', () => {
  it('shows existing English registration and order notifications in Portuguese', () => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: HttpClient,
          useValue: {
            get: () =>
              of({
                data: {
                  notifications: [
                    {
                      id: 1,
                      title: 'New Suki Doces Order!',
                      message: 'Order #36 of R$ 19.90 (website).'
                    },
                    {
                      id: 2,
                      title: 'New Registration!',
                      message: 'New registration! Robert Rausch created an account.'
                    }
                  ]
                }
              })
          }
        }
      ]
    });

    const component = TestBed.runInInjectionContext(() => new ListaNotificacoesComponent());
    component.carregarNotificacoes();

    expect(component.notificacoes.map(({ titulo, mensagem }) => ({ titulo, mensagem }))).toEqual([
      {
        titulo: 'Novo pedido Suki Doces',
        mensagem: 'Pedido #36 no valor de R$ 19,90 (site).'
      },
      {
        titulo: 'Novo cadastro',
        mensagem: 'Novo cadastro: Robert Rausch criou uma conta.'
      }
    ]);
  });
});
