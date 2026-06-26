import React, { ComponentType } from 'react';
import { ComponentName, ALLOWED_COMPONENTS, UiBlock } from '@/types/ai.types';
import { DashboardCard } from '@/components/dynamic/DashboardCard';
import { ReadinessScore } from '@/components/dynamic/ReadinessScore';
import { TopicChecklist } from '@/components/dynamic/TopicChecklist';
import { FeedbackCard } from '@/components/dynamic/FeedbackCard';
import { InterviewQuestionCard } from '@/components/dynamic/InterviewQuestionCard';
import { InterviewSummary } from '@/components/dynamic/InterviewSummary';
import { SkillGapCard } from '@/components/dynamic/SkillGapCard';
import { RoadmapCard } from '@/components/dynamic/RoadmapCard';
import { ActionHandler } from '@/components/dynamic/ActionHandler';
import { ErrorFallback } from '@/components/dynamic/ErrorFallback';

// ─── Component Registry ────────────────────────────────────────────────────────
// SECURITY: Only whitelisted components are registered.
// Resolving an unknown name returns ErrorFallback, never executes arbitrary code.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyComponent = ComponentType<{ data: any }>;

const REGISTRY: Record<ComponentName, AnyComponent> = {
  dashboardCard:         DashboardCard,
  readinessScore:        ReadinessScore,
  topicChecklist:        TopicChecklist,
  feedbackCard:          FeedbackCard,
  interviewQuestionCard: InterviewQuestionCard,
  interviewSummary:      InterviewSummary,
  skillGapCard:          SkillGapCard,
  roadmapCard:           RoadmapCard,
  action:                ActionHandler,
};

// ─── Lookup helpers ────────────────────────────────────────────────────────────

/** Returns the React component for a given component name, or null if unknown. */
export function resolveComponent(name: string): AnyComponent | null {
  // Belt-and-suspenders: verify against ALLOWED_COMPONENTS whitelist
  if (!(ALLOWED_COMPONENTS as readonly string[]).includes(name)) {
    return null;
  }
  return REGISTRY[name as ComponentName] ?? null;
}

/** Renders a single UiBlock using the registry with an error boundary. */
export function renderUiBlock(block: UiBlock, index: number): React.ReactElement {
  const Component = resolveComponent(block.component);

  if (!Component) {
    return (
      <ErrorFallback
        key={`unknown-${index}`}
        componentName={block.component}
      />
    );
  }

  return (
    <SafeComponentWrapper key={`${block.component}-${index}`} componentName={block.component}>
      <Component data={block.data} />
    </SafeComponentWrapper>
  );
}

// ─── Error Boundary ────────────────────────────────────────────────────────────
interface SafeWrapperState { hasError: boolean; error?: string; }

class SafeComponentWrapper extends React.Component<
  { children: React.ReactNode; componentName: string },
  SafeWrapperState
> {
  constructor(props: { children: React.ReactNode; componentName: string }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): SafeWrapperState {
    return { hasError: true, error: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <ErrorFallback
          componentName={this.props.componentName}
          error={this.state.error}
        />
      );
    }
    return this.props.children;
  }
}

export { REGISTRY };
