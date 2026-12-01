import { HttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { DashboardComponent } from './dashboard.component';

describe('DashboardComponent week-over-week change', () => {
  let component: DashboardComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: HttpClient, useValue: {} }]
    });

    component = new DashboardComponent(TestBed.inject(HttpClient));
  });

  it('shows new activity in green when there was no activity the previous week', () => {
    expect(component.variacaoTexto(0, 152.15, 0)).toBe('Novo');
    expect(component.variacaoClass(152.15, 0)).toBe('text-green');
  });

  it('colors increases green, decreases red, and unchanged values gray', () => {
    expect(component.variacaoTexto(25, 125, 100)).toBe('+25%');
    expect(component.variacaoClass(125, 100)).toBe('text-green');

    expect(component.variacaoTexto(-25, 75, 100)).toBe('-25%');
    expect(component.variacaoClass(75, 100)).toBe('text-red');

    expect(component.variacaoTexto(0, 100, 100)).toBe('0%');
    expect(component.variacaoClass(100, 100)).toBe('text-gray');
  });
});
