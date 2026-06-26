import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';

export function AuthCallbackPage() {
  const navigate = useNavigate();

  useEffect(() => {
    // If we already have the token in localStorage, skip parsing and go to /chat (fixes React 18 StrictMode double-run issue)
    if (localStorage.getItem('careerpilot-access-token')) {
      console.log('[AuthCallback] Token already exists in localStorage. Navigating to /chat');
      navigate('/chat');
      return;
    }

    // Try to extract token from hash first (e.g. #token=...), then search query (e.g. ?token=...)
    const hash = window.location.hash;
    const search = window.location.search;
    let token: string | null = null;

    console.log('[AuthCallback] Full URL:', window.location.href);
    console.log('[AuthCallback] Hash fragment:', hash);
    console.log('[AuthCallback] Search query:', search);

    const hashMatch = hash.match(/token=([^&]+)/);
    if (hashMatch && hashMatch[1]) {
      token = hashMatch[1];
    } else {
      const urlParams = new URLSearchParams(search);
      token = urlParams.get('token');
    }

    console.log('[AuthCallback] Extracted Token:', token ? `${token.substring(0, 15)}...` : 'null');

    if (token) {
      localStorage.setItem('careerpilot-access-token', token);
      console.log('[AuthCallback] Token set in localStorage. Navigating to /chat');
      
      // Clean up hash and search in the URL bar
      window.history.replaceState(null, '', window.location.pathname);
      
      navigate('/chat');
    } else {
      console.warn('[AuthCallback] No token found. Redirecting to /auth');
      // If no token was found, redirect back to authentication
      navigate('/auth');
    }
  }, [navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface text-white">
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
        <p className="text-sm font-medium text-white/60">Completing sign in...</p>
      </div>
    </div>
  );
}
