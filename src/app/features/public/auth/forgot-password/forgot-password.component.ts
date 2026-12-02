import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { AuthService } from 'src/app/core/services/auth.service';

@Component({
  selector: 'app-forgot-password',
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './forgot-password.component.html',
  styleUrl: './forgot-password.component.css',
})
export class ForgotPasswordComponent {
  email = '';
  novaSenha = '';
  confirmarSenha = '';
  isLoading = false;
  errorMessage = '';

  constructor(
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router,
  ) {
    this.email = this.route.snapshot.queryParamMap.get('email') ?? '';
  }

  get passwordsMatch(): boolean {
    return this.novaSenha === this.confirmarSenha;
  }

  onSubmit(form: NgForm): void {
    if (form.invalid || !this.passwordsMatch || this.isLoading) {
      return;
    }

    this.errorMessage = '';
    this.isLoading = true;

    this.authService.resetPassword({
      email: this.email.trim(),
      novaSenha: this.novaSenha,
    }).subscribe({
      next: () => {
        this.router.navigate(['/login'], {
          queryParams: { email: this.email.trim(), senhaRedefinida: 'true' },
        });
      },
      error: (error: HttpErrorResponse) => {
        if (error.status === 0) {
          this.errorMessage = 'Não foi possível conectar ao servidor.';
        } else if (error.status === 429) {
          this.errorMessage = 'Muitas tentativas. Aguarde um minuto e tente novamente.';
        } else if (error.error?.message === 'Email not found') {
          this.errorMessage = 'Não encontramos uma conta com esse e-mail.';
        } else {
          this.errorMessage = 'Não foi possível redefinir a senha. Tente novamente.';
        }
        this.isLoading = false;
      },
    });
  }
}
