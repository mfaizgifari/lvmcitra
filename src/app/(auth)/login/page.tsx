'use client';

import { useActionState } from 'react';
import { login } from './actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function LoginPage() {
  const [state, formAction, isPending] = useActionState(login, null);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#001B3A] via-[#002B54] to-[#001021] px-4 relative overflow-hidden">
      {/* Background decoration with Mandiri signature glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-[500px] h-[500px] rounded-full bg-[#FFB700]/5 blur-3xl animate-pulse-glow" style={{ animationDelay: '0s' }} />
        <div className="absolute top-1/2 left-1/3 w-[400px] h-[400px] rounded-full bg-[#67B2E8]/8 blur-3xl animate-pulse-glow" style={{ animationDelay: '2s' }} />
        <div className="absolute -bottom-40 -left-40 w-[600px] h-[600px] rounded-full bg-[#003D79]/20 blur-3xl animate-pulse-glow" style={{ animationDelay: '1s' }} />
      </div>

      <Card className="w-full max-w-md relative z-10 shadow-2xl border-0 bg-white/80 backdrop-blur-md border-white/20 animate-fade-in-up">
        <CardHeader className="text-center space-y-4 pb-2">
          {/* Logo container with LMAP brand */}
          <div className="mx-auto w-56 h-auto flex items-center justify-center animate-float">
            <img src="/logo.png?v=2" alt="LMAP Logo" className="w-full h-auto object-contain" />
          </div>
          <div>
            <CardDescription className="text-slate-500 mt-1">
              Monitoring Akuisisi Livin&apos; Merchant &bull; Citra Raya
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          <form action={formAction} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-slate-700 font-medium text-sm">
                Email Korporat
              </Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="staff@bankmandiri.co.id"
                required
                className="h-11 bg-white/50 border-slate-200 focus:border-[#003D79] focus:ring-[#003D79]/20 transition-all rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-slate-700 font-medium text-sm">
                Kata Sandi
              </Label>
              <Input
                id="password"
                name="password"
                type="password"
                placeholder="Masukkan kata sandi"
                required
                minLength={6}
                className="h-11 bg-white/50 border-slate-200 focus:border-[#003D79] focus:ring-[#003D79]/20 transition-all rounded-xl"
              />
            </div>

            {state?.error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2 animate-shake">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                {state.error}
              </div>
            )}

            <Button
              type="submit"
              disabled={isPending}
              className="w-full h-11 bg-gradient-to-r from-[#003D79] to-[#00529C] hover:from-[#002B54] hover:to-[#003D79] text-white font-semibold shadow-lg shadow-[#003D79]/20 transition-all duration-300 hover:scale-[1.01] active:scale-[0.99] rounded-xl cursor-pointer"
            >
              {isPending ? (
                <span className="flex items-center gap-2 justify-center">
                  <svg className="animate-spin w-4 h-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Memverifikasi...
                </span>
              ) : (
                'Masuk ke Dashboard'
              )}
            </Button>
          </form>

          <p className="text-xs text-center text-slate-400 mt-6 font-medium">
            Cabang Citra Raya &bull; Bank Mandiri Group
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
