import { Component, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule, NgIf } from '@angular/common';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './register.html',
  styleUrls: ['./register.scss']
})
export class Register {
  loading = signal(false);
  error = signal<string | null>(null);

  form: any;  // Declare the form property here.

  constructor(private fb: FormBuilder, private auth: AuthService, private router: Router) {
    // Initialize the form inside the constructor
    this.form = this.fb.group({
      name: ['', [Validators.required, Validators.maxLength(120)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]]
    });
  }

  submit() {
    this.error.set(null);
    if (this.form.invalid) { 
      this.error.set('Fix validation'); 
      return; 
    }
    const payload = this.form.value as { name: string; email: string; password: string };
    this.loading.set(true);
    this.auth.register(payload).subscribe({
      next: () => { this.loading.set(false); this.router.navigate(['/dashboard']); },
      error: (err) => { this.loading.set(false); this.error.set(err?.error?.msg || 'Registration failed'); }
    });
  }
}
