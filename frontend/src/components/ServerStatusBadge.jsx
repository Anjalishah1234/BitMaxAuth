import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { RefreshCw, Wifi, WifiOff } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const ServerStatusBadge = ({ compact = false }) => {
  const [status, setStatus] = useState('checking'); // 'checking' | 'online' | 'offline'
  const [latency, setLatency] = useState(null);
  const [serverMsg, setServerMsg] = useState('');

  const pingServer = useCallback(async () => {
    setStatus('checking');
    const start = performance.now();
    try {
      const res = await axios.get(`${API_URL}/health`, { timeout: 8000 });
      const elapsed = Math.max(1, Math.round(performance.now() - start));
      setLatency(elapsed);
      setServerMsg(res.data?.message || 'Service healthy');
      setStatus('online');
    } catch {
      setLatency(null);
      setServerMsg('Server may be waking up (cold start)');
      setStatus('offline');
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      pingServer();
    }, 0);
    return () => clearTimeout(timer);
  }, [pingServer]);

  const badgeStyle =
    status === 'online'
      ? 'border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/90 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
      : status === 'offline'
      ? 'border-rose-200 dark:border-rose-800/80 bg-rose-50/90 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
      : 'border-amber-200 dark:border-amber-800/80 bg-amber-50/90 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300';

  return (
    <button
      type="button"
      onClick={pingServer}
      title={`${serverMsg || 'API Status'} — Click to re-check`}
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-medium backdrop-blur-md shadow-xs transition-all hover:scale-[1.02] active:scale-95 cursor-pointer ${badgeStyle}`}
    >
      <span className="relative flex h-2 w-2">
        {status === 'online' && (
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
        )}
        <span
          className={`relative inline-flex rounded-full h-2 w-2 ${
            status === 'online'
              ? 'bg-emerald-500'
              : status === 'offline'
              ? 'bg-rose-500'
              : 'bg-amber-500'
          }`}
        />
      </span>

      {status === 'checking' ? (
        <>
          <RefreshCw className="w-3 h-3 animate-spin" />
          <span>{compact ? 'Checking' : 'Connecting API...'}</span>
        </>
      ) : status === 'online' ? (
        <>
          <Wifi className="w-3 h-3" />
          <span>{compact ? 'Online' : 'API Online'}</span>
          {latency !== null && (
            <span className="opacity-75 font-mono text-[11px]">{latency}ms</span>
          )}
        </>
      ) : (
        <>
          <WifiOff className="w-3 h-3" />
          <span>{compact ? 'Retry' : 'API Waking • Retry'}</span>
        </>
      )}
    </button>
  );
};

export default ServerStatusBadge;
