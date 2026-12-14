import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ASSESSMENT_EXAMS,
  type AssessmentExam,
  type AssessmentQuestion,
} from '../../../data/assessmentExams';
import './CompetencyAssessment.css';

const EMPTY_ANSWERS: Record<number, string> = {};
const EMPTY_FLAGS: number[] = [];

const normalizeAnswer = (value: string) => value.trim().replace(/\s+/g, ' ').toLowerCase();

const isQuestionCorrect = (question: AssessmentQuestion, userAnswer: string) => {
  const normalized = normalizeAnswer(userAnswer);
  if (!normalized) return false;
  return question.acceptedAnswers.some((accepted) => normalizeAnswer(accepted) === normalized);
};

const CompetencyAssessment = () => {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeExamId, setActiveExamId] = useState<string>(ASSESSMENT_EXAMS[0].id);
  const [questionIndexByExam, setQuestionIndexByExam] = useState<Record<string, number>>({});
  const [answersByExam, setAnswersByExam] = useState<Record<string, Record<number, string>>>({});
  const [flaggedByExam, setFlaggedByExam] = useState<Record<string, number[]>>({});
  const [submittedByExam, setSubmittedByExam] = useState<Record<string, boolean>>({});
  const [showSubmitModal, setShowSubmitModal] = useState(false);

  const currentExam = useMemo(
    () => ASSESSMENT_EXAMS.find((exam) => exam.id === activeExamId) ?? ASSESSMENT_EXAMS[0],
    [activeExamId],
  );
  const currentIndex = questionIndexByExam[currentExam.id] ?? 0;
  const currentExamAnswers = answersByExam[currentExam.id] ?? EMPTY_ANSWERS;
  const currentExamFlags = flaggedByExam[currentExam.id] ?? EMPTY_FLAGS;
  const isCurrentExamSubmitted = Boolean(submittedByExam[currentExam.id]);

  const currentQuestion = currentExam.questions[currentIndex];
  const currentAnswer = currentExamAnswers[currentQuestion.id] ?? '';
  const isCurrentFlagged = currentExamFlags.includes(currentQuestion.id);

  const getExamAnsweredCount = (exam: AssessmentExam) => {
    const examAnswers = answersByExam[exam.id] ?? EMPTY_ANSWERS;
    return exam.questions.filter((q) => (examAnswers[q.id] ?? '').trim().length > 0).length;
  };

  const getExamScoreSummary = (exam: AssessmentExam) => {
    const examAnswers = answersByExam[exam.id] ?? EMPTY_ANSWERS;
    let earnedPoints = 0;
    let totalPoints = 0;
    let correctCount = 0;

    for (const q of exam.questions) {
      totalPoints += q.points;
      if (isQuestionCorrect(q, examAnswers[q.id] ?? '')) {
        earnedPoints += q.points;
        correctCount += 1;
      }
    }

    return { earnedPoints, totalPoints, correctCount };
  };

  const isAnswered = (questionId: number) =>
    (currentExamAnswers[questionId] ?? '').trim().length > 0;

  const answeredCount = currentExam.questions.filter((q) => isAnswered(q.id)).length;
  const totalCount = currentExam.questions.length;
  const progressPercent = Math.round((answeredCount / totalCount) * 100);
  const currentScoreSummary = getExamScoreSummary(currentExam);
  const isCurrentCorrect = isQuestionCorrect(currentQuestion, currentAnswer);

  const setCurrentIndex = (nextIndex: number) => {
    setQuestionIndexByExam((prev) => ({
      ...prev,
      [currentExam.id]: nextIndex,
    }));
  };

  const handleSelectExam = (examId: string) => {
    setActiveExamId(examId);
    setShowSubmitModal(false);
  };

  const handleSelectAnswer = (value: string) => {
    if (isCurrentExamSubmitted) return;
    setAnswersByExam((prev) => ({
      ...prev,
      [currentExam.id]: {
        ...(prev[currentExam.id] ?? EMPTY_ANSWERS),
        [currentQuestion.id]: value,
      },
    }));
  };

  const handleClearCurrentAnswer = () => {
    if (isCurrentExamSubmitted) return;
    setAnswersByExam((prev) => {
      const nextExamAnswers = { ...(prev[currentExam.id] ?? EMPTY_ANSWERS) };
      delete nextExamAnswers[currentQuestion.id];
      return {
        ...prev,
        [currentExam.id]: nextExamAnswers,
      };
    });
  };

  const handleToggleFlag = () => {
    setFlaggedByExam((prev) => {
      const prevFlags = prev[currentExam.id] ?? EMPTY_FLAGS;
      const nextFlags = prevFlags.includes(currentQuestion.id)
        ? prevFlags.filter((id) => id !== currentQuestion.id)
        : [...prevFlags, currentQuestion.id];
      return {
        ...prev,
        [currentExam.id]: nextFlags,
      };
    });
  };

  const handlePrev = () => {
    setCurrentIndex(Math.max(0, currentIndex - 1));
  };

  const handleNext = () => {
    setCurrentIndex(Math.min(totalCount - 1, currentIndex + 1));
  };

  const handleConfirmSubmit = () => {
    setSubmittedByExam((prev) => ({ ...prev, [currentExam.id]: true }));
    setShowSubmitModal(false);
  };

  const handleResetCurrentExam = () => {
    setAnswersByExam((prev) => ({ ...prev, [currentExam.id]: {} }));
    setFlaggedByExam((prev) => ({ ...prev, [currentExam.id]: [] }));
    setSubmittedByExam((prev) => ({ ...prev, [currentExam.id]: false }));
    setCurrentIndex(0);
    setShowSubmitModal(false);
  };

  return (
    <div className={`assessment-shell${sidebarOpen ? '' : ' is-sidebar-collapsed'}`}>
      {/* 왼쪽 사이드바: 정보처리기사 · SQLD · ADsP 시험 목록 */}
      {sidebarOpen && (
        <aside className="assessment-sidebar" aria-label="역량 평가 시험 목록">
          <div className="assessment-sidebar__top">
            <div>
              <span className="assessment-sidebar__eyebrow">CERTIFICATION ASSESSMENT</span>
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
              <span>{currentExam.title} 진행률</span>
              <strong>
                {answeredCount} / {totalCount}
              </strong>
            </div>
            <div className="assessment-progress-bar" aria-hidden="true">
              <span style={{ width: `${progressPercent}%` }} />
            </div>
            <div className="assessment-sidebar__meta">
              <span>검토 표시 {currentExamFlags.length}문항</span>
              <span>
                {isCurrentExamSubmitted
                  ? `${currentScoreSummary.earnedPoints} / ${currentScoreSummary.totalPoints}점`
                  : '응시 중'}
              </span>
            </div>
          </div>

          <div className="assessment-sidebar__section-head">
            <span>자격증 시험 목록</span>
            <span>총 {ASSESSMENT_EXAMS.length}종</span>
          </div>

          <nav className="assessment-sidebar__list" aria-label="시험 선택">
            {ASSESSMENT_EXAMS.map((exam) => {
              const active = exam.id === currentExam.id;
              const examAnswered = getExamAnsweredCount(exam);
              const examTotal = exam.questions.length;
              const examSubmitted = Boolean(submittedByExam[exam.id]);
              const scoreSummary = examSubmitted ? getExamScoreSummary(exam) : null;

              return (
                <button
                  key={exam.id}
                  type="button"
                  className={`assessment-sidebar__item${active ? ' is-active' : ''}`}
                  onClick={() => handleSelectExam(exam.id)}
                  aria-current={active ? 'page' : undefined}
                >
                  <span className="assessment-sidebar__item-num">{exam.code}</span>
                  <span className="assessment-sidebar__item-info">
                    <strong>{exam.title}</strong>
                    <small>{exam.subtitle}</small>
                  </span>
                  <span className="assessment-sidebar__item-status">
                    {examSubmitted && scoreSummary ? (
                      <span className="assessment-exam-pill is-done">
                        {scoreSummary.earnedPoints}점
                      </span>
                    ) : (
                      <span className="assessment-exam-pill">
                        {examAnswered}/{examTotal}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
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
                  ▶ 시험 목록
                </button>
              )}
              <span className="assessment-exam-badge">{currentExam.title}</span>
              <span className="assessment-q-badge">문항 {currentQuestion.id}</span>
              <span
                className={`assessment-type-badge assessment-type-badge--${currentQuestion.type}`}
              >
                {currentQuestion.type === 'multiple-choice' ? '객관식' : '주관식'}
              </span>
              <span className="assessment-section-tag">{currentQuestion.category}</span>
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

            {currentQuestion.codeSnippet && (
              <div className="assessment-code-wrap">
                <div className="assessment-code-header">
                  <span>{currentQuestion.codeSnippet.language}</span>
                </div>
                <pre className="assessment-code-block">
                  <code>{currentQuestion.codeSnippet.code}</code>
                </pre>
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
                {isCurrentExamSubmitted
                  ? isCurrentCorrect
                    ? '채점 결과: 정답'
                    : '채점 결과: 오답'
                  : isAnswered(currentQuestion.id)
                    ? '답안 입력됨'
                    : '미응답'}
              </span>
              {!isCurrentExamSubmitted && isAnswered(currentQuestion.id) && (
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
                  const isCorrectOption = currentQuestion.acceptedAnswers.includes(option.key);
                  const gradeClass = isCurrentExamSubmitted
                    ? isCorrectOption
                      ? ' is-grade-correct'
                      : selected
                        ? ' is-grade-wrong'
                        : ''
                    : '';

                  return (
                    <button
                      key={option.key}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      disabled={isCurrentExamSubmitted}
                      className={`assessment-option-card${selected ? ' is-selected' : ''}${gradeClass}`}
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
                  readOnly={isCurrentExamSubmitted}
                  onChange={(event) => handleSelectAnswer(event.target.value)}
                  placeholder={currentQuestion.placeholder ?? '여기에 답안을 입력하세요...'}
                  aria-label="주관식 답안 입력"
                />
                <div className="assessment-subjective__footer">
                  <span>단답형 · 대소문자 및 불필요한 공백은 채점 시 자동 보정됩니다.</span>
                  <span>{currentAnswer.length}자</span>
                </div>
              </div>
            )}

            {isCurrentExamSubmitted && (
              <div
                className={`assessment-review-box${isCurrentCorrect ? ' is-correct' : ' is-wrong'}`}
                role="status"
              >
                <div className="assessment-review-box__head">
                  <strong>{isCurrentCorrect ? '✓ 정답입니다' : '✕ 오답입니다'}</strong>
                  <span>정답: {currentQuestion.answerLabel}</span>
                </div>
                <p>{currentQuestion.explanation}</p>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* 오른쪽: 문항 번호판 (상) + 버튼 영역 (하) */}
      <aside className="assessment-right-panel" aria-label="문항 이동 및 제출 패널">
        <div className="assessment-nav-pane">
          <div className="assessment-nav-header">
            <h2>{currentExam.title} 문항</h2>
            <span>
              {isCurrentExamSubmitted
                ? `${currentScoreSummary.correctCount}/${totalCount} 정답`
                : `${answeredCount}/${totalCount} 완료`}
            </span>
          </div>

          <p className="assessment-exam-desc">{currentExam.description}</p>

          <div className="assessment-number-grid" role="list" aria-label="문항 번호 선택">
            {currentExam.questions.map((question, idx) => {
              const active = idx === currentIndex;
              const answered = isAnswered(question.id);
              const flagged = currentExamFlags.includes(question.id);
              const correct = isQuestionCorrect(question, currentExamAnswers[question.id] ?? '');

              const stateClass = isCurrentExamSubmitted
                ? correct
                  ? ' is-correct'
                  : ' is-wrong'
                : answered
                  ? ' is-answered'
                  : '';

              return (
                <button
                  key={question.id}
                  type="button"
                  className={`assessment-num-btn${active ? ' is-current' : ''}${stateClass}${flagged ? ' is-flagged' : ''}`}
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
            {isCurrentExamSubmitted ? (
              <>
                <span>
                  <i className="assessment-legend__swatch is-answered" />
                  정답
                </span>
                <span>
                  <i className="assessment-legend__swatch is-wrong" />
                  오답
                </span>
              </>
            ) : (
              <span>
                <i className="assessment-legend__swatch is-answered" />
                응답
              </span>
            )}
            <span>
              <i className="assessment-legend__swatch is-flagged" />
              검토
            </span>
            {!isCurrentExamSubmitted && (
              <span>
                <i className="assessment-legend__swatch" />
                미응답
              </span>
            )}
          </div>

          {isCurrentExamSubmitted && (
            <div className="assessment-submitted-banner" role="status">
              <strong>
                {currentExam.title} 채점 완료: {currentScoreSummary.earnedPoints} /{' '}
                {currentScoreSummary.totalPoints}점
              </strong>
              <p>
                {totalCount}문항 중 {currentScoreSummary.correctCount}문항 정답입니다. 각 문항을
                클릭해 정답과 해설을 확인하세요.
              </p>
              <button type="button" onClick={handleResetCurrentExam}>
                이 시험 다시 풀기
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

          {isCurrentExamSubmitted ? (
            <button
              type="button"
              className="assessment-btn assessment-btn--primary"
              onClick={handleResetCurrentExam}
            >
              이 시험 다시 풀기
            </button>
          ) : (
            <button
              type="button"
              className="assessment-btn assessment-btn--primary"
              onClick={() => setShowSubmitModal(true)}
            >
              답안 제출 · 채점
            </button>
          )}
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
            <h3 id="assessment-submit-title">{currentExam.title} 답안 제출 및 채점</h3>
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
              제출하면 즉시 자동 채점되며 문항별 정답과 해설을 확인할 수 있습니다. (현재는
              브라우저 메모리에서만 동작하며 서버 DB에는 저장되지 않습니다.)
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
                제출하고 채점
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CompetencyAssessment;
