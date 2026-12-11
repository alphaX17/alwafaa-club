import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { postAction, verifyAdminToken } from '../api/client';
import { useToast } from '../context/ToastContext';

export const ADMIN_SESSION_KEY = 'nadi_admin_session';
export const ADMIN_TOKEN_KEY = 'nadi_admin_token';
export const ADMIN_LOANS_CACHE_KEY = 'nadi_loans_cache';
export const ADMIN_ACTIVITIES_CACHE_KEY = 'nadi_admin_activities_cache';

export function getAdminSession() {
  try {
    const adminName = sessionStorage.getItem(ADMIN_SESSION_KEY) || '';
    const token = sessionStorage.getItem(ADMIN_TOKEN_KEY) || '';
    if (!adminName || !token) return null;
    return { adminName, token };
  } catch {
    return null;
  }
}

export function setAdminSession(adminName, token) {
  try {
    sessionStorage.setItem(ADMIN_SESSION_KEY, adminName || 'مشرف معتمد');
    if (token) {
      sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
    }
  } catch {}
}

export function clearAdminSession() {
  try {
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
    sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    sessionStorage.removeItem(ADMIN_LOANS_CACHE_KEY);
    sessionStorage.removeItem(ADMIN_ACTIVITIES_CACHE_KEY);
    localStorage.removeItem(ADMIN_LOANS_CACHE_KEY);
    localStorage.removeItem('nadi_activities_cache');
  } catch {}
}

export async function logoutAdminSession() {
  let token = '';
  try {
    token = sessionStorage.getItem(ADMIN_TOKEN_KEY) || '';
  } catch {}
  clearAdminSession();
  if (token) {
    try {
      await postAction({ action: 'admin_logout', adminToken: token });
    } catch {}
  }
}

/**
 * Auth guard hook for protected admin subpages.
 * Redirects immediately to /admin if missing session, and verifies token with backend.
 */
export function useAdminGuard() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [session, setSession] = useState(getAdminSession);
  const [verified, setVerified] = useState(false);

  const handleUnauthorized = useCallback(
    (msg = 'جلسة العمل غير مصرح بها أو منتهية، يرجى إعادة تسجيل الدخول.') => {
      logoutAdminSession();
      setSession(null);
      setVerified(false);
      showToast(msg, 'error');
      navigate('/admin', { replace: true });
    },
    [navigate, showToast]
  );

  useEffect(() => {
    const current = getAdminSession();
    if (!current) {
      clearAdminSession();
      setVerified(false);
      navigate('/admin', { replace: true });
      return undefined;
    }

    let active = true;
    verifyAdminToken(current.token).then((valid) => {
      if (!active) return;
      if (valid === true) {
        setVerified(true);
      } else if (valid === false) {
        handleUnauthorized('انتهت صلاحية جلسة العمل، يرجى تسجيل الدخول مجدداً.');
      } else {
        // Fail-closed on network/verification failure: never render protected admin UI unverified
        setVerified(false);
        showToast('تعذر التحقق من صلاحية الجلسة مع السيرفر، يرجى المحاولة لاحقاً.', 'error');
        navigate('/admin', { replace: true });
      }
    });

    return () => {
      active = false;
    };
  }, [navigate, handleUnauthorized]);

  return {
    isAuthenticated: Boolean(session) && verified,
    adminName: session?.adminName || '',
    token: session?.token || '',
    handleUnauthorized,
  };
}
