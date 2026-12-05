import React, { useState } from 'react';
import { Compass, KeyRound, Lock, LogIn, Mail, ShieldAlert } from 'lucide-react';
import { loginWithEmail, loginWithGoogle, logoutUser } from '../lib/firebase';

interface LoginScreenProps {
  signedInEmail?: string | null;
  accessDeniedReason?: string | null;
  initialInviteToken?: string;
  onRetryWithInvite: (token: string) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  signedInEmail,
  accessDeniedReason,
  initialInviteToken = '',
  onRetryWithInvite,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [inviteToken, setInviteToken] = useState(initialInviteToken);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogle = async () => {
    setError(null);
    setLoading(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google girişi başarısız.');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await loginWithEmail(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'E-posta/şifre girişi başarısız.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="kanbo-shell flex min-h-screen items-center justify-center p-4">
      <div className="kanbo-canvas w-full max-w-[440px] rounded-[26px] p-7 sm:p-8">
        {/* Brand */}
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#17181E] text-white shadow-sm">
            <Compass className="h-6 w-6 text-[#FF5500]" />
          </div>
          <div>
            <div className="font-display text-[21px] leading-tight font-bold tracking-tight">
              ROTA<span className="text-[#FF5500]">+</span> Workspace
            </div>
            <div className="text-[12px] text-[#7C7E8C]">
              Canlı Firebase · rotaplus-cd84d
            </div>
          </div>
        </div>

        {signedInEmail ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-[13px] text-rose-800">
              <div className="mb-1 flex items-center gap-2 font-bold">
                <ShieldAlert className="h-4 w-4" />
                Erişim Yetkisi Gerekli
              </div>
              <p className="leading-relaxed">
                <strong>{signedInEmail}</strong> hesabı ile giriş yapıldı.{' '}
                {accessDeniedReason || 'Bu hesap için çalışma alanı izni bulunamadı.'}
              </p>
            </div>

            <div className="space-y-2">
              <label className="block text-[12px] font-bold text-[#525464]">
                Davet Kodunuz Varsa Girin
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <KeyRound className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#9497A6]" />
                  <input
                    value={inviteToken}
                    onChange={(e) => setInviteToken(e.target.value)}
                    placeholder="rt_inv_..."
                    className="w-full rounded-xl border border-[#E6E7EE] bg-[#FAFAFC] py-2.5 pr-3 pl-9 text-[13px] outline-none focus:border-[#6E56CF]"
                  />
                </div>
                <button
                  onClick={() => onRetryWithInvite(inviteToken)}
                  className="rounded-xl bg-[#6E56CF] px-4 py-2 text-[12.5px] font-bold text-white hover:bg-[#5E47BF]"
                >
                  Doğrula
                </button>
              </div>
            </div>

            <button
              onClick={() => logoutUser()}
              className="w-full rounded-full border border-[#E6E7EE] py-2.5 text-[13px] font-semibold text-[#525464] hover:bg-[#F7F7FA]"
            >
              Farklı hesapla giriş yap
            </button>
          </div>
        ) : (
          <>
            <h1 className="font-display mb-1 text-[22px] font-bold">
              Çalışma alanına giriş yap
            </h1>
            <p className="mb-5 text-[13px] text-[#686B78]">
              Tüm görevler, hatalar, toplantılar ve denetim kayıtları gerçek ROTA+ Firestore
              veritabanıyla canlı senkronize edilir.
            </p>

            {error && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12.5px] font-medium text-rose-700">
                {error}
              </div>
            )}

            <button
              onClick={handleGoogle}
              disabled={loading}
              className="mb-4 flex w-full items-center justify-center gap-2.5 rounded-full bg-[#17181E] py-3 text-[13.5px] font-semibold text-white shadow-sm transition hover:bg-[#2B2D38] disabled:opacity-50"
            >
              <LogIn className="h-4 w-4 text-[#FF5500]" />
              {loading ? 'Bağlanıyor...' : 'Google ile Giriş Yap (ROTA+ Hesabı)'}
            </button>

            <div className="my-4 flex items-center gap-3 text-[11px] font-semibold text-[#9497A6]">
              <span className="h-px flex-1 bg-[#ECECF3]" />
              veya e-posta ile
              <span className="h-px flex-1 bg-[#ECECF3]" />
            </div>

            <form onSubmit={handleEmailLogin} className="space-y-3">
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9497A6]" />
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="E-posta adresiniz"
                  className="w-full rounded-xl border border-[#E6E7EE] bg-[#FAFAFC] py-2.5 pr-3.5 pl-10 text-[13px] outline-none focus:border-[#6E56CF]"
                />
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9497A6]" />
                <input
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Şifreniz"
                  className="w-full rounded-xl border border-[#E6E7EE] bg-[#FAFAFC] py-2.5 pr-3.5 pl-10 text-[13px] outline-none focus:border-[#6E56CF]"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-[#6E56CF] py-2.5 text-[13px] font-bold text-white transition hover:bg-[#5E47BF] disabled:opacity-50"
              >
                Giriş Yap
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
