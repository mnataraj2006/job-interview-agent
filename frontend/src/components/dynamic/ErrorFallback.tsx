import { motion } from 'framer-motion';
import { AlertCircle } from 'lucide-react';

interface ErrorFallbackProps {
  componentName?: string;
  error?: string;
}

export function ErrorFallback({ componentName, error }: ErrorFallbackProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex items-center gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3"
    >
      <AlertCircle className="h-4 w-4 flex-shrink-0 text-rose-400" />
      <div className="text-sm">
        <p className="font-medium text-rose-300">
          {componentName ? `Unknown component: "${componentName}"` : 'Component error'}
        </p>
        {error && <p className="mt-0.5 text-rose-400/70">{error}</p>}
      </div>
    </motion.div>
  );
}
