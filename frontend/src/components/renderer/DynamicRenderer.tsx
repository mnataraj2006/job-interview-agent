import { motion, AnimatePresence, Variants } from 'framer-motion';
import { UiBlock, AiResponse } from '@/types/ai.types';
import { renderUiBlock } from '@/registry/componentRegistry';

interface DynamicRendererProps {
  response: AiResponse;
  messageId?: string;
}

const containerVariants: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants: Variants = {
  hidden:  { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

/**
 * DynamicRenderer
 * Takes a validated AiResponse and renders all UI blocks with staggered
 * Framer Motion animations. Each block is independently error-bounded.
 */
export function DynamicRenderer({ response, messageId }: DynamicRendererProps) {
  const { ui } = response;

  if (!ui || ui.length === 0) return null;

  // Filter out action blocks — they are invisible and handled separately
  const visibleBlocks = ui.filter(b => b.component !== 'action') as UiBlock[];
  const actionBlocks  = ui.filter(b => b.component === 'action') as UiBlock[];

  return (
    <>
      {/* Process invisible action blocks */}
      {actionBlocks.map((block, i) => renderUiBlock(block, i))}

      {/* Render visible UI blocks with stagger animation */}
      <AnimatePresence>
        <motion.div
          key={messageId}
          className="mt-3 space-y-3"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {visibleBlocks.map((block, i) => (
            <motion.div key={`${block.component}-${i}`} variants={itemVariants}>
              {renderUiBlock(block, i)}
            </motion.div>
          ))}
        </motion.div>
      </AnimatePresence>
    </>
  );
}
