import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { LearningTopic, PayloadPreset } from '../../../data/learning';
import HighlightCode from './HighlightCode';

type Props = {
  topic: LearningTopic;
  page: 3 | 4 | 5;
  isCompleted: boolean;
  hasNextTopic: boolean;
  onComplete: () => void;
  onNextTopic: () => void;
};

type Step1RunState = {
  running: boolean;
  progress: number;
  logs: string[];
  done: boolean;
  ranPreset: PayloadPreset | null;
};

const LearningLabStudio = ({
  topic,
  page,
  isCompleted,
  hasNextTopic,
  onComplete,
  onNextTopic,
}: Props) => {
  const { lab } = topic;
  const attackDefault = lab.step1.presets.find((p) => p.kind === 'attack') ?? lab.step1.presets[0];

  const [selectedPresetId, setSelectedPresetId] = useState<string>(attackDefault.id);
  const [payloadText, setPayloadText] = useState<string>(attackDefault.payload);
  const [step1RightTab, setStep1RightTab] = useState<'summary' | 'vuln-src' | 'safe-preview'>('summary');

  const [step1, setStep1] = useState<Step1RunState>({
    running: false,
    progress: 0,
    logs: [],
    done: false,
    ranPreset: null,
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
    setStep1RightTab('summary');
    setStep1({ running: false, progress: 0, logs: [], done: false, ranPreset: null });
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
      ? [`$ ${lab.endpoint} (custom input="${trimmed}")`, ...currentPreset.logs.slice(1)]
      : currentPreset.logs;

    setStep1({
      running: true,
      progress: 14,
      logs: [],
      done: false,
      ranPreset: currentPreset,
    });

    const intervalMs = Math.max(110, Math.floor(640 / Math.max(streamLines.length, 1)));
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

    const intervalMs = Math.max(120, Math.floor(680 / Math.max(streamLines.length, 1)));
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
        if (isLast) onComplete();
      }, intervalMs * (idx + 1));
      timersRef.current.push(timerId);
    });
  };

  const vulnArt = lab.step1.artifacts.find((a) => a.id === 'vuln-src') ?? lab.step1.artifacts[0];
  const safeArt = lab.step1.artifacts.find((a) => a.id === 'safe-preview') ?? lab.step1.artifacts[1];

  return (
    <div
      className="slide-deck slide-deck--lab"
      style={{ '--topic-accent': topic.accent } as CSSProperties}
    >
      {/* 상단 공통 스튜디오 상태 스트립 */}
      <header className="lab-topbar">
        <div className="lab-topbar__left">
          <span className={`stage-pill ${isPatched ? 'stage-pill--after' : 'stage-pill--before'}`}>
            <span className="stage-pill__dot" aria-hidden="true" />
            {isPatched ? lab.afterBadge : lab.beforeBadge}
          </span>
          <strong className="lab-topbar__service">{lab.serviceName}</strong>
          <code className="lab-topbar__endpoint">{lab.endpoint}</code>
          {isCompleted && <span className="stage-pill stage-pill--done">✓ 완료됨</span>}
        </div>
        <button className="studio-btn studio-btn--reset studio-btn--sm" onClick={resetLab} type="button">
          ↺ 실습 초기화
        </button>
      </header>

      {/* PAGE 3: STEP 1 공격 재현 */}
      {page === 3 && (
        <div className="lab-page-body">
          <div className="lab-action-strip">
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
            <div className="lab-input-group">
              <input
                aria-label={lab.step1.inputLabel}
                className="lab-input"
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

          <div className="lab-two-col">
            {/* 왼쪽: 명령 + 스트리밍 로그 + 응답 */}
            <section className="lab-pane">
              <div className="lab-command-box">
                <span>CMD</span>
                <code>{currentPreset.command}</code>
              </div>

              <div className="lab-terminal lab-terminal--grow">
                <div className="lab-terminal__bar">
                  <span>LIVE EXECUTION LOG</span>
                  <span>{step1.progress}%</span>
                </div>
                <div className="lab-terminal__progress" aria-hidden="true">
                  <span style={{ width: `${step1.progress}%` }} />
                </div>
                <pre className="lab-terminal__body">
                  {step1.logs.length === 0 ? (
                    <span className="log-line log-line--muted">
                      위에서 프리셋을 고른 뒤 [▶ {lab.step1.buttonLabel}] 버튼을 눌러 실행 로그를 확인하세요.
                    </span>
                  ) : (
                    step1.logs.map((line, i) => (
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
                    ))
                  )}
                </pre>
              </div>

              {step1.done && step1.ranPreset && (
                <div className={`lab-response-card lab-response-card--${step1.ranPreset.kind}`}>
                  <div className="lab-response-card__head">
                    <strong>응답 ({step1.ranPreset.responseStatus})</strong>
                    <span>{step1.ranPreset.outcome}</span>
                  </div>
                  <pre>
                    <code>{step1.ranPreset.responseBody}</code>
                  </pre>
                </div>
              )}
            </section>

            {/* 오른쪽: 탭 전환 (요약·해석 | 취약 소스 | 방어 패턴) */}
            <section className="lab-pane">
              <div className="lab-artifacts__tabs" role="tablist">
                <button
                  aria-selected={step1RightTab === 'summary'}
                  className={`lab-artifact-tab${step1RightTab === 'summary' ? ' is-active' : ''}`}
                  onClick={() => setStep1RightTab('summary')}
                  role="tab"
                  type="button"
                >
                  결과 요약 · 실무 해석
                </button>
                {vulnArt && (
                  <button
                    aria-selected={step1RightTab === 'vuln-src'}
                    className={`lab-artifact-tab${step1RightTab === 'vuln-src' ? ' is-active' : ''}`}
                    onClick={() => setStep1RightTab('vuln-src')}
                    role="tab"
                    type="button"
                  >
                    {vulnArt.label}
                  </button>
                )}
                {safeArt && (
                  <button
                    aria-selected={step1RightTab === 'safe-preview'}
                    className={`lab-artifact-tab${step1RightTab === 'safe-preview' ? ' is-active' : ''}`}
                    onClick={() => setStep1RightTab('safe-preview')}
                    role="tab"
                    type="button"
                  >
                    {safeArt.label}
                  </button>
                )}
              </div>

              <div className="lab-pane__scroll">
                {step1RightTab === 'summary' && (
                  <div className="lab-result-block">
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
                    <div className="lab-interpretation">
                      <strong>실무 해석 포인트</strong>
                      <ul>
                        {lab.step1.interpretation.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {step1RightTab === 'vuln-src' && vulnArt && (
                  <HighlightCode
                    code={vulnArt.code}
                    highlight={vulnArt.highlight}
                    label={vulnArt.label}
                    language={vulnArt.language}
                    tone="vuln"
                  />
                )}

                {step1RightTab === 'safe-preview' && safeArt && (
                  <HighlightCode
                    code={safeArt.code}
                    highlight={safeArt.highlight}
                    label={safeArt.label}
                    language={safeArt.language}
                    tone="safe"
                  />
                )}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* PAGE 4: STEP 2 원인 진단 & 방어 전략 */}
      {page === 4 && (
        <div className="lab-page-body">
          <div className="slide-strip">
            <div>
              <span className="slide-card__eyebrow">STEP 02 · ROOT CAUSE DIAGNOSIS</span>
              <h3>{lab.step2.title}</h3>
            </div>
            {step2Passed && <span className="lab-step__status">✓ 진단 완료</span>}
          </div>

          <div className="lab-two-col">
            <section className="lab-pane">
              <div className="lab-pane__scroll">
                <HighlightCode
                  code={lab.step2.code}
                  highlight={lab.step2.highlight}
                  label={`진단 대상 코드 (${lab.step2.codeLabel})`}
                  language={lab.step2.codeLanguage}
                  tone="vuln"
                />
              </div>
            </section>

            <section className="lab-pane">
              <div className="lab-pane__scroll">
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
                        selectedOption.correct
                          ? 'lab-quiz__feedback--ok'
                          : 'lab-quiz__feedback--err'
                      }`}
                      role="status"
                    >
                      <strong>
                        {selectedOption.correct ? '✓ 올바른 진단입니다' : '✕ 다시 확인해 보세요'}
                      </strong>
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
              </div>
            </section>
          </div>
        </div>
      )}

      {/* PAGE 5: STEP 3 패치 적용 & 재검증 (BEFORE -> AFTER) */}
      {page === 5 && (
        <div className="lab-page-body">
          <div className="lab-action-strip lab-action-strip--patch">
            <div className="lab-patch-inline">
              <span>적용 패치</span>
              <strong>{lab.step3.patchSummary}</strong>
            </div>
            <button
              className="studio-btn studio-btn--success"
              disabled={step3.running}
              onClick={runStep3}
              type="button"
            >
              {step3.running ? '검증 실행 중...' : `▶ ${lab.step3.buttonLabel}`}
            </button>
          </div>

          <div className="lab-two-col">
            {/* 왼쪽: 패치 코드 BEFORE/AFTER 탭 */}
            <section className="lab-pane">
              <div className="lab-artifacts__tabs" role="tablist">
                <button
                  aria-selected={patchCodeTab === 'after'}
                  className={`lab-artifact-tab${patchCodeTab === 'after' ? ' is-active' : ''}`}
                  onClick={() => setPatchCodeTab('after')}
                  role="tab"
                  type="button"
                >
                  AFTER · 패치 코드
                </button>
                <button
                  aria-selected={patchCodeTab === 'before'}
                  className={`lab-artifact-tab${patchCodeTab === 'before' ? ' is-active' : ''}`}
                  onClick={() => setPatchCodeTab('before')}
                  role="tab"
                  type="button"
                >
                  BEFORE · 취약 코드
                </button>
              </div>
              <div className="lab-pane__scroll">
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
              <div className="lab-command-box">
                <span>VERIFY</span>
                <code>{lab.step3.command}</code>
              </div>
            </section>

            {/* 오른쪽: 검증 로그 + BEFORE/AFTER 비교 표 + 완료 배너 */}
            <section className="lab-pane">
              <div className="lab-terminal">
                <div className="lab-terminal__bar">
                  <span>PATCH VERIFICATION LOG</span>
                  <span>{step3.progress}%</span>
                </div>
                <div className="lab-terminal__progress lab-terminal__progress--safe" aria-hidden="true">
                  <span style={{ width: `${step3.progress}%` }} />
                </div>
                <pre className="lab-terminal__body">
                  {step3.logs.length === 0 ? (
                    <span className="log-line log-line--muted">
                      상단의 [▶ {lab.step3.buttonLabel}] 버튼을 눌러 동일 공격 차단 결과를 확인하세요.
                    </span>
                  ) : (
                    step3.logs.map((line, i) => (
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
                    ))
                  )}
                </pre>
              </div>

              <div className="lab-pane__scroll">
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

                  {step3.done && (
                    <div className="lab-complete-bar">
                      <div>
                        <strong>✓ {topic.title} 실습 완료!</strong>
                        <span>{lab.step3.interpretation[0]}</span>
                      </div>
                      {hasNextTopic && (
                        <button
                          className="studio-btn studio-btn--primary studio-btn--sm"
                          onClick={onNextTopic}
                          type="button"
                        >
                          다음 주제로 →
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
};

export default LearningLabStudio;
