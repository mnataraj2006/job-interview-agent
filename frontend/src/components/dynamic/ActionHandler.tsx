import { useEffect } from 'react';
import { ActionData } from '@/types/ai.types';
import { useCareerPilotStore } from '@/store/useCareerPilotStore';

interface ActionHandlerProps {
  data: ActionData;
}

/**
 * Invisible component that processes AI-triggered action blocks.
 * Dispatches to the Zustand store based on the action type.
 * Renders nothing in the UI.
 */
export function ActionHandler({ data }: ActionHandlerProps) {
  const { updateReadinessScore, completeTopic, setRoadmap } = useCareerPilotStore();

  useEffect(() => {
    switch (data.type) {
      case 'updateScore':
        if (typeof data.value === 'number') {
          updateReadinessScore(data.value);
        }
        break;

      case 'completeTopic':
        if (typeof data.value === 'string') {
          completeTopic(data.value);
        }
        break;

      case 'createRoadmap':
        if (data.payload && Array.isArray(data.payload.weeks)) {
          setRoadmap(data.payload.weeks as Parameters<typeof setRoadmap>[0]);
        }
        break;

      // Additional actions handled at component level (updateChecklist, etc.)
      default:
        break;
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.type, data.value]);

  return null; // Intentionally renders nothing
}
