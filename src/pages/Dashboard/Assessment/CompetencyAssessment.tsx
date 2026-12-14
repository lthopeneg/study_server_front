import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../../services/api';
import './CompetencyAssessment.css';

type QuestionType = 'multiple-choice' | 'subjective';
type AssessmentMode = 'round' | 'random';
type QuestionTypeFilter = 'all' | 'multiple-choice' | 'subjective';

interface RoundSummary {
  round_no: number;
  round_label: string;
  question_count: number;
}

interface AttemptSummary {
  id: number;
  exam_slug: string;
  exam_title: string;
  mode: AssessmentMode;
  mode_label: string;
  earned_points: number;
  total_points: number;
  correct_count: number;
  total_count: number;
  submitted_at: string | null;
}

interface ExamSummary {
  id: number;
  slug: string;
  code: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  total_questions: number;
  multiple_choice_count: number;
  subjective_count: number;
  rounds: RoundSummary[];
  latest_attempt: AttemptSummary | null;
}

interface SessionQuestion {
  id: number;
  source_key: string;
  round_no: number;
  round_label: string;
  question_no: number;
  type: QuestionType;
  origin_type: 'past-based' | 'variant';
  category: string;
  points: number;
  title: string;
  prompt: string;
  code_snippet: { language: string; code: string } | null;
  options: { key: string; label: string }[] | null;
  placeholder: string | null;
}

interface GradedQuestionResult {
  is_correct: boolean;
  correct_option_keys: string[];
  answer_label: string;
  explanation: string;
}

interface SubmissionGrade {
  earned_points: number;
  total_points: number;
  correct_count: number;
  total_count: number;
  results: Record<string, GradedQuestionResult>;
  attempt: AttemptSummary;
}

const RANDOM_COUNT_OPTIONS = [10, 20, 30, 40] as const;

const CompetencyAssessment = () => {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const [exams, setExams] = useState<ExamSummary[]>([]);
  const [examsLoading, setExamsLoading] = useState(true);
  const [examsError, setExamsError] = useState<string | null>(null);

  const [activeExamSlug, setActiveExamSlug] = useState<string>('');
  const [mode, setMode] = useState<AssessmentMode>('round');
  const [selectedRoundNo, setSelectedRoundNo] = useState<number>(1);
  const [randomCount, setRandomCount] = useState<number>(10);
  const [typeFilter, setTypeFilter] = useState<QuestionTypeFilter>('all');

  const [sessionModeLabel, setSessionModeLabel] = useState<string>('');
  const [questions, setQuestions] = useState<SessionQuestion[]>([]);
  const [sessionLoading, setSessionLoading] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [flaggedIds, setFlaggedIds] = useState<number[]>([]);
  const [grade, setGrade] = useState<SubmissionGrade | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showSubmitModal, setShowSubmitModal] = useState(false);

  const [examsAttemptKey, setExamsAttemptKey] = useState(0);
  const [sessionDrawKey, setSessionDrawKey] = useState(0);

  const currentExam = useMemo(
    () => exams.find((exam) => exam.slug === activeExamSlug) ?? exams[0] ?? null,
    [exams, activeExamSlug],
  );

  const effectiveRoundNo = useMemo(() => {
    if (!currentExam) return selectedRoundNo;
    return currentExam.rounds.some((r) => r.round_no === selectedRoundNo)
      ? selectedRoundNo
      : (currentExam.rounds[0]?.round_no ?? 1);
  }, [currentExam, selectedRoundNo]);

  const effectiveTypeFilter: QuestionTypeFilter = useMemo(() => {
    if (!currentExam) return typeFilter;
    return typeFilter === 'subjective' && currentExam.subjective_count === 0 ? 'all' : typeFilter;
  }, [currentExam, typeFilter]);

  useEffect(() => {
    const controller = new AbortController();
    api
      .get('/api/admin/assessments/exams', { signal: controller.signal })
      .then((response) => {
        const list: ExamSummary[] = response.data?.data ?? [];
        setExams(list);
        setExamsError(null);
        if (list.length > 0) {
          setActiveExamSlug((prev) =>
            prev && list.some((item) => item.slug === prev) ? prev : list[0].slug,
          );
        }
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        console.error('역량 평가 시험 목록 조회 실패:', error);
        setExamsError('시험 목록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.');
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setExamsLoading(false);
        }
      });
    return () => controller.abort();
  }, [examsAttemptKey]);

  const activeExamSlugForSession = currentExam?.slug ?? '';

  useEffect(() => {
    if (!activeExamSlugForSession) return;
    const controller = new AbortController();
    const params: Record<string, string | number> = {
      mode,
      question_type: effectiveTypeFilter,
    };
    if (mode === 'round') {
      params.round_no = effectiveRoundNo;
    } else {
      params.count = randomCount;
    }

    api
      .get(`/api/admin/assessments/exams/${activeExamSlugForSession}/session`, {
        params,
        signal: controller.signal,
      })
      .then((response) => {
        const payload = response.data?.data;
        const loadedQuestions: SessionQuestion[] = payload?.questions ?? [];
        setQuestions(loadedQuestions);
        setSessionModeLabel(payload?.mode_label ?? '');
        setSessionError(null);
        setSubmitError(null);
        setShowSubmitModal(false);
        setCurrentIndex(0);
        setAnswers({});
        setFlaggedIds([]);
        setGrade(null);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        console.error('역량 평가 문항 로드 실패:', error);
        setQuestions([]);
        setSessionError('문항을 불러오지 못했습니다. 다른 회차나 조건을 선택해 주세요.');
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setSessionLoading(false);
        }
      });

    return () => controller.abort();
  }, [
    activeExamSlugForSession,
    mode,
    effectiveRoundNo,
    randomCount,
    effectiveTypeFilter,
    sessionDrawKey,
  ]);

  const handleRetryFetchExams = useCallback(() => {
    setExamsLoading(true);
    setExamsError(null);
    setExamsAttemptKey((prev) => prev + 1);
  }, []);

  const currentQuestion = questions[currentIndex] ?? null;
  const currentAnswer = currentQuestion ? (answers[currentQuestion.id] ?? '') : '';
  const isCurrentFlagged = currentQuestion ? flaggedIds.includes(currentQuestion.id) : false;
  const isSubmitted = grade !== null;
  const currentGradeResult =
    grade && currentQuestion ? (grade.results[String(currentQuestion.id)] ?? null) : null;

  const isAnswered = (questionId: number) => (answers[questionId] ?? '').trim().length > 0;
  const answeredCount = questions.filter((q) => isAnswered(q.id)).length;
  const totalCount = questions.length;
  const progressPercent = totalCount > 0 ? Math.round((answeredCount / totalCount) * 100) : 0;

  const handleSelectExam = (slug: string) => {
    setSessionLoading(true);
    setActiveExamSlug(slug);
    setSelectedRoundNo(1);
    setTypeFilter('all');
  };

  const handleSelectAnswer = (value: string) => {
    if (!currentQuestion || isSubmitted) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: value }));
  };

  const handleClearCurrentAnswer = () => {
    if (!currentQuestion || isSubmitted) return;
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[currentQuestion.id];
      return next;
    });
  };

  const handleToggleFlag = () => {
    if (!currentQuestion) return;
    setFlaggedIds((prev) =>
      prev.includes(currentQuestion.id)
        ? prev.filter((id) => id !== currentQuestion.id)
        : [...prev, currentQuestion.id],
    );
  };

  const handlePrev = () => setCurrentIndex((prev) => Math.max(0, prev - 1));
  const handleNext = () => setCurrentIndex((prev) => Math.min(totalCount - 1, prev + 1));

  const handleConfirmSubmit = async () => {
    if (!currentExam || questions.length === 0 || isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const answersPayload: Record<string, string> = {};
      for (const q of questions) {
        if (answers[q.id]) {
          answersPayload[String(q.id)] = answers[q.id];
        }
      }
      const response = await api.post(`/api/admin/assessments/exams/${currentExam.slug}/submit`, {
        mode,
        mode_label: sessionModeLabel,
        question_ids: questions.map((q) => q.id),
        answers: answersPayload,
      });
      const result: SubmissionGrade = response.data?.data;
      setGrade(result);
      setShowSubmitModal(false);
      if (result?.attempt) {
        setExams((prev) =>
          prev.map((exam) =>
            exam.slug === currentExam.slug ? { ...exam, latest_attempt: result.attempt } : exam,
          ),
        );
      }
    } catch (error) {
      console.error('역량 평가 채점 요청 실패:', error);
      setSubmitError('채점 요청 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRetrySameSet = () => {
    setAnswers({});
    setFlaggedIds([]);
    setGrade(null);
    setCurrentIndex(0);
    setShowSubmitModal(false);
    setSubmitError(null);
  };

  const handleDrawNewRandom = () => {
    if (!currentExam) return;
    setSessionLoading(true);
    if (mode !== 'random') {
      setMode('random');
      return;
    }
    setSessionDrawKey((prev) => prev + 1);
  };

  return (
    <div className={`assessment-shell${sidebarOpen ? '' : ' is-sidebar-collapsed'}`}>
      {/* 왼쪽 사이드바: 자격증 시험 목록 + 회차별/랜덤 출제 설정 */}
      {sidebarOpen && (
        <aside className="assessment-sidebar" aria-label="역량 평가 시험 목록">
          <div className="assessment-sidebar__top">
            <div>
              <span className="assessment-sidebar__eyebrow">CERTIFICATION BANK</span>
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

          <div className="assessment-sidebar__section-head">
            <span>자격증 시험 목록</span>
            <span>{exams.length}종 · DB 연동</span>
          </div>

          <nav className="assessment-sidebar__list" aria-label="시험 선택">
            {examsLoading ? (
              <p className="assessment-sidebar__empty">시험 목록을 불러오는 중...</p>
            ) : examsError ? (
              <div className="assessment-sidebar__error">
                <p>{examsError}</p>
                <button type="button" onClick={handleRetryFetchExams}>
                  다시 시도
                </button>
              </div>
            ) : (
              exams.map((exam) => {
                const active = currentExam?.slug === exam.slug;
                return (
                  <button
                    key={exam.slug}
                    type="button"
                    className={`assessment-sidebar__item${active ? ' is-active' : ''}`}
                    onClick={() => handleSelectExam(exam.slug)}
                    aria-current={active ? 'page' : undefined}
                  >
                    <span className="assessment-sidebar__item-num">{exam.code}</span>
                    <span className="assessment-sidebar__item-info">
                      <strong>{exam.title}</strong>
                      <small>
                        총 {exam.total_questions}문항 · 객{exam.multiple_choice_count}
                        {exam.subjective_count > 0 ? `/주${exam.subjective_count}` : ''}
                      </small>
                    </span>
                    <span className="assessment-sidebar__item-status">
                      {exam.latest_attempt ? (
                        <span className="assessment-exam-pill is-done">
                          {exam.latest_attempt.earned_points}/{exam.latest_attempt.total_points}
                        </span>
                      ) : (
                        <span className="assessment-exam-pill">{exam.rounds.length}회</span>
                      )}
                    </span>
                  </button>
                );
              })
            )}
          </nav>

          {/* 출제 모드 설정 (회차별 / 랜덤) */}
          {currentExam && (
            <div className="assessment-mode-panel">
              <div className="assessment-mode-tabs" role="tablist" aria-label="출제 방식 선택">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'round'}
                  className={`assessment-mode-tab${mode === 'round' ? ' is-active' : ''}`}
                  onClick={() => {
                    setSessionLoading(true);
                    setMode('round');
                  }}
                >
                  회차별 풀기
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'random'}
                  className={`assessment-mode-tab${mode === 'random' ? ' is-active' : ''}`}
                  onClick={() => {
                    setSessionLoading(true);
                    setMode('random');
                  }}
                >
                  랜덤 출제
                </button>
              </div>

              {mode === 'round' ? (
                <div className="assessment-round-grid">
                  {currentExam.rounds.map((round) => (
                    <button
                      key={round.round_no}
                      type="button"
                      className={`assessment-chip${effectiveRoundNo === round.round_no ? ' is-active' : ''}`}
                      onClick={() => {
                        setSessionLoading(true);
                        setSelectedRoundNo(round.round_no);
                      }}
                      title={round.round_label}
                    >
                      {round.round_no}회차 ({round.question_count})
                    </button>
                  ))}
                </div>
              ) : (
                <div className="assessment-random-controls">
                  <div className="assessment-chip-row" aria-label="랜덤 문항 수">
                    {RANDOM_COUNT_OPTIONS.map((countOpt) => {
                      const label =
                        countOpt >= currentExam.total_questions ? '전체' : `${countOpt}문항`;
                      return (
                        <button
                          key={countOpt}
                          type="button"
                          className={`assessment-chip${randomCount === countOpt ? ' is-active' : ''}`}
                          onClick={() => {
                            setSessionLoading(true);
                            setRandomCount(countOpt);
                          }}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  {currentExam.subjective_count > 0 && (
                    <div className="assessment-chip-row" aria-label="문항 유형 필터">
                      {(
                        [
                          { id: 'all', label: '전체' },
                          { id: 'multiple-choice', label: '객관식' },
                          { id: 'subjective', label: '주관식' },
                        ] as const
                      ).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className={`assessment-chip${effectiveTypeFilter === item.id ? ' is-active' : ''}`}
                          onClick={() => {
                            setSessionLoading(true);
                            setTypeFilter(item.id);
                          }}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    className="assessment-draw-btn"
                    onClick={handleDrawNewRandom}
                    disabled={sessionLoading}
                  >
                    새 랜덤 세트 뽑기
                  </button>
                </div>
              )}

              <div className="assessment-sidebar__summary">
                <div className="assessment-sidebar__summary-row">
                  <span>현재 세트 진행률</span>
                  <strong>
                    {answeredCount} / {totalCount}
                  </strong>
                </div>
                <div className="assessment-progress-bar" aria-hidden="true">
                  <span style={{ width: `${progressPercent}%` }} />
                </div>
                {currentExam.latest_attempt && (
                  <div className="assessment-sidebar__meta">
                    <span>최근 기록</span>
                    <span>
                      {currentExam.latest_attempt.correct_count}/
                      {currentExam.latest_attempt.total_count} 정답 (
                      {currentExam.latest_attempt.earned_points}점)
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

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
              {currentExam && <span className="assessment-exam-badge">{currentExam.title}</span>}
              {currentQuestion && (
                <>
                  <span className="assessment-q-badge">
                    문항 {currentIndex + 1} / {totalCount}
                  </span>
                  <span
                    className={`assessment-type-badge assessment-type-badge--${currentQuestion.type}`}
                  >
                    {currentQuestion.type === 'multiple-choice' ? '객관식' : '주관식'}
                  </span>
                  <span className="assessment-origin-badge">
                    {currentQuestion.origin_type === 'past-based' ? '기출 유형' : '자체 변형'}
                  </span>
                  <span className="assessment-section-tag">{currentQuestion.category}</span>
                </>
              )}
            </div>

            {currentQuestion && (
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
            )}
          </header>

          <div className="assessment-question-body">
            <div className="assessment-zone-label">
              문제 영역{sessionModeLabel ? ` · ${sessionModeLabel}` : ''}
            </div>

            {sessionLoading || examsLoading ? (
              <p className="assessment-state-msg">문항을 불러오고 있습니다...</p>
            ) : sessionError ? (
              <p className="assessment-state-msg is-error">{sessionError}</p>
            ) : currentQuestion ? (
              <>
                <h2 className="assessment-question-title">{currentQuestion.title}</h2>
                <p className="assessment-question-prompt">{currentQuestion.prompt}</p>

                {currentQuestion.code_snippet && (
                  <div className="assessment-code-wrap">
                    <div className="assessment-code-header">
                      <span>{currentQuestion.code_snippet.language}</span>
                    </div>
                    <pre className="assessment-code-block">
                      <code>{currentQuestion.code_snippet.code}</code>
                    </pre>
                  </div>
                )}
              </>
            ) : (
              <p className="assessment-state-msg">표시할 문항이 없습니다.</p>
            )}
          </div>
        </section>

        {/* 답안 영역 */}
        <section className="assessment-answer-pane" aria-label="답안 영역">
          <div className="assessment-answer-header">
            <div className="assessment-zone-label">답안 영역</div>
            {currentQuestion && (
              <div className="assessment-answer-header__actions">
                <span className="assessment-answer-status">
                  {isSubmitted && currentGradeResult
                    ? currentGradeResult.is_correct
                      ? '채점 결과: 정답'
                      : '채점 결과: 오답'
                    : isAnswered(currentQuestion.id)
                      ? '답안 입력됨'
                      : '미응답'}
                </span>
                {!isSubmitted && isAnswered(currentQuestion.id) && (
                  <button
                    type="button"
                    className="assessment-clear-btn"
                    onClick={handleClearCurrentAnswer}
                  >
                    답안 지우기
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="assessment-answer-body">
            {currentQuestion ? (
              <>
                {currentQuestion.type === 'multiple-choice' && currentQuestion.options ? (
                  <div className="assessment-options" role="radiogroup" aria-label="객관식 보기">
                    {currentQuestion.options.map((option) => {
                      const selected = currentAnswer === option.key;
                      const isCorrectOption = Boolean(
                        currentGradeResult?.correct_option_keys.includes(option.key),
                      );
                      const gradeClass = isSubmitted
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
                          disabled={isSubmitted}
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
                      readOnly={isSubmitted}
                      onChange={(event) => handleSelectAnswer(event.target.value)}
                      placeholder={currentQuestion.placeholder ?? '여기에 답안을 입력하세요...'}
                      aria-label="주관식 답안 입력"
                    />
                    <div className="assessment-subjective__footer">
                      <span>단답형 · 대소문자 및 공백 차이는 서버 채점 시 자동 보정됩니다.</span>
                      <span>{currentAnswer.length}자</span>
                    </div>
                  </div>
                )}

                {isSubmitted && currentGradeResult && (
                  <div
                    className={`assessment-review-box${currentGradeResult.is_correct ? ' is-correct' : ' is-wrong'}`}
                    role="status"
                  >
                    <div className="assessment-review-box__head">
                      <strong>
                        {currentGradeResult.is_correct ? '✓ 정답입니다' : '✕ 오답입니다'}
                      </strong>
                      <span>정답: {currentGradeResult.answer_label}</span>
                    </div>
                    <p>{currentGradeResult.explanation}</p>
                  </div>
                )}
              </>
            ) : null}
          </div>
        </section>
      </div>

      {/* 오른쪽: 문항 번호판 (상) + 버튼 영역 (하) */}
      <aside className="assessment-right-panel" aria-label="문항 이동 및 제출 패널">
        <div className="assessment-nav-pane">
          <div className="assessment-nav-header">
            <h2>{currentExam ? `${currentExam.title} 문항` : '문항 번호'}</h2>
            <span>
              {isSubmitted && grade
                ? `${grade.correct_count}/${grade.total_count} 정답`
                : `${answeredCount}/${totalCount} 완료`}
            </span>
          </div>

          {sessionModeLabel && <p className="assessment-exam-desc">{sessionModeLabel}</p>}

          <div className="assessment-number-grid" role="list" aria-label="문항 번호 선택">
            {questions.map((question, idx) => {
              const active = idx === currentIndex;
              const answered = isAnswered(question.id);
              const flagged = flaggedIds.includes(question.id);
              const qResult = grade?.results[String(question.id)];

              const stateClass =
                isSubmitted && qResult
                  ? qResult.is_correct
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
                  aria-label={`${idx + 1}번 문항으로 이동`}
                  aria-current={active ? 'step' : undefined}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="assessment-legend" aria-label="문항 상태 범례">
            <span>
              <i className="assessment-legend__swatch is-current" />
              현재
            </span>
            {isSubmitted ? (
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
            {!isSubmitted && (
              <span>
                <i className="assessment-legend__swatch" />
                미응답
              </span>
            )}
          </div>

          {isSubmitted && grade && (
            <div className="assessment-submitted-banner" role="status">
              <strong>
                서버 채점 완료: {grade.earned_points} / {grade.total_points}점
              </strong>
              <p>
                {grade.total_count}문항 중 {grade.correct_count}문항 정답입니다. 응시 기록이 DB에
                저장되었습니다.
              </p>
              <div className="assessment-submitted-banner__actions">
                <button type="button" onClick={handleRetrySameSet}>
                  다시 풀기
                </button>
                {mode === 'random' && (
                  <button type="button" onClick={handleDrawNewRandom}>
                    새 랜덤 세트
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="assessment-action-pane">
          <div className="assessment-action-row">
            <button
              type="button"
              className="assessment-btn assessment-btn--secondary"
              onClick={handlePrev}
              disabled={currentIndex === 0 || totalCount === 0}
            >
              ← 이전 문제
            </button>
            <button
              type="button"
              className="assessment-btn assessment-btn--secondary"
              onClick={handleNext}
              disabled={currentIndex >= totalCount - 1 || totalCount === 0}
            >
              다음 문제 →
            </button>
          </div>

          <button
            type="button"
            className="assessment-btn assessment-btn--outline"
            onClick={handleToggleFlag}
            disabled={!currentQuestion}
          >
            {isCurrentFlagged ? '검토 표시 해제' : '현재 문항 검토 표시'}
          </button>

          {isSubmitted ? (
            <button
              type="button"
              className="assessment-btn assessment-btn--primary"
              onClick={mode === 'random' ? handleDrawNewRandom : handleRetrySameSet}
            >
              {mode === 'random' ? '새 랜덤 세트 풀기' : '같은 회차 다시 풀기'}
            </button>
          ) : (
            <button
              type="button"
              className="assessment-btn assessment-btn--primary"
              onClick={() => setShowSubmitModal(true)}
              disabled={totalCount === 0 || sessionLoading}
            >
              답안 제출 · 서버 채점
            </button>
          )}
        </div>
      </aside>

      {showSubmitModal && currentExam && (
        <div
          className="assessment-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="assessment-submit-title"
        >
          <div className="assessment-modal">
            <h3 id="assessment-submit-title">
              {currentExam.title} ({sessionModeLabel}) 제출
            </h3>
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
              제출하면 서버에서 채점 후 점수를 DB에 기록하고 문항별 정답과 해설을 표시합니다.
            </p>
            {submitError && <p className="assessment-modal__error">{submitError}</p>}
            <div className="assessment-modal__actions">
              <button
                type="button"
                className="assessment-btn assessment-btn--secondary"
                onClick={() => setShowSubmitModal(false)}
                disabled={isSubmitting}
              >
                계속 작성
              </button>
              <button
                type="button"
                className="assessment-btn assessment-btn--primary"
                onClick={() => void handleConfirmSubmit()}
                disabled={isSubmitting}
              >
                {isSubmitting ? '채점 중...' : '제출하고 채점'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CompetencyAssessment;
