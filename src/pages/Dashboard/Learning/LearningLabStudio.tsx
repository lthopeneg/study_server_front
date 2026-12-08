import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { LearningTopic, PayloadPreset } from '../../../data/learning';
import HighlightCode from './HighlightCode';

type Props = {
  topic: LearningTopic;
  isCompleted: boolean;
  hasNextTopic: boolean;
  onBackToTheory: () => void;
  onComplete: () => void;
  onNextTopic: () => void;
};

type StepRunState = {
  running: boolean;
  progress: number;
  logs: string[];
  done: boolean;
  ranPreset: PayloadPreset | null;
  customPayload: string;
};

const LearningLabStudio = ({
  topic,
  isCompleted,
  hasNextTopic,
  onBackToTheory,
  onComplete,
  onNextTopic,
}: Props) => {
  const { lab } = topic;
  const attackDefault = lab.step1.presets.find((p) => p.kind === 'attack') ?? lab.step1.presets[0];

  const [selectedPresetId, setSelectedPresetId] = useState<string>(attackDefault.id);
  const [payloadText, setPayloadText] = useState<string>(attackDefault.payload);
  const [activeArtifactId, setActiveArtifactId] = useState<string>(lab.step1.artifacts[0]?.id ?? '');

  const [step1, setStep1] = useState<StepRunState>({
    running: false,
    progress: 0,
    logs: [],
    done: false,
    ranPreset: null,
    customPayload: attackDefault.payload,
  });

  const [selectedOptionId, setSelectedOptionId] = useState<string>('');
  const [patchCodeTab, setPatchCodeTab] = useState<'after' | 'before'>('after');
  const [step3, setStep3] = useState<{
    running: boolean;
    progress: number;
    logs: string[];
    done: boolean;
  }>({
    running: false,
    progress: 0,
    logs: [],
    done: false,
  });

  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const currentPreset =
    lab.step1.presets.find((p) => p.id === selectedPresetId) ?? lab.step1.presets[0];
  const selectedOption = lab.step2.options.find((opt) => opt.id === selectedOptionId);
  const step2Passed = Boolean(selectedOption?.correct);
  const isPatched = step3.done;

  const selectPreset = (preset: PayloadPreset) => {
    setSelectedPresetId(preset.id);
    setPayloadText(preset.payload);
  };

  const resetLab = () => {
    clearTimers();
    setSelectedPresetId(attackDefault.id);
    setPayloadText(attackDefault.payload);
    setActiveArtifactId(lab.step1.artifacts[0]?.id ?? '');
    setStep1({
      running: false,
      progress: 0,
      logs: [],
      done: false,
      ranPreset: null,
      customPayload: attackDefault.payload,
    });
    setSelectedOptionId('');
    setPatchCodeTab('after');
    setStep3({ running: false, progress: 0, logs: [], done: false });
  };

  const runStep1 = () => {
    if (step1.running) return;
    clearTimers();

    const trimmed = payloadText.trim() || currentPreset.payload;
    const isCustom = trimmed !== currentPreset.payload;
    const streamLines = isCustom
      ? [
          `$ ${lab.endpoint} (custom input="${trimmed}")`,
          ...currentPreset.logs.slice(1),
        ]
      : currentPreset.logs;

    setStep1({
      running: true,
      progress: 12,
      logs: [],
      done: false,
      ranPreset: currentPreset,
      customPayload: trimmed,
    });

    const intervalMs = Math.max(120, Math.floor(720 / Math.max(streamLines.length, 1)));
    streamLines.forEach((line, idx) => {
      const timerId = window.setTimeout(() => {
        const isLast = idx === streamLines.length - 1;
        setStep1((prev) => ({
          ...prev,
          logs: [...prev.logs, line],
          progress: isLast ? 100 : Math.min(92, Math.round(((idx + 1) / streamLines.length) * 100)),
          running: !isLast,
          done: isLast,
        }));
      }, intervalMs * (idx + 1));
      timersRef.current.push(timerId);
    });
  };

  const runStep3 = () => {
    if (step3.running) return;
    clearTimers();

    const streamLines = lab.step3.logs;
    setStep3({ running: true, progress: 15, logs: [], done: false });

    const intervalMs = Math.max(140, Math.floor(780 / Math.max(streamLines.length, 1)));
    streamLines.forEach((line, idx) => {
      const timerId = window.setTimeout(() => {
        const isLast = idx === streamLines.length - 1;
        setStep3((prev) => ({
          ...prev,
          logs: [...prev.logs, line],
          progress: isLast ? 100 : Math.min(92, Math.round(((idx + 1) / streamLines.length) * 100)),
          running: !isLast,
          done: isLast,
        }));
        if (isLast) {
          onComplete();
        }
      }, intervalMs * (idx + 1));
      timersRef.current.push(timerId);
    });
  };

  const activeArtifact =
    lab.step1.artifacts.find((a) => a.id === activeArtifactId) ?? lab.step1.artifacts[0];

  return (
    <div
      className="studio-scroll"
      style={{ '--topic-accent': topic.accent } as CSSProperties}
    >
      <div className="lab-container">
        {/* 상단 스튜디오 상태 배너 (sbom-studio 스타일) */}
        <header className="lab-banner">
          <div className="lab-banner__info">
            <div className="lab-banner__top">
              <span className="lab-banner__eyebrow">INTERACTIVE MINI LAB STUDIO</span>
              <span className={`stage-pill ${isPatched ? 'stage-pill--after' : 'stage-pill--before'}`}>
                <span className="stage-pill__dot" aria-hidden="true" />
                {isPatched ? lab.afterBadge : lab.beforeBadge}
              </span>
              {isCompleted && <span className="stage-pill stage-pill--done">✓ 실습 완료 기록됨</span>}
            </div>
            <h2>
              {topic.code} · {topic.title}
            </h2>
            <p>{lab.goal}</p>
            <div className="lab-banner__service">
              <span>대상 서비스: <strong>{lab.serviceName}</strong></span>
              <code>{lab.endpoint}</code>
              <span>안전 시뮬레이션 모드 (서버 코드 실행 없음)</span>
            </div>
          </div>

          <div className="lab-banner__actions">
            <button className="studio-btn studio-btn--ghost" onClick={onBackToTheory} type="button">
              ← 1페이지 이론 보기
            </button>
            <button className="studio-btn studio-btn--reset" onClick={resetLab} type="button">
              ↺ 실습 상태 초기화
            </button>
          </div>
        </header>

        {/* STEP 1: 취약 서비스 공격 재현 */}
        <section className={`lab-step ${step1.done ? 'is-done' : ''}`}>
          <div className="lab-step__head">
            <div className="lab-step__badge">STEP 01</div>
            <div>
              <h3>{lab.step1.title}</h3>
              <p>{lab.step1.description}</p>
            </div>
            {step1.done && <span className="lab-step__status">실행 완료</span>}
          </div>

          <div className="lab-controls">
            <div className="lab-presets" role="group" aria-label="테스트 입력 프리셋">
              {lab.step1.presets.map((preset) => (
                <button
                  className={`lab-preset-btn lab-preset-btn--${preset.kind}${
                    selectedPresetId === preset.id ? ' is-selected' : ''
                  }`}
                  key={preset.id}
                  onClick={() => selectPreset(preset)}
                  type="button"
                >
                  <span>{preset.kind === 'attack' ? '⚠ 공격' : '✓ 정상'}</span>
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="lab-input-row">
              <label className="lab-input-label" htmlFor={`lab-input-${topic.id}`}>
                {lab.step1.inputLabel}
              </label>
              <div className="lab-input-group">
                <input
                  className="lab-input"
                  id={`lab-input-${topic.id}`}
                  onChange={(e) => setPayloadText(e.target.value)}
                  type="text"
                  value={payloadText}
                />
                <button
                  className="studio-btn studio-btn--primary"
                  disabled={step1.running}
                  onClick={runStep1}
                  type="button"
                >
                  {step1.running ? '실행 중...' : `▶ ${lab.step1.buttonLabel}`}
                </button>
              </div>
            </div>

            <div className="lab-command-box">
              <span>COMMAND</span>
              <code>{currentPreset.command}</code>
            </div>
          </div>

          {(step1.running || step1.logs.length > 0) && (
            <div className="lab-terminal">
              <div className="lab-terminal__bar">
                <span>LIVE EXECUTION LOG</span>
                <span>{step1.progress}%</span>
              </div>
              <div className="lab-terminal__progress" aria-hidden="true">
                <span style={{ width: `${step1.progress}%` }} />
              </div>
              <pre className="lab-terminal__body">
                {step1.logs.map((line, i) => (
                  <div
                    className={
                      line.includes('[LEAK]') ||
                      line.includes('[RCE]') ||
                      line.includes('[BREACH]') ||
                      line.includes('[CRASH]') ||
                      line.includes('[WARN]') ||
                      line.includes('[ALERT]') ||
                      line.includes('[BYPASS]')
                        ? 'log-line log-line--warn'
                        : line.includes('[OK]') || line.includes('[SAFE]')
                          ? 'log-line log-line--ok'
                          : 'log-line'
                    }
                    key={i}
                  >
                    {line}
                  </div>
                ))}
              </pre>
            </div>
          )}

          {step1.done && step1.ranPreset && (
            <div className="lab-result-block">
              <div
                className={`lab-response-card lab-response-card--${step1.ranPreset.kind}`}
              >
                <div className="lab-response-card__head">
                  <strong>응답 결과 ({step1.ranPreset.responseStatus})</strong>
                  <span>{step1.ranPreset.outcome}</span>
                </div>
                <pre>
                  <code>{step1.ranPreset.responseBody}</code>
                </pre>
              </div>

              {step1.ranPreset.kind === 'attack' && (
                <>
                  <div className="lab-table-wrap">
                    <table>
                      <thead>
                        <tr>
                          {lab.step1.summaryHeaders.map((head) => (
                            <th key={head}>{head}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {lab.step1.summaryRows.map((row, idx) => (
                          <tr key={idx}>
                            <td><strong>{row[0]}</strong></td>
                            <td><code>{row[1]}</code></td>
                            <td>{row[2]}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="lab-artifacts">
                    <div className="lab-artifacts__tabs" role="tablist">
                      {lab.step1.artifacts.map((art) => (
                        <button
                          aria-selected={activeArtifact?.id === art.id}
                          className={`lab-artifact-tab${activeArtifact?.id === art.id ? ' is-active' : ''}`}
                          key={art.id}
                          onClick={() => setActiveArtifactId(art.id)}
                          role="tab"
                          type="button"
                        >
                          {art.label}
                        </button>
                      ))}
                    </div>
                    {activeArtifact && (
                      <HighlightCode
                        code={activeArtifact.code}
                        highlight={activeArtifact.highlight}
                        label={activeArtifact.label}
                        language={activeArtifact.language}
                        tone={activeArtifact.id === 'vuln-src' ? 'vuln' : 'safe'}
                      />
                    )}
                  </div>

                  <div className="lab-interpretation">
                    <strong>실무 해석 포인트</strong>
                    <ul>
                      {lab.step1.interpretation.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </>
              )}
            </div>
          )}
        </section>

        {/* STEP 2: 원인 진단 & 방어 전략 검증 */}
        <section className={`lab-step ${step2Passed ? 'is-done' : ''}`}>
          <div className="lab-step__head">
            <div className="lab-step__badge">STEP 02</div>
            <div>
              <h3>{lab.step2.title}</h3>
              <p>{lab.step2.description}</p>
            </div>
            {step2Passed && <span className="lab-step__status">진단 완료</span>}
          </div>

          <HighlightCode
            code={lab.step2.code}
            highlight={lab.step2.highlight}
            label={`진단 대상 코드 (${lab.step2.codeLabel})`}
            language={lab.step2.codeLanguage}
            tone="vuln"
          />

          <div className="lab-quiz">
            <p className="lab-quiz__question">{lab.step2.question}</p>
            <div className="lab-quiz__options">
              {lab.step2.options.map((opt, idx) => {
                const picked = selectedOptionId === opt.id;
                const stateClass = picked
                  ? opt.correct
                    ? ' is-correct'
                    : ' is-wrong'
                  : '';
                return (
                  <button
                    className={`lab-quiz__option${stateClass}`}
                    key={opt.id}
                    onClick={() => setSelectedOptionId(opt.id)}
                    type="button"
                  >
                    <span className="lab-quiz__key">{String.fromCharCode(65 + idx)}</span>
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {selectedOption && (
              <div
                className={`lab-quiz__feedback ${
                  selectedOption.correct ? 'lab-quiz__feedback--ok' : 'lab-quiz__feedback--err'
                }`}
                role="status"
              >
                <strong>{selectedOption.correct ? '✓ 올바른 진단입니다' : '✕ 다시 확인해 보세요'}</strong>
                <p>{selectedOption.feedback}</p>
              </div>
            )}

            {step2Passed && (
              <div className="lab-interpretation">
                <strong>핵심 정리</strong>
                <ul>
                  {lab.step2.interpretation.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>

        {/* STEP 3: 패치 적용 & 동일 공격 재검증 (BEFORE -> AFTER) */}
        <section className={`lab-step ${step3.done ? 'is-done' : ''}`}>
          <div className="lab-step__head">
            <div className="lab-step__badge">STEP 03</div>
            <div>
              <h3>{lab.step3.title}</h3>
              <p>{lab.step3.description}</p>
            </div>
            {step3.done && <span className="lab-step__status">BEFORE → AFTER 검증 완료</span>}
          </div>

          <div className="lab-patch-summary">
            <span>적용할 패치 요약</span>
            <strong>{lab.step3.patchSummary}</strong>
          </div>

          <div className="lab-artifacts">
            <div className="lab-artifacts__tabs" role="tablist">
              <button
                aria-selected={patchCodeTab === 'after'}
                className={`lab-artifact-tab${patchCodeTab === 'after' ? ' is-active' : ''}`}
                onClick={() => setPatchCodeTab('after')}
                role="tab"
                type="button"
              >
                AFTER · 패치 코드 (적용 대상)
              </button>
              <button
                aria-selected={patchCodeTab === 'before'}
                className={`lab-artifact-tab${patchCodeTab === 'before' ? ' is-active' : ''}`}
                onClick={() => setPatchCodeTab('before')}
                role="tab"
                type="button"
              >
                BEFORE · 기존 취약 코드
              </button>
            </div>
            {patchCodeTab === 'after' ? (
              <HighlightCode
                code={lab.step3.afterCode}
                highlight={lab.step3.highlightAfter}
                label="패치 후 코드 (AFTER)"
                language={lab.step3.codeLanguage}
                tone="safe"
              />
            ) : (
              <HighlightCode
                code={lab.step3.beforeCode}
                highlight={topic.theory.vulnerableCode.highlight}
                label="기존 취약 코드 (BEFORE)"
                language={lab.step3.codeLanguage}
                tone="vuln"
              />
            )}
          </div>

          <div className="lab-controls">
            <div className="lab-command-box">
              <span>VERIFY COMMAND</span>
              <code>{lab.step3.command}</code>
            </div>
            <button
              className="studio-btn studio-btn--success"
              disabled={step3.running}
              onClick={runStep3}
              type="button"
            >
              {step3.running ? '패치 검증 실행 중...' : `▶ ${lab.step3.buttonLabel}`}
            </button>
          </div>

          {(step3.running || step3.logs.length > 0) && (
            <div className="lab-terminal">
              <div className="lab-terminal__bar">
                <span>PATCH VERIFICATION LOG</span>
                <span>{step3.progress}%</span>
              </div>
              <div className="lab-terminal__progress lab-terminal__progress--safe" aria-hidden="true">
                <span style={{ width: `${step3.progress}%` }} />
              </div>
              <pre className="lab-terminal__body">
                {step3.logs.map((line, i) => (
                  <div
                    className={
                      line.includes('[BLOCK]') ||
                      line.includes('[SAFE]') ||
                      line.includes('[OK]') ||
                      line.includes('[PASS]')
                        ? 'log-line log-line--ok'
                        : 'log-line'
                    }
                    key={i}
                  >
                    {line}
                  </div>
                ))}
              </pre>
            </div>
          )}

          {step3.done && (
            <div className="lab-result-block">
              <div className="lab-table-wrap">
                <table>
                  <thead>
                    <tr>
                      {lab.step3.comparisonHeaders.map((head) => (
                        <th key={head}>{head}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {lab.step3.comparisonRows.map((row, idx) => (
                      <tr key={idx}>
                        <td><strong>{row[0]}</strong></td>
                        <td className="cell-before">{row[1]}</td>
                        <td className="cell-after">{row[2]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="lab-interpretation lab-interpretation--safe">
                <strong>패치 검증 해석</strong>
                <ul>
                  {lab.step3.interpretation.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="lab-complete-bar">
                <div>
                  <strong>✓ {topic.title} 미니 실습을 완료했습니다!</strong>
                  <span>이 브라우저의 학습 진행 기록에 반영되었습니다.</span>
                </div>
                <div className="lab-complete-bar__actions">
                  <button className="studio-btn studio-btn--ghost" onClick={onBackToTheory} type="button">
                    이론 복습
                  </button>
                  {hasNextTopic && (
                    <button className="studio-btn studio-btn--primary" onClick={onNextTopic} type="button">
                      다음 주제로 이동 →
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default LearningLabStudio;
