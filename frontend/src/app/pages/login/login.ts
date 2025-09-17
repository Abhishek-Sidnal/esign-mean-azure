import { Component, signal } from '@angular/core'; 
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms'; 
import { CommonModule, NgIf } from '@angular/common'; 
import { AuthService } from '../../services/auth.service'; 
import { Router } from '@angular/router';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrls: ['./login.scss']
})
export class Login {
  loading = signal(false);
  error = signal<string | null>(null);

  form: any;

  constructor(private fb: FormBuilder, private auth: AuthService, private router: Router) {
    // Initialize the form inside the constructor
    this.form = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required]
    });
  }

  submit() {
    this.error.set(null);
    if (this.form.invalid) { 
      this.error.set('Fix validation'); 
      return; 
    }
    const payload = this.form.value as { email: string; password: string };
    this.loading.set(true);
    this.auth.login(payload).subscribe({
      next: () => { this.loading.set(false); this.router.navigate(['/dashboard']); },
      error: (err) => { this.loading.set(false); this.error.set(err?.error?.msg || 'Login failed'); }
    });
  }
}
