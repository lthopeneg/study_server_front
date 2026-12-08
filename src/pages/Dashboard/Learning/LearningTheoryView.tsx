import type { CSSProperties } from 'react';
import { topicById, type LearningTopic } from '../../../data/learning';
import HighlightCode from './HighlightCode';

type Props = {
  topic: LearningTopic;
  isCompleted: boolean;
  onStartLab: () => void;
  onSelectTopic: (topic: LearningTopic) => void;
};

const LearningTheoryView = ({ topic, isCompleted, onStartLab, onSelectTopic }: Props) => {
  const { theory } = topic;
  const relatedTopics = topic.relatedIds
    .map((id) => topicById.get(id))
    .filter((item): item is LearningTopic => Boolean(item));

  return (
    <div
      className="studio-scroll"
      style={{ '--topic-accent': topic.accent } as CSSProperties}
    >
      <div className="theory-container">
        <header className="theory-hero">
          <div className="theory-hero__meta">
            <span className="theory-hero__badge">
              {topic.track === 'owasp' ? 'OWASP TOP 10 : 2025' : `보안약점 · ${topic.category}`}
            </span>
            {topic.cwe && <span className="theory-hero__cwe">{topic.cwe}</span>}
            {isCompleted && <span className="theory-hero__done">✓ 미니 실습 완료</span>}
          </div>
          <h2>
            <span className="theory-hero__code">{topic.code}</span>
            {topic.title}
          </h2>
          <p className="theory-hero__subtitle">{topic.subtitle}</p>
          <p className="theory-hero__overview">{theory.overview}</p>
          <div className="theory-hero__impact">
            <strong>발생 시 보안 영향</strong>
            <span>{theory.impact}</span>
          </div>
        </header>

        <section className="theory-card" aria-labelledby="theory-flow-heading">
          <div className="theory-card__head">
            <span className="theory-card__eyebrow">ATTACK &amp; DEFENSE FLOW</span>
            <h3 id="theory-flow-heading">취약점 발생 3단계 흐름</h3>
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

        <section className="theory-card" aria-labelledby="theory-code-heading">
          <div className="theory-card__head">
            <span className="theory-card__eyebrow">BEFORE vs AFTER CODE</span>
            <h3 id="theory-code-heading">취약 코드와 안전 코드 핵심 비교</h3>
          </div>
          <div className="theory-code-grid">
            <div className="theory-code-col">
              <div className="theory-code-tag theory-code-tag--vuln">BEFORE · 취약한 구현</div>
              <HighlightCode
                code={theory.vulnerableCode.code}
                highlight={theory.vulnerableCode.highlight}
                label={theory.vulnerableCode.filename}
                language={theory.vulnerableCode.language}
                tone="vuln"
              />
            </div>
            <div className="theory-code-col">
              <div className="theory-code-tag theory-code-tag--safe">AFTER · 권장 방어 패턴</div>
              <HighlightCode
                code={theory.secureCode.code}
                highlight={theory.secureCode.highlight}
                label={theory.secureCode.filename}
                language={theory.secureCode.language}
                tone="safe"
              />
            </div>
          </div>
        </section>

        <div className="theory-bottom-grid">
          <section className="theory-card" aria-labelledby="theory-check-heading">
            <div className="theory-card__head">
              <span className="theory-card__eyebrow">PRACTICAL CHECKLIST</span>
              <h3 id="theory-check-heading">개발·검수 체크리스트</h3>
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

          {relatedTopics.length > 0 && (
            <section className="theory-card" aria-labelledby="theory-related-heading">
              <div className="theory-card__head">
                <span className="theory-card__eyebrow">CROSS REFERENCE</span>
                <h3 id="theory-related-heading">함께 보면 좋은 연관 항목</h3>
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
          )}
        </div>

        <section className="theory-cta">
          <div>
            <span>STEP 2 · INTERACTIVE MINI LAB</span>
            <h3>개념을 확인했다면 이제 직접 재현하고 막아 보세요</h3>
            <p>
              다음 페이지에서 <strong>{topic.lab.serviceName}</strong> 대상 공격 재현 → 원인 진단 →
              패치 적용 후 재검증(BEFORE → AFTER)까지 단계별로 실습할 수 있습니다.
            </p>
          </div>
          <button className="studio-btn studio-btn--primary studio-btn--lg" onClick={onStartLab} type="button">
            ▶ 미니 실습 페이지로 이동 →
          </button>
        </section>
      </div>
    </div>
  );
};

export default LearningTheoryView;
