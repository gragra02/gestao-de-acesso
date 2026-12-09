import React, { useEffect, useState } from 'react';
import { ArrowRight, KeyRound, Lock, ShieldCheck, Smartphone } from 'lucide-react';
import { DEMO_USERS } from '../data/initialData';
import { DemoUser } from '../types/iam';
import { generateTotpCode, getTotpRemainingSeconds } from '../utils/crypto';

interface LoginScreenProps {
  onLoginSuccess: (user: DemoUser) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const [step, setStep] = useState<'credentials' | 'totp'>('credentials');
  const [email, setEmail] = useState('roberto.almeida@vidanova.org.br');
  const [password, setPassword] = useState('VidaNova@2026');
  const [pendingUser, setPendingUser] = useState<DemoUser | null>(null);
  const [totpInput, setTotpInput] = useState('');
  const [expectedTotp, setExpectedTotp] = useState('------');
  const [secondsLeft, setSecondsLeft] = useState(30);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (step !== 'totp' || !pendingUser) {
      return;
    }

    let active = true;
    const refreshTotp = async () => {
      const now = Date.now();
      const code = await generateTotpCode(pendingUser.totpSecret, now);
      if (active) {
        setExpectedTotp(code);
        setSecondsLeft(getTotpRemainingSeconds(now));
      }
    };

    refreshTotp();
    const timer = window.setInterval(refreshTotp, 1000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [step, pendingUser]);

  const handleSelectDemoUser = (user: DemoUser) => {
    setEmail(user.email);
    setPassword(user.password);
    setError(null);
    setStep('credentials');
    setPendingUser(null);
    setTotpInput('');
  };

  const handleCredentialsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmedEmail = email.trim().toLowerCase();
    const matched = DEMO_USERS.find(
      (u) => u.email.toLowerCase() === trimmedEmail && u.password === password
    );

    if (!matched) {
      setError('E-mail ou senha inválidos. Selecione uma conta de demonstração ao lado.');
      return;
    }

    setPendingUser(matched);
    setTotpInput('');
    setStep('totp');
  };

  const handleTotpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingUser) return;
    setError(null);

    const sanitized = totpInput.replace(/\D/g, '');
    if (sanitized.length !== 6) {
      setError('Informe exatamente 6 dígitos numéricos do autenticador TOTP.');
      return;
    }

    const currentValidCode = await generateTotpCode(pendingUser.totpSecret, Date.now());
    if (sanitized !== currentValidCode) {
      setError('Código TOTP incorreto ou expirado. Verifique o token atual no autenticador.');
      return;
    }

    onLoginSuccess(pendingUser);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-5xl">
        <div className="mb-8 flex flex-col gap-1 border-b border-slate-200 pb-6">
          <p className="text-xs font-medium tracking-wide text-slate-500">
            Hospital Vida Nova · Protótipo Acadêmico (Dados 100% Fictícios)
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Gestão de Acessos de Terceiros
          </h1>
          <p className="text-sm text-slate-600">
            Controle de identidades terceirizadas, elevação JIT, recertificação contínua e trilha de auditoria SHA-256.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-stretch">
          {/* Painel de Autenticação */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-6">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="h-5 w-5 text-sky-800" />
                  <h2 className="text-base font-semibold text-slate-900">
                    {step === 'credentials'
                      ? 'Etapa 1 de 2 — Credenciais Corporativas'
                      : 'Etapa 2 de 2 — Verificação MFA (TOTP)'}
                  </h2>
                </div>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {step === 'credentials' ? '1 / 2' : '2 / 2'}
                </span>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-5 border border-red-200 bg-red-50 px-3.5 py-2.5 rounded-md text-xs text-red-800"
                >
                  {error}
                </div>
              )}

              {step === 'credentials' ? (
                <form onSubmit={handleCredentialsSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="login-email"
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                    >
                      E-mail institucional ou corporativo
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-800 focus:outline-none focus:ring-1 focus:ring-sky-800"
                      placeholder="nome@empresa.com.br"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                    >
                      Senha
                    </label>
                    <div className="relative">
                      <input
                        id="login-password"
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-800 focus:outline-none focus:ring-1 focus:ring-sky-800"
                        placeholder="••••••••"
                      />
                      <Lock className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-slate-400" />
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Continuar para MFA
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleTotpSubmit} className="space-y-5">
                  {pendingUser && (
                    <div className="border border-slate-200 bg-slate-50 rounded-md px-4 py-3 text-xs text-slate-700">
                      <div className="font-semibold text-slate-900">{pendingUser.name}</div>
                      <div className="mt-0.5 text-slate-500">
                        {pendingUser.role} · {pendingUser.email}
                      </div>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="totp-code"
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                    >
                      Código TOTP de 6 dígitos
                    </label>
                    <input
                      id="totp-code"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      autoFocus
                      required
                      value={totpInput}
                      onChange={(e) => setTotpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      className="w-full rounded-md border border-slate-300 bg-white px-3.5 py-3 text-center font-mono text-2xl font-semibold tracking-[0.35em] text-slate-900 tabular-nums focus:border-sky-800 focus:outline-none focus:ring-1 focus:ring-sky-800"
                      placeholder="000000"
                    />
                  </div>

                  {/* Simulador TOTP para validação acadêmica */}
                  <div className="border border-slate-200 rounded-md p-4 bg-slate-50">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
                        <Smartphone className="h-4 w-4 text-sky-800" />
                        <span>Autenticador TOTP (Simulador Acadêmico)</span>
                      </div>
                      <span className="font-mono text-xs text-slate-500 tabular-nums">
                        Expira em {secondsLeft}s
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-4 pt-1">
                      <div className="font-mono text-xl font-semibold tracking-[0.25em] text-sky-900 tabular-nums">
                        {expectedTotp}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setTotpInput(expectedTotp);
                          setError(null);
                        }}
                        className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Preencher código
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setStep('credentials');
                        setError(null);
                      }}
                      className="rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Voltar
                    </button>
                    <button
                      type="submit"
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-md bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <KeyRound className="h-4 w-4" />
                      Verificar MFA e Entrar
                    </button>
                  </div>
                </form>
              )}
            </div>

            <div className="mt-8 border-t border-slate-100 pt-4 text-xs text-slate-500">
              Política de Segurança: contas individuais obrigatórias e autenticação multifator TOTP para todos os perfis.
            </div>
          </div>

          {/* Diretório de Perfis de Demonstração */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="border-b border-slate-100 pb-4 mb-4">
                <h2 className="text-base font-semibold text-slate-900">
                  Perfis Fictícios para Demonstração
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Clique em qualquer usuário abaixo para preencher as credenciais e testar as permissões de cada etapa do fluxo.
                </p>
              </div>

              <div className="divide-y divide-slate-100">
                {DEMO_USERS.map((user) => {
                  const isSelected = email.toLowerCase() === user.email.toLowerCase();
                  return (
                    <button
                      key={user.id}
                      type="button"
                      onClick={() => handleSelectDemoUser(user)}
                      className={`w-full text-left py-3 px-3 rounded-md transition-colors cursor-pointer flex items-center justify-between gap-4 ${
                        isSelected ? 'bg-sky-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-sm font-medium text-slate-900 truncate">
                          <span>{user.name}</span>
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500 truncate">
                          <span className="font-medium text-slate-700">{user.role}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{user.departmentOrCompany}</span>
                        </div>
                        <div className="mt-0.5 font-mono text-xs text-slate-500 truncate">
                          {user.email}
                        </div>
                      </div>
                      <span className="text-xs font-medium text-sky-800 whitespace-nowrap shrink-0">
                        Selecionar
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-4 text-xs text-slate-500 flex items-center justify-between gap-4">
              <span>Senha padrão do protótipo:</span>
              <span className="font-mono font-medium text-slate-700">VidaNova@2026</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
