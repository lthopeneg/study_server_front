import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './CompetencyAssessment.css';

type QuestionType = 'multiple-choice' | 'subjective';

interface SampleQuestion {
  id: number;
  type: QuestionType;
  section: string;
  points: number;
  title: string;
  prompt: string;
  referenceNote?: string;
  options?: { key: string; label: string }[];
  placeholder?: string;
}

const SAMPLE_QUESTIONS: SampleQuestion[] = [
  {
    id: 1,
    type: 'multiple-choice',
    section: '영역 A · 객관식 샘플',
    points: 10,
    title: '샘플 문항 1 (객관식 틀)',
    prompt:
      '이 영역에는 평가 문항의 본문과 지시사항이 표시됩니다. 추후 실제 역량 평가 문항 데이터로 교체할 수 있도록 기본 레이아웃을 구성한 상태입니다.',
    referenceNote: '참고 자료 / 코드 스니펫 / 시나리오 박스 영역 (필요 시 표시)',
    options: [
      { key: '1', label: '보기 1 — 첫 번째 선택지 예시 영역' },
      { key: '2', label: '보기 2 — 두 번째 선택지 예시 영역' },
      { key: '3', label: '보기 3 — 세 번째 선택지 예시 영역' },
      { key: '4', label: '보기 4 — 네 번째 선택지 예시 영역' },
    ],
  },
  {
    id: 2,
    type: 'multiple-choice',
    section: '영역 A · 객관식 샘플',
    points: 10,
    title: '샘플 문항 2 (객관식 틀)',
    prompt:
      '객관식 문항의 지문이 들어가는 영역입니다. 긴 지문이나 표, 이미지가 들어오더라도 문제 영역 내부에서 독립적으로 스크롤됩니다.',
    options: [
      { key: '1', label: '보기 1 — 선택지 텍스트 자리' },
      { key: '2', label: '보기 2 — 선택지 텍스트 자리' },
      { key: '3', label: '보기 3 — 선택지 텍스트 자리' },
      { key: '4', label: '보기 4 — 선택지 텍스트 자리' },
    ],
  },
  {
    id: 3,
    type: 'subjective',
    section: '영역 A · 주관식 샘플',
    points: 10,
    title: '샘플 문항 3 (주관식 틀)',
    prompt:
      '주관식(단답형/서술형) 문항의 지문이 표시되는 영역입니다. 하단 답안 영역에서 자유롭게 텍스트 답안을 입력할 수 있습니다.',
    referenceNote: '예시 조건: 핵심 키워드 또는 판단 근거를 2~3문장으로 작성하는 형태',
    placeholder: '여기에 주관식 답안을 입력하세요...',
  },
  {
    id: 4,
    type: 'multiple-choice',
    section: '영역 A · 객관식 샘플',
    points: 10,
    title: '샘플 문항 4 (객관식 틀)',
    prompt:
      '문항 번호 그리드(1~10)를 클릭하거나 우측 하단의 이전/다음 버튼으로 문항 간 이동을 확인할 수 있습니다.',
    options: [
      { key: '1', label: '보기 1 — 선택지 예시' },
      { key: '2', label: '보기 2 — 선택지 예시' },
      { key: '3', label: '보기 3 — 선택지 예시' },
      { key: '4', label: '보기 4 — 선택지 예시' },
    ],
  },
  {
    id: 5,
    type: 'subjective',
    section: '영역 A · 주관식 샘플',
    points: 10,
    title: '샘플 문항 5 (주관식 틀)',
    prompt:
      '코드 리뷰나 대응 방안 서술 등 서술형 역량 평가 문항을 배치할 수 있는 템플릿 영역입니다.',
    placeholder: '답안 및 근거를 작성하세요...',
  },
  {
    id: 6,
    type: 'multiple-choice',
    section: '영역 B · 객관식 샘플',
    points: 10,
    title: '샘플 문항 6 (객관식 틀)',
    prompt:
      '두 번째 행(6~10번) 문항 예시입니다. 좌측 사이드바에서 영역별 문항 목록이나 진행 현황을 확인할 수 있습니다.',
    options: [
      { key: '1', label: '보기 1 — 선택지 예시' },
      { key: '2', label: '보기 2 — 선택지 예시' },
      { key: '3', label: '보기 3 — 선택지 예시' },
      { key: '4', label: '보기 4 — 선택지 예시' },
    ],
  },
  {
    id: 7,
    type: 'subjective',
    section: '영역 B · 주관식 샘플',
    points: 10,
    title: '샘플 문항 7 (주관식 틀)',
    prompt:
      '실무 상황 시나리오를 제시하고 응시자의 판단 내용을 입력받는 주관식 문항 자리입니다.',
    referenceNote: '참고 시나리오 / 로그 / 코드 블록 슬롯',
    placeholder: '분석 내용 또는 조치 방안을 입력하세요...',
  },
  {
    id: 8,
    type: 'multiple-choice',
    section: '영역 B · 객관식 샘플',
    points: 10,
    title: '샘플 문항 8 (객관식 틀)',
    prompt:
      '상단의 문제 영역과 하단의 답안 영역이 분리되어 있어, 문항을 보면서 안정적으로 답안을 선택할 수 있습니다.',
    options: [
      { key: '1', label: '보기 1 — 선택지 예시' },
      { key: '2', label: '보기 2 — 선택지 예시' },
      { key: '3', label: '보기 3 — 선택지 예시' },
      { key: '4', label: '보기 4 — 선택지 예시' },
    ],
  },
  {
    id: 9,
    type: 'subjective',
    section: '영역 B · 주관식 샘플',
    points: 10,
    title: '샘플 문항 9 (주관식 틀)',
    prompt:
      '단답형 또는 코드 조각 입력이 필요한 문항을 배치할 수 있는 주관식 템플릿 영역입니다.',
    placeholder: '답안을 입력하세요...',
  },
  {
    id: 10,
    type: 'multiple-choice',
    section: '영역 B · 객관식 샘플',
    points: 10,
    title: '샘플 문항 10 (객관식 틀)',
    prompt:
      '마지막 문항 예시입니다. 답안을 작성한 뒤 우측 하단의 제출 버튼으로 제출 흐름(확인 모달)을 확인할 수 있습니다.',
    options: [
      { key: '1', label: '보기 1 — 선택지 예시' },
      { key: '2', label: '보기 2 — 선택지 예시' },
      { key: '3', label: '보기 3 — 선택지 예시' },
      { key: '4', label: '보기 4 — 선택지 예시' },
    ],
  },
];

type SidebarFilter = 'all' | 'unanswered' | 'flagged';

const CompetencyAssessment = () => {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [flaggedIds, setFlaggedIds] = useState<number[]>([]);
  const [sidebarFilter, setSidebarFilter] = useState<SidebarFilter>('all');
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const currentQuestion = SAMPLE_QUESTIONS[currentIndex];
  const currentAnswer = answers[currentQuestion.id] ?? '';
  const isCurrentFlagged = flaggedIds.includes(currentQuestion.id);

  const isAnswered = (questionId: number) => (answers[questionId] ?? '').trim().length > 0;

  const answeredCount = useMemo(
    () => SAMPLE_QUESTIONS.filter((q) => (answers[q.id] ?? '').trim().length > 0).length,
    [answers],
  );
  const totalCount = SAMPLE_QUESTIONS.length;
  const progressPercent = Math.round((answeredCount / totalCount) * 100);

  const filteredQuestions = useMemo(() => {
    if (sidebarFilter === 'unanswered') {
      return SAMPLE_QUESTIONS.filter((q) => (answers[q.id] ?? '').trim().length === 0);
    }
    if (sidebarFilter === 'flagged') {
      return SAMPLE_QUESTIONS.filter((q) => flaggedIds.includes(q.id));
    }
    return SAMPLE_QUESTIONS;
  }, [answers, flaggedIds, sidebarFilter]);

  const handleSelectAnswer = (value: string) => {
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: value }));
  };

  const handleClearCurrentAnswer = () => {
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[currentQuestion.id];
      return next;
    });
  };

  const handleToggleFlag = () => {
    setFlaggedIds((prev) =>
      prev.includes(currentQuestion.id)
        ? prev.filter((id) => id !== currentQuestion.id)
        : [...prev, currentQuestion.id],
    );
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => Math.max(0, prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => Math.min(totalCount - 1, prev + 1));
  };

  const handleConfirmSubmit = () => {
    setSubmitted(true);
    setShowSubmitModal(false);
  };

  const handleResetDemo = () => {
    setAnswers({});
    setFlaggedIds([]);
    setCurrentIndex(0);
    setSubmitted(false);
    setShowSubmitModal(false);
  };

  return (
    <div className={`assessment-shell${sidebarOpen ? '' : ' is-sidebar-collapsed'}`}>
      {/* 왼쪽 사이드바 */}
      {sidebarOpen && (
        <aside className="assessment-sidebar" aria-label="역량 평가 사이드바">
          <div className="assessment-sidebar__top">
            <div>
              <span className="assessment-sidebar__eyebrow">ASSESSMENT PROTOTYPE</span>
              <h1 className="assessment-sidebar__title">역량 평가 시스템</h1>
            </div>
            <button
              type="button"
              className="assessment-sidebar__collapse"
              onClick={() => setSidebarOpen(false)}
              title="사이드바 접기"
              aria-label="사이드바 접기"
            >
              ◀
            </button>
          </div>

          <div className="assessment-sidebar__summary">
            <div className="assessment-sidebar__summary-row">
              <span>응답 진행률</span>
              <strong>
                {answeredCount} / {totalCount}
              </strong>
            </div>
            <div className="assessment-progress-bar" aria-hidden="true">
              <span style={{ width: `${progressPercent}%` }} />
            </div>
            <div className="assessment-sidebar__meta">
              <span>검토 표시 {flaggedIds.length}문항</span>
              <span>{submitted ? '제출 완료(미리보기)' : '작성 중'}</span>
            </div>
          </div>

          <div className="assessment-sidebar__filters" role="tablist" aria-label="문항 필터">
            <button
              type="button"
              role="tab"
              aria-selected={sidebarFilter === 'all'}
              className={`assessment-filter-btn${sidebarFilter === 'all' ? ' is-active' : ''}`}
              onClick={() => setSidebarFilter('all')}
            >
              전체
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sidebarFilter === 'unanswered'}
              className={`assessment-filter-btn${sidebarFilter === 'unanswered' ? ' is-active' : ''}`}
              onClick={() => setSidebarFilter('unanswered')}
            >
              미응답
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sidebarFilter === 'flagged'}
              className={`assessment-filter-btn${sidebarFilter === 'flagged' ? ' is-active' : ''}`}
              onClick={() => setSidebarFilter('flagged')}
            >
              검토
            </button>
          </div>

          <nav className="assessment-sidebar__list" aria-label="문항 목차">
            {filteredQuestions.length === 0 ? (
              <p className="assessment-sidebar__empty">해당 조건의 문항이 없습니다.</p>
            ) : (
              filteredQuestions.map((question) => {
                const idx = question.id - 1;
                const answered = isAnswered(question.id);
                const flagged = flaggedIds.includes(question.id);
                const active = idx === currentIndex;

                return (
                  <button
                    key={question.id}
                    type="button"
                    className={`assessment-sidebar__item${active ? ' is-active' : ''}${answered ? ' is-answered' : ''}`}
                    onClick={() => setCurrentIndex(idx)}
                    aria-current={active ? 'step' : undefined}
                  >
                    <span className="assessment-sidebar__item-num">Q{question.id}</span>
                    <span className="assessment-sidebar__item-info">
                      <strong>{question.title}</strong>
                      <small>{question.type === 'multiple-choice' ? '객관식' : '주관식'}</small>
                    </span>
                    <span className="assessment-sidebar__item-badges">
                      {flagged && (
                        <span className="assessment-dot assessment-dot--flag" title="검토 표시" />
                      )}
                      {answered && (
                        <span
                          className="assessment-dot assessment-dot--done"
                          title="응답 완료"
                        />
                      )}
                    </span>
                  </button>
                );
              })
            )}
          </nav>

          <div className="assessment-sidebar__footer">
            <button
              type="button"
              className="assessment-sidebar__back"
              onClick={() => navigate('/')}
            >
              ← 대시보드로 돌아가기
            </button>
          </div>
        </aside>
      )}

      {/* 가운데: 문제 영역 (상) + 답안 영역 (하) */}
      <div className="assessment-center">
        {/* 문제 영역 */}
        <section className="assessment-question-pane" aria-label="문제 영역">
          <header className="assessment-pane-header">
            <div className="assessment-pane-header__left">
              {!sidebarOpen && (
                <button
                  type="button"
                  className="assessment-sidebar-reopen"
                  onClick={() => setSidebarOpen(true)}
                  aria-label="사이드바 열기"
                >
                  ▶ 메뉴
                </button>
              )}
              <span className="assessment-q-badge">문항 {currentQuestion.id}</span>
              <span
                className={`assessment-type-badge assessment-type-badge--${currentQuestion.type}`}
              >
                {currentQuestion.type === 'multiple-choice' ? '객관식' : '주관식'}
              </span>
              <span className="assessment-section-tag">{currentQuestion.section}</span>
            </div>

            <div className="assessment-pane-header__right">
              <span className="assessment-points">{currentQuestion.points}점</span>
              <button
                type="button"
                className={`assessment-flag-btn${isCurrentFlagged ? ' is-flagged' : ''}`}
                onClick={handleToggleFlag}
              >
                {isCurrentFlagged ? '★ 검토 표시됨' : '☆ 나중에 보기'}
              </button>
            </div>
          </header>

          <div className="assessment-question-body">
            <div className="assessment-zone-label">문제 영역</div>
            <h2 className="assessment-question-title">{currentQuestion.title}</h2>
            <p className="assessment-question-prompt">{currentQuestion.prompt}</p>

            {currentQuestion.referenceNote && (
              <div className="assessment-reference-box">
                <span className="assessment-reference-box__label">참고 자료 영역</span>
                <p>{currentQuestion.referenceNote}</p>
              </div>
            )}
          </div>
        </section>

        {/* 답안 영역 */}
        <section className="assessment-answer-pane" aria-label="답안 영역">
          <div className="assessment-answer-header">
            <div className="assessment-zone-label">답안 영역</div>
            <div className="assessment-answer-header__actions">
              <span className="assessment-answer-status">
                {isAnswered(currentQuestion.id) ? '답안 입력됨' : '미응답'}
              </span>
              {isAnswered(currentQuestion.id) && (
                <button
                  type="button"
                  className="assessment-clear-btn"
                  onClick={handleClearCurrentAnswer}
                >
                  답안 지우기
                </button>
              )}
            </div>
          </div>

          <div className="assessment-answer-body">
            {currentQuestion.type === 'multiple-choice' && currentQuestion.options ? (
              <div className="assessment-options" role="radiogroup" aria-label="객관식 보기">
                {currentQuestion.options.map((option) => {
                  const selected = currentAnswer === option.key;
                  return (
                    <button
                      key={option.key}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      className={`assessment-option-card${selected ? ' is-selected' : ''}`}
                      onClick={() => handleSelectAnswer(option.key)}
                    >
                      <span className="assessment-option-card__key">{option.key}</span>
                      <span className="assessment-option-card__label">{option.label}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="assessment-subjective">
                <textarea
                  className="assessment-textarea"
                  value={currentAnswer}
                  onChange={(event) => handleSelectAnswer(event.target.value)}
                  placeholder={currentQuestion.placeholder ?? '여기에 답안을 입력하세요...'}
                  aria-label="주관식 답안 입력"
                />
                <div className="assessment-subjective__footer">
                  <span>주관식 / 서술형 답안 입력 틀</span>
                  <span>{currentAnswer.length}자</span>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* 오른쪽: 문항 번호판 (상) + 버튼 영역 (하) */}
      <aside className="assessment-right-panel" aria-label="문항 이동 및 제출 패널">
        <div className="assessment-nav-pane">
          <div className="assessment-nav-header">
            <h2>문항 번호</h2>
            <span>
              {answeredCount}/{totalCount} 완료
            </span>
          </div>

          <div className="assessment-number-grid" role="list" aria-label="문항 번호 선택">
            {SAMPLE_QUESTIONS.map((question, idx) => {
              const active = idx === currentIndex;
              const answered = isAnswered(question.id);
              const flagged = flaggedIds.includes(question.id);

              return (
                <button
                  key={question.id}
                  type="button"
                  className={`assessment-num-btn${active ? ' is-current' : ''}${answered ? ' is-answered' : ''}${flagged ? ' is-flagged' : ''}`}
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`${question.id}번 문항으로 이동`}
                  aria-current={active ? 'step' : undefined}
                >
                  {question.id}
                </button>
              );
            })}
          </div>

          <div className="assessment-legend" aria-label="문항 상태 범례">
            <span>
              <i className="assessment-legend__swatch is-current" />
              현재
            </span>
            <span>
              <i className="assessment-legend__swatch is-answered" />
              응답
            </span>
            <span>
              <i className="assessment-legend__swatch is-flagged" />
              검토
            </span>
            <span>
              <i className="assessment-legend__swatch" />
              미응답
            </span>
          </div>

          {submitted && (
            <div className="assessment-submitted-banner" role="status">
              <strong>제출 미리보기 완료</strong>
              <p>
                {totalCount}문항 중 {answeredCount}문항 응답 상태입니다. (현재 틀 단계로 서버에
                저장되지 않습니다.)
              </p>
              <button type="button" onClick={handleResetDemo}>
                입력 초기화
              </button>
            </div>
          )}
        </div>

        <div className="assessment-action-pane">
          <div className="assessment-action-row">
            <button
              type="button"
              className="assessment-btn assessment-btn--secondary"
              onClick={handlePrev}
              disabled={currentIndex === 0}
            >
              ← 이전 문제
            </button>
            <button
              type="button"
              className="assessment-btn assessment-btn--secondary"
              onClick={handleNext}
              disabled={currentIndex === totalCount - 1}
            >
              다음 문제 →
            </button>
          </div>

          <button
            type="button"
            className="assessment-btn assessment-btn--outline"
            onClick={handleToggleFlag}
          >
            {isCurrentFlagged ? '검토 표시 해제' : '현재 문항 검토 표시'}
          </button>

          <button
            type="button"
            className="assessment-btn assessment-btn--primary"
            onClick={() => setShowSubmitModal(true)}
          >
            답안 제출
          </button>
        </div>
      </aside>

      {showSubmitModal && (
        <div
          className="assessment-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="assessment-submit-title"
        >
          <div className="assessment-modal">
            <h3 id="assessment-submit-title">역량 평가 답안 제출 (미리보기)</h3>
            <p>
              전체 <strong>{totalCount}</strong>문항 중 <strong>{answeredCount}</strong>문항에
              답안을 입력했습니다.
              {totalCount - answeredCount > 0 && (
                <>
                  {' '}
                  (미응답 <strong>{totalCount - answeredCount}</strong>문항)
                </>
              )}
            </p>
            <p className="assessment-modal__note">
              현재는 레이아웃 틀 확인 단계이므로 실제 서버 제출이나 채점은 수행되지 않습니다.
            </p>
            <div className="assessment-modal__actions">
              <button
                type="button"
                className="assessment-btn assessment-btn--secondary"
                onClick={() => setShowSubmitModal(false)}
              >
                계속 작성
              </button>
              <button
                type="button"
                className="assessment-btn assessment-btn--primary"
                onClick={handleConfirmSubmit}
              >
                제출 확인
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CompetencyAssessment;
