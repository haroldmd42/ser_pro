import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Layers,
  Lock,
  Mail,
  ShieldCheck,
  TrendingUp,
  User,
  Building2,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export const AuthScreen: React.FC = () => {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [university, setUniversity] = useState('');
  const [career, setCareer] = useState('');
  const [semester, setSemester] = useState('2026-2');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!email.trim() || !password.trim()) {
      setErrorMsg('Por favor ingresa tu correo institucional o personal y contraseña.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await signIn(email, password);
      } else {
        if (!fullName.trim()) {
          setErrorMsg('Por favor ingresa tu nombre completo.');
          setSubmitting(false);
          return;
        }
        const { needsEmailConfirmation } = await signUp({
          email,
          password,
          fullName,
          university: university || 'Universidad',
          career: career || 'Ingeniería',
          semester: semester || '2026-2',
        });

        if (needsEmailConfirmation) {
          setInfoMsg(
            'Cuenta registrada exitosamente en Supabase. Revisa tu bandeja de correo para confirmar tu cuenta antes de iniciar sesión (o desactiva "Confirm email" en Authentication > Providers > Email en tu panel de Supabase para acceso directo).'
          );
          setMode('login');
        }
      }
    } catch (err: unknown) {
      const raw = err instanceof Error ? err.message : 'Error de autenticación';
      if (raw.includes('Invalid login credentials')) {
        setErrorMsg('Credenciales incorrectas. Verifica tu correo y contraseña o regístrate.');
      } else if (raw.includes('Email not confirmed')) {
        setErrorMsg(
          'Tu correo aún no ha sido confirmado. Revisa tu bandeja de entrada o desactiva "Confirm email" en tu proyecto de Supabase.'
        );
      } else if (raw.includes('User already registered')) {
        setErrorMsg('Este correo ya está registrado. Intenta iniciar sesión.');
      } else {
        setErrorMsg(raw);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#2B2D31] flex flex-col lg:flex-row">
      {/* Left Architectural Showcase Column (#2B2D31) */}
      <div className="lg:w-[46%] bg-[#2B2D31] text-[#F7F7F5] p-8 lg:p-14 flex flex-col justify-between relative overflow-hidden">
        {/* Subtle geometric architectural grid accent */}
        <div
          className="absolute inset-0 opacity-[0.04] pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, #D8DADD 1px, transparent 1px), linear-gradient(to bottom, #D8DADD 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />

        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-10">
            <div className="w-10 h-10 rounded-xl bg-[#FF6B4A] flex items-center justify-center text-white shadow-sm">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <span className="font-display font-bold text-lg tracking-tight text-white block leading-none">
                VÉRTICE ACADÉMICO
              </span>
              <span className="text-xs text-[#D8DADD] tracking-wider uppercase font-medium">
                Suite Universitaria
              </span>
            </div>
          </div>

          <div className="max-w-md">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/8 border border-white/12 text-xs text-[#D8DADD] mb-5">
              <span className="w-2 h-2 rounded-full bg-[#FF6B4A]" />
              Control de Materias, Entregas y Promedios
            </div>

            <h1 className="font-display text-3xl lg:text-4xl font-bold text-white leading-tight mb-4">
              Precisión académica para cada materia y evaluación.
            </h1>

            <p className="text-[#D8DADD] text-sm lg:text-base leading-relaxed mb-8">
              Organiza tus tareas pendientes y cumplidas, clasifícalas por materia y tipo de actividad (Parcial, Quiz, Trabajo Final, Laboratorio) y registra tus calificaciones para conocer tu promedio aproximado en tiempo real.
            </p>

            {/* Feature Pillars */}
            <div className="space-y-4">
              <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-white/[0.04] border border-white/10">
                <div className="w-8 h-8 rounded-lg bg-[#FF6B4A]/20 text-[#FF6B4A] flex items-center justify-center shrink-0 mt-0.5">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Categorización por Materia y Tipo de Tarea
                  </h3>
                  <p className="text-xs text-[#D8DADD]/80 mt-0.5">
                    Estructura cada asignatura en Parciales, Quices, Trabajos Finales, Talleres y Proyectos con estado Pendiente o Cumplida.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-white/[0.04] border border-white/10">
                <div className="w-8 h-8 rounded-lg bg-[#FF6B4A]/20 text-[#FF6B4A] flex items-center justify-center shrink-0 mt-0.5">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Cálculo de Promedio Aproximado y Proyección
                  </h3>
                  <p className="text-xs text-[#D8DADD]/80 mt-0.5">
                    Agrega tu nota al finalizar cada entrega para calcular automáticamente el promedio ponderado o aritmético de cada materia.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-white/[0.04] border border-white/10">
                <div className="w-8 h-8 rounded-lg bg-[#FF6B4A]/20 text-[#FF6B4A] flex items-center justify-center shrink-0 mt-0.5">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Persistencia Segura con Supabase RLS
                  </h3>
                  <p className="text-xs text-[#D8DADD]/80 mt-0.5">
                    Tus materias, entregas y calificaciones están protegidas con políticas Row-Level Security por estudiante.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Mini Preview Card */}
        <div className="relative z-10 mt-10 pt-6 border-t border-white/10 flex items-center justify-between text-xs text-[#D8DADD]">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#FF6B4A]" />
            <span>Arquitectura Senior · React + TypeScript + Supabase</span>
          </div>
          <span className="font-mono-num text-white/70">v1.0</span>
        </div>
      </div>

      {/* Right Authentication Form Column (#F7F7F5) */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-16">
        <div className="w-full max-w-md">
          {/* Mode Switcher */}
          <div className="bg-white p-1.5 rounded-xl border border-[#D8DADD] flex mb-8 shadow-2xs">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
              }}
              className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                mode === 'login'
                  ? 'bg-[#2B2D31] text-white shadow-xs'
                  : 'text-[#5A6068] hover:text-[#2B2D31]'
              }`}
            >
              Iniciar Sesión
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg(null);
              }}
              className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                mode === 'register'
                  ? 'bg-[#2B2D31] text-white shadow-xs'
                  : 'text-[#5A6068] hover:text-[#2B2D31]'
              }`}
            >
              Crear Cuenta
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-[#D8DADD] p-7 sm:p-8 shadow-xs">
            <div className="mb-6">
              <h2 className="font-display text-2xl font-bold text-[#2B2D31]">
                {mode === 'login'
                  ? 'Bienvenido de nuevo'
                  : 'Registro Universitario'}
              </h2>
              <p className="text-sm text-[#5A6068] mt-1">
                {mode === 'login'
                  ? 'Ingresa tus credenciales para acceder a tus materias y notas.'
                  : 'Configura tu perfil académico para gestionar tus materias y promedios.'}
              </p>
            </div>

            {errorMsg && (
              <div className="mb-5 p-3.5 rounded-xl bg-[#FF6B4A]/10 border border-[#FF6B4A]/30 flex items-start gap-2.5 text-xs text-[#2B2D31]">
                <AlertCircle className="w-4 h-4 text-[#FF6B4A] shrink-0 mt-0.5" />
                <span className="leading-relaxed">{errorMsg}</span>
              </div>
            )}

            {infoMsg && (
              <div className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-xs text-emerald-900">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{infoMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
                      Nombre Completo
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-[#5A6068] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Ej. Santiago Morales"
                        className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#F7F7F5] border border-[#D8DADD] rounded-xl text-[#2B2D31] placeholder:text-[#5A6068]/60 focus:outline-none focus:border-[#FF6B4A] focus:bg-white transition-colors"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
                        Universidad
                      </label>
                      <div className="relative">
                        <Building2 className="w-4 h-4 text-[#5A6068] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={university}
                          onChange={(e) => setUniversity(e.target.value)}
                          placeholder="Ej. Univ. Nacional"
                          className="w-full pl-10 pr-3 py-2.5 text-sm bg-[#F7F7F5] border border-[#D8DADD] rounded-xl text-[#2B2D31] placeholder:text-[#5A6068]/60 focus:outline-none focus:border-[#FF6B4A] focus:bg-white transition-colors"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
                        Carrera / Semestre
                      </label>
                      <div className="relative">
                        <Award className="w-4 h-4 text-[#5A6068] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={career}
                          onChange={(e) => setCareer(e.target.value)}
                          placeholder="Ej. Ing. de Sistemas"
                          className="w-full pl-10 pr-3 py-2.5 text-sm bg-[#F7F7F5] border border-[#D8DADD] rounded-xl text-[#2B2D31] placeholder:text-[#5A6068]/60 focus:outline-none focus:border-[#FF6B4A] focus:bg-white transition-colors"
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
                  Correo Electrónico
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#5A6068] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="estudiante@universidad.edu"
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#F7F7F5] border border-[#D8DADD] rounded-xl text-[#2B2D31] placeholder:text-[#5A6068]/60 focus:outline-none focus:border-[#FF6B4A] focus:bg-white transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
                  Contraseña
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#5A6068] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#F7F7F5] border border-[#D8DADD] rounded-xl text-[#2B2D31] placeholder:text-[#5A6068]/60 focus:outline-none focus:border-[#FF6B4A] focus:bg-white transition-colors"
                  />
                </div>
              </div>

              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#5A6068] mb-1.5">
                    Periodo Académico
                  </label>
                  <input
                    type="text"
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    placeholder="2026-2"
                    className="w-full px-3.5 py-2 text-sm bg-[#F7F7F5] border border-[#D8DADD] rounded-xl text-[#2B2D31] focus:outline-none focus:border-[#FF6B4A] focus:bg-white transition-colors"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full mt-2 py-3 px-4 rounded-xl bg-[#FF6B4A] hover:bg-[#e85a3a] active:bg-[#d64d2e] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all shadow-xs disabled:opacity-60 cursor-pointer"
              >
                <span>
                  {submitting
                    ? 'Procesando...'
                    : mode === 'login'
                    ? 'Acceder al Portal Académico'
                    : 'Registrarme y Continuar'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
