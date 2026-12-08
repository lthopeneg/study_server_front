import { owaspTopics } from './owaspTopics';
import { weaknessInputTopics } from './weaknessInputTopics';
import { weaknessOtherTopics } from './weaknessOtherTopics';
import { weaknessSecurityTopics } from './weaknessSecurityTopics';
import { WEAKNESS_CATEGORIES, type LearningTopic, type LearningTrackId } from './types';

export { WEAKNESS_CATEGORIES };
export type {
  CodeArtifact,
  DiagnosticOption,
  LearningLab,
  LearningPageMode,
  LearningTheory,
  LearningTopic,
  LearningTrackId,
  PayloadPreset,
  WeaknessCategoryId,
} from './types';

export const weaknessTopics: LearningTopic[] = [
  ...weaknessInputTopics,
  ...weaknessSecurityTopics,
  ...weaknessOtherTopics,
];

export { owaspTopics };

export const allLearningTopics: LearningTopic[] = [...owaspTopics, ...weaknessTopics];

export const topicById = new Map<string, LearningTopic>(
  allLearningTopics.map((topic) => [topic.id, topic]),
);

export const getTopicsByTrack = (track: LearningTrackId): LearningTopic[] =>
  track === 'owasp' ? owaspTopics : weaknessTopics;

export const findTopic = (track?: string, topicId?: string): LearningTopic => {
  if (topicId) {
    const exact = topicById.get(topicId);
    if (exact && (!track || exact.track === track)) return exact;
  }
  if (track === 'weakness') return weaknessTopics[0];
  return owaspTopics[0];
};
