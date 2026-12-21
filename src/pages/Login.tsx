import React, { useState, useEffect } from 'react';
import { Mail, Lock, Eye, EyeOff, Sun, Moon, ArrowRight, Sparkles, AlertCircle } from 'lucide-react';
import LegalDocumentModal, { LegalDocType } from '../components/LegalDocumentModal';
import { API_BASE_URL, clearAuthStorage, resolveBackendAssetUrl } from '../utils/api';

interface LoginProps {
  onLogin: () => void;
  darkMode: boolean;
  onToggleDark: () => void;
}

export default function Login({ onLogin, darkMode, onToggleDark }: LoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [logoLoadFailed, setLogoLoadFailed] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocType | null>(null);
  const [companyBranding, setCompanyBranding] = useState<{ companyName: string; logoUrl: string | null }>(() => {
    try {
      const raw = localStorage.getItem('nexora_company_branding');
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          companyName: parsed.companyName || 'SR WEBWORKS',
          logoUrl: resolveBackendAssetUrl(parsed.logoUrl),
        };
      }
    } catch { /* ignore */ }
    return { companyName: 'SR WEBWORKS', logoUrl: null };
  });

  // Always fetch fresh company branding so Login never gets stuck on a stale cached logo URL
  useEffect(() => {
    let active = true;
    fetch(`${API_BASE_URL}/settings/public/branding`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active || !json?.success || !json?.data) return;
        const resolved = {
          companyName: json.data.companyName || 'SR WEBWORKS',
          logoUrl: resolveBackendAssetUrl(json.data.logoUrl),
        };
        setLogoLoadFailed(false);
        setCompanyBranding(resolved);
        try {
          localStorage.setItem('nexora_company_branding', JSON.stringify(resolved));
        } catch { /* ignore */ }
      })
      .catch(() => { /* keep cached branding if backend temporarily unreachable */ });
    return () => { active = false; };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setErrorMsg('');

    const trimmedEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!trimmedEmail || !emailRegex.test(trimmedEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!password || password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email: trimmedEmail, password, rememberMe })
      });

      let data: any = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (response.ok && data?.success && data?.data?.accessToken) {
        clearAuthStorage();
        const storage = rememberMe ? localStorage : sessionStorage;
        storage.setItem('accessToken', data.data.accessToken);
        if (data.data.refreshToken) {
          storage.setItem('refreshToken', data.data.refreshToken);
        }
        if (data.data.user) {
          const rawAvatar = data.data.user.avatar || null;
          const avatarUrl = resolveBackendAssetUrl(rawAvatar);
          storage.setItem('user', JSON.stringify(data.data.user));
          storage.setItem('nexus_user_profile', JSON.stringify({
            firstName: data.data.user.firstName || 'User',
            lastName: data.data.user.lastName || '',
            email: data.data.user.email,
            phone: data.data.user.phone || '',
            role: data.data.user.role || 'Staff',
            timezone: data.data.user.timezone || 'Indian Standard Time (IST)',
            avatar: avatarUrl,
          }));
        }
        window.dispatchEvent(new Event('auth:login'));
        onLogin();
      } else {
        setErrorMsg(data?.message || 'Authentication failed. Please check your credentials.');
      }
    } catch {
      setErrorMsg('Unable to reach authentication server. Please verify the backend is running.');
    } finally {
      setIsLoading(false);
    }
  };

  const showLogo = Boolean(companyBranding.logoUrl && !logoLoadFailed);

  return (
    <div
      className={`min-h-screen w-full relative flex items-center justify-center p-4 sm:p-6 overflow-hidden fade-in bg-[var(--bg-main)] text-[var(--text-primary)] ${darkMode ? 'dark' : ''}`}
      style={{
        backgroundImage: darkMode
          ? 'radial-gradient(circle at 15% 20%, rgba(85, 181, 141, 0.14), transparent 38%), radial-gradient(circle at 85% 80%, rgba(214, 180, 111, 0.1), transparent 40%), linear-gradient(rgba(185, 200, 191, 0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(185, 200, 191, 0.04) 1px, transparent 1px)'
          : 'radial-gradient(circle at 15% 20%, rgba(23, 76, 60, 0.08), transparent 42%), radial-gradient(circle at 85% 80%, rgba(214, 168, 95, 0.13), transparent 42%), linear-gradient(rgba(23, 76, 60, 0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(23, 76, 60, 0.035) 1px, transparent 1px)',
        backgroundSize: '100% 100%, 100% 100%, 44px 44px, 44px 44px'
      }}
    >
      {/* Theme Toggle */}
      <button
        type="button"
        onClick={onToggleDark}
        aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        className="fixed top-5 right-5 z-20 inline-flex items-center gap-2 px-3.5 py-2 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)] text-xs font-semibold shadow-[var(--shadow-sm)] hover:border-[var(--color-primary)] transition-all cursor-pointer"
      >
        {darkMode ? <Sun className="w-4 h-4 text-[var(--color-highlight)]" /> : <Moon className="w-4 h-4 text-[var(--color-primary)]" />}
        <span className="hidden sm:inline">{darkMode ? 'Light' : 'Dark'}</span>
      </button>

      {/* Main Enterprise Auth Card */}
      <div className="relative z-10 w-full max-w-[480px] rounded-3xl border border-[var(--border-color)] bg-[var(--bg-card)] shadow-[var(--shadow-lg)] overflow-hidden">
        {/* Sign In Form (Sign-In Only — No Public Registration) */}
        <div className="p-6 sm:p-10 flex flex-col justify-center bg-[var(--bg-card)]">
          <div className="flex items-center gap-3.5 mb-7">
            <div className={`w-12 h-12 rounded-2xl ${showLogo ? 'bg-[var(--bg-elevated)] border border-[var(--border-color)] p-1' : 'bg-gradient-premium'} flex items-center justify-center shadow-[var(--shadow-sm)] shrink-0 overflow-hidden`}>
              {showLogo ? (
                <img
                  src={companyBranding.logoUrl!}
                  alt={companyBranding.companyName}
                  className="w-full h-full object-contain"
                  onError={() => setLogoLoadFailed(true)}
                />
              ) : (
                <Sparkles className="w-5 h-5" />
              )}
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--color-highlight)]">
                {companyBranding.companyName || 'SR WEBWORKS'}
              </div>
              <h1 className="text-2xl sm:text-[26px] font-extrabold text-[var(--text-primary)] tracking-tight m-0">
                Welcome Back
              </h1>
            </div>
          </div>

          <p className="text-sm text-[var(--text-secondary)] mb-6 -mt-4">
            Sign in with your authorized workspace credentials to access the enterprise BMS portal.
          </p>

          {errorMsg && (
            <div
              className="mb-5 px-4 py-3 rounded-xl border text-xs sm:text-sm font-medium flex items-center gap-2.5"
              style={{
                background: 'rgba(217, 87, 87, 0.1)',
                borderColor: 'rgba(217, 87, 87, 0.32)',
                color: 'var(--color-danger)'
              }}
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                Email Address <span className="text-[var(--color-danger)]">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[var(--text-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  autoComplete="email"
                  required
                  className="w-full h-12 pl-10 pr-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                Password <span className="text-[var(--color-danger)]">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[var(--text-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  className="w-full h-12 pl-10 pr-11 rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] bg-transparent border-none p-0 cursor-pointer flex items-center"
                >
                  {showPassword ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer text-xs sm:text-sm text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded cursor-pointer"
                />
                <span>Remember me</span>
              </label>
              <a
                href="#forgot"
                onClick={(e) => {
                  e.preventDefault();
                  setErrorMsg('Contact your Super Admin to reset your account password.');
                }}
                className="text-xs sm:text-sm font-semibold text-[var(--color-primary)] hover:underline no-underline"
              >
                Forgot Password?
              </a>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="crm-btn-primary w-full h-12 flex items-center justify-center gap-2 text-sm sm:text-base mt-2 disabled:opacity-60 cursor-pointer"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>Sign In to Workspace</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="flex justify-center gap-4 mt-6 pt-5 border-t border-[var(--border-color)] text-[11px] text-[var(--text-tertiary)]">
            <button
              type="button"
              onClick={() => setLegalDoc('privacy')}
              className="bg-transparent border-none p-0 text-[11px] text-[var(--text-tertiary)] hover:text-[var(--color-primary)] hover:underline cursor-pointer transition-colors"
            >
              Privacy Policy
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={() => setLegalDoc('terms')}
              className="bg-transparent border-none p-0 text-[11px] text-[var(--text-tertiary)] hover:text-[var(--color-primary)] hover:underline cursor-pointer transition-colors"
            >
              Terms &amp; Conditions
            </button>
          </div>
        </div>
      </div>

      <LegalDocumentModal
        docType={legalDoc}
        companyName={companyBranding.companyName}
        onClose={() => setLegalDoc(null)}
        onSwitchDoc={setLegalDoc}
      />
    </div>
  );
}
