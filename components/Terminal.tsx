import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LogEntry } from '../types.ts';

interface TerminalProps {
  logs: LogEntry[];
  isLoading?: boolean;
}

const Terminal: React.FC<TerminalProps> = ({ logs, isLoading }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  const getLevelColor = (level: LogEntry['level']) => {
    switch (level) {
      case 'success': return 'text-emerald-400';
      case 'error': return 'text-rose-400';
      case 'warn': return 'text-amber-400';
      default: return 'text-slate-300';
    }
  };

  return (
    <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-950 shadow-2xl">
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/50 px-4 py-2">
        <div className="flex gap-2">
          <div className="h-3 w-3 rounded-full bg-rose-500/80" />
          <div className="h-3 w-3 rounded-full bg-amber-500/80" />
          <div className="h-3 w-3 rounded-full bg-emerald-500/80" />
        </div>
        <div className="text-xs font-medium uppercase tracking-widest text-slate-500 mono">
          Live Build Logs
        </div>
        <div className="flex h-4 w-4">
           {isLoading && (
              <div className="h-full w-full animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
           )}
        </div>
      </div>
      
      <div 
        ref={scrollRef}
        className="h-80 overflow-y-auto p-4 mono text-sm leading-relaxed scroll-smooth"
      >
        <AnimatePresence initial={false}>
          {logs.length === 0 && !isLoading && (
            <div className="flex h-full items-center justify-center text-slate-600 italic">
              Aguardando início do processo...
            </div>
          )}
          {logs.map((log, index) => (
            <motion.div
              key={`${log.timestamp}-${index}`}
              initial={{ opacity: 0, x: -5 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.2 }}
              className="mb-1 flex gap-3"
            >
              <span className="shrink-0 text-slate-600">
                [{new Date(log.timestamp).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}]
              </span>
              <span className={getLevelColor(log.level)}>
                {log.level === 'error' ? '✖' : log.level === 'success' ? '✔' : '❯'} {log.message}
              </span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default Terminal;