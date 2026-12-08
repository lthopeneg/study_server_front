import type { CSSProperties } from 'react';
import { topicById, type LearningTopic } from '../../../data/learning';
import HighlightCode from './HighlightCode';

type Props = {
  topic: LearningTopic;
  page: 1 | 2;
  isCompleted: boolean;
  onSelectTopic: (topic: LearningTopic) => void;
};

const LearningTheoryView = ({ topic, page, isCompleted, onSelectTopic }: Props) => {
  const { theory } = topic;
  const relatedTopics = topic.relatedIds
    .map((id) => topicById.get(id))
    .filter((item): item is LearningTopic => Boolean(item));

  if (page === 1) {
    return (
      <div
        className="slide-deck slide-deck--concept"
        style={{ '--topic-accent': topic.accent } as CSSProperties}
      >
        <header className="slide-hero">
          <div className="slide-hero__left">
            <div className="slide-hero__meta">
              <span className="slide-pill slide-pill--track">
                {topic.track === 'owasp' ? 'OWASP TOP 10 : 2025' : `보안약점 · ${topic.category}`}
              </span>
              {topic.cwe && <span className="slide-pill slide-pill--cwe">{topic.cwe}</span>}
              {isCompleted && <span className="slide-pill slide-pill--done">✓ 실습 완료</span>}
            </div>
            <h2>
              <span className="slide-hero__code">{topic.code}</span>
              {topic.title}
            </h2>
            <p className="slide-hero__overview">{theory.overview}</p>
          </div>
          <div className="slide-hero__impact">
            <span>발생 시 보안 영향</span>
            <p>{theory.impact}</p>
          </div>
        </header>

        <section className="slide-card slide-card--flow" aria-labelledby="slide-flow-title">
          <div className="slide-card__head">
            <span className="slide-card__eyebrow">ATTACK FLOW</span>
            <h3 id="slide-flow-title">취약점 발생 3단계 흐름</h3>
          </div>
          <div className="theory-flow">
            <div className="theory-flow__step theory-flow__step--source">
              <span>01 · 외부 입력 (Source)</span>
              <p>{theory.flow.source}</p>
            </div>
            <div className="theory-flow__arrow" aria-hidden="true">→</div>
            <div className="theory-flow__step theory-flow__step--failure">
              <span>02 · 검증 누락 (Failure)</span>
              <p>{theory.flow.failure}</p>
            </div>
            <div className="theory-flow__arrow" aria-hidden="true">→</div>
            <div className="theory-flow__step theory-flow__step--sink">
              <span>03 · 위험 실행 (Sink)</span>
              <p>{theory.flow.sink}</p>
            </div>
          </div>
        </section>

        <div className="slide-bottom-split">
          <section className="slide-card slide-card--scroll" aria-labelledby="slide-check-title">
            <div className="slide-card__head">
              <span className="slide-card__eyebrow">CHECKLIST &amp; RESIDUAL RISK</span>
              <h3 id="slide-check-title">개발·검수 핵심 체크리스트</h3>
            </div>
            <ul className="theory-checklist">
              {theory.checklist.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <div className="theory-residual">
              <strong>남은 위험 및 적용 범위</strong>
              <p>{theory.residualRisk}</p>
            </div>
          </section>

          <section className="slide-card slide-card--scroll" aria-labelledby="slide-rel-title">
            <div className="slide-card__head">
              <span className="slide-card__eyebrow">CROSS REFERENCE</span>
              <h3 id="slide-rel-title">연관 OWASP · 보안약점</h3>
            </div>
            <div className="theory-related-list">
              {relatedTopics.map((rel) => (
                <button
                  className="theory-related-chip"
                  key={rel.id}
                  onClick={() => onSelectTopic(rel)}
                  type="button"
                >
                  <span className="theory-related-chip__code">
                    {rel.track === 'owasp' ? rel.code : `#${rel.code}`}
                  </span>
                  <span className="theory-related-chip__body">
                    <strong>{rel.title}</strong>
                    <small>{rel.category}</small>
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    );
  }

  return (
    <div
      className="slide-deck slide-deck--code"
      style={{ '--topic-accent': topic.accent } as CSSProperties}
    >
      <div className="slide-strip">
        <div>
          <span className="slide-card__eyebrow">PAGE 2 · BEFORE vs AFTER CODE</span>
          <h3>취약한 구현과 권장 방어 패턴 비교</h3>
        </div>
        <p className="slide-strip__hint">
          노란색 하이라이트는 <strong>취약 지점</strong>, 초록색 하이라이트는 <strong>핵심 방어 코드</strong>입니다.
        </p>
      </div>

      <div className="slide-code-split">
        <section className="slide-code-pane">
          <div className="theory-code-tag theory-code-tag--vuln">
            BEFORE · 취약한 구현 ({theory.vulnerableCode.filename})
          </div>
          <div className="slide-code-pane__body">
            <HighlightCode
              code={theory.vulnerableCode.code}
              highlight={theory.vulnerableCode.highlight}
              label={theory.vulnerableCode.filename}
              language={theory.vulnerableCode.language}
              tone="vuln"
            />
          </div>
          <div className="slide-code-note slide-code-note--vuln">
            <strong>문제 지점:</strong> {theory.flow.failure} → {theory.flow.sink}
          </div>
        </section>

        <section className="slide-code-pane">
          <div className="theory-code-tag theory-code-tag--safe">
            AFTER · 권장 방어 패턴 ({theory.secureCode.filename})
          </div>
          <div className="slide-code-pane__body">
            <HighlightCode
              code={theory.secureCode.code}
              highlight={theory.secureCode.highlight}
              label={theory.secureCode.filename}
              language={theory.secureCode.language}
              tone="safe"
            />
          </div>
          <div className="slide-code-note slide-code-note--safe">
            <strong>방어 핵심:</strong> {topic.lab.step3.patchSummary}
          </div>
        </section>
      </div>
    </div>
  );
};

export default LearningTheoryView;
