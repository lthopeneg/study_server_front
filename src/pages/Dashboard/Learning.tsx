import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  WEAKNESS_CATEGORIES,
  findTopic,
  getTopicsByTrack,
  owaspTopics,
  weaknessTopics,
  type LearningPageMode,
  type LearningTopic,
  type LearningTrackId,
} from '../../data/learning';
import LearningLabStudio from './Learning/LearningLabStudio';
import LearningTheoryView from './Learning/LearningTheoryView';
import './Learning.css';

const STORAGE_KEY = 'scs_learning_completed_v2';

const loadCompletedIds = (): string[] => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
};

const Learning = () => {
  const navigate = useNavigate();
  const params = useParams<{ track?: string; topicId?: string; mode?: string }>();

  const currentTopic = useMemo(
    () => findTopic(params.track, params.topicId),
    [params.track, params.topicId],
  );
  const currentMode: LearningPageMode = params.mode === 'lab' ? 'lab' : 'theory';
  const activeTrack: LearningTrackId = currentTopic.track;

  const [completedIds, setCompletedIds] = useState<string[]>(loadCompletedIds);
  const [searchQuery, setSearchQuery] = useState('');
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    WEAKNESS_CATEGORIES.forEach((cat) => {
      initial[cat] = true;
    });
    return initial;
  });

  useEffect(() => {
    document.body.classList.add('learning-classroom-open');
    return () => document.body.classList.remove('learning-classroom-open');
  }, []);

  const completedSet = useMemo(() => new Set(completedIds), [completedIds]);

  const persistCompleted = (nextIds: string[]) => {
    setCompletedIds(nextIds);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextIds));
    } catch {
      // localStorage 쓰기 불가 환경에서는 메모리 상태만 유지
    }
  };

  const markTopicCompleted = (topicId: string) => {
    if (completedSet.has(topicId)) return;
    persistCompleted([...completedIds, topicId]);
  };

  const resetTrackProgress = () => {
    const trackTopicIds = new Set(getTopicsByTrack(activeTrack).map((item) => item.id));
    persistCompleted(completedIds.filter((id) => !trackTopicIds.has(id)));
  };

  const goToTopic = (topic: LearningTopic, mode: LearningPageMode = 'theory') => {
    navigate(`/learning/${topic.track}/${topic.id}/${mode}`);
  };

  const switchTrack = (nextTrack: LearningTrackId) => {
    setSearchQuery('');
    const list = getTopicsByTrack(nextTrack);
    goToTopic(list[0], 'theory');
  };

  const trackTopics = getTopicsByTrack(activeTrack);
  const currentIndex = trackTopics.findIndex((item) => item.id === currentTopic.id);
  const prevTopic = currentIndex > 0 ? trackTopics[currentIndex - 1] : null;
  const nextTopic =
    currentIndex >= 0 && currentIndex < trackTopics.length - 1
      ? trackTopics[currentIndex + 1]
      : null;

  const normalizedQuery = searchQuery.trim().toLocaleLowerCase();
  const filteredTopics = useMemo(() => {
    if (!normalizedQuery) return trackTopics;
    return trackTopics.filter((item) =>
      `${item.code} ${item.title} ${item.subtitle} ${item.cwe ?? ''} ${item.category}`
        .toLocaleLowerCase()
        .includes(normalizedQuery),
    );
  }, [normalizedQuery, trackTopics]);

  const trackCompletedCount = trackTopics.filter((item) => completedSet.has(item.id)).length;
  const progressPercent = Math.round((trackCompletedCount / Math.max(trackTopics.length, 1)) * 100);

  const toggleCategory = (category: string) => {
    setOpenCategories((prev) => ({ ...prev, [category]: !prev[category] }));
  };

  return (
    <div className="learning-classroom">
      <aside className="learning-sidebar" aria-label="학습 트랙 및 주제 목록">
        <header className="learning-sidebar__heading">
          <span>SECURECODE LEARNING STUDIO</span>
          <h1>보안 이론 · 미니 실습</h1>
          <p>핵심 이론을 확인하고 다음 페이지에서 직접 공격·방어를 실습합니다.</p>
        </header>

        <div className="learning-track-tabs" role="tablist" aria-label="학습 트랙 선택">
          <button
            aria-selected={activeTrack === 'owasp'}
            className={`learning-track-tab${activeTrack === 'owasp' ? ' is-active' : ''}`}
            onClick={() => switchTrack('owasp')}
            role="tab"
            type="button"
          >
            <strong>OWASP Top 10</strong>
            <small>{owaspTopics.length}개 위험</small>
          </button>
          <button
            aria-selected={activeTrack === 'weakness'}
            className={`learning-track-tab${activeTrack === 'weakness' ? ' is-active' : ''}`}
            onClick={() => switchTrack('weakness')}
            role="tab"
            type="button"
          >
            <strong>보안약점 49개</strong>
            <small>{weaknessTopics.length}개 항목</small>
          </button>
        </div>

        <div className="learning-progress-card">
          <div className="learning-progress-card__row">
            <span>{activeTrack === 'owasp' ? 'OWASP 실습 완료' : '49개 약점 실습 완료'}</span>
            <strong>{progressPercent}%</strong>
          </div>
          <div className="learning-progress-track" aria-hidden="true">
            <span style={{ width: `${progressPercent}%` }} />
          </div>
          <div className="learning-progress-card__foot">
            <small>
              {trackCompletedCount} / {trackTopics.length} 완료 · 브라우저 로컬 기록
            </small>
            {trackCompletedCount > 0 && (
              <button
                className="learning-progress-reset"
                onClick={resetTrackProgress}
                type="button"
              >
                초기화
              </button>
            )}
          </div>
        </div>

        <label className="learning-search">
          <span className="sr-only">학습 주제 검색</span>
          <input
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              activeTrack === 'owasp'
                ? 'A01~A10, 인젝션, 인증 검색...'
                : 'SQL, XSS, CWE-89, 분류 검색...'
            }
            type="search"
            value={searchQuery}
          />
        </label>

        <nav className="learning-course-list" aria-label="주제 목록">
          {filteredTopics.length === 0 && (
            <p className="learning-empty">검색 조건에 맞는 항목이 없습니다.</p>
          )}

          {activeTrack === 'owasp' ? (
            <div className="learning-flat-list">
              {filteredTopics.map((item) => {
                const active = item.id === currentTopic.id;
                const done = completedSet.has(item.id);
                return (
                  <button
                    aria-current={active ? 'page' : undefined}
                    className={`learning-lesson${active ? ' is-active' : ''}${done ? ' is-complete' : ''}`}
                    key={item.id}
                    onClick={() => goToTopic(item, 'theory')}
                    type="button"
                  >
                    <span className="learning-lesson__num">{done ? '✓' : item.code}</span>
                    <span className="learning-lesson__text">
                      <strong>{item.title}</strong>
                      <small>{item.cwe ?? `${item.estimatedMinutes}분`}</small>
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            WEAKNESS_CATEGORIES.map((category, catIdx) => {
              const items = filteredTopics.filter((item) => item.category === category);
              if (items.length === 0) return null;
              const isOpen = Boolean(normalizedQuery) || openCategories[category] !== false;
              const catDoneCount = items.filter((item) => completedSet.has(item.id)).length;
              return (
                <section className={`learning-course${isOpen ? ' is-expanded' : ''}`} key={category}>
                  <button
                    aria-expanded={isOpen}
                    className="learning-course__trigger"
                    onClick={() => toggleCategory(category)}
                    type="button"
                  >
                    <span className="learning-course__order">{String(catIdx + 1).padStart(2, '0')}</span>
                    <span className="learning-course__title">
                      <strong>{category}</strong>
                      <small>
                        {catDoneCount}/{items.length} 완료
                      </small>
                    </span>
                    <span className="learning-course__chevron" aria-hidden="true">⌄</span>
                  </button>
                  {isOpen && (
                    <div className="learning-course__lessons">
                      {items.map((item) => {
                        const active = item.id === currentTopic.id;
                        const done = completedSet.has(item.id);
                        return (
                          <button
                            aria-current={active ? 'page' : undefined}
                            className={`learning-lesson${active ? ' is-active' : ''}${done ? ' is-complete' : ''}`}
                            key={item.id}
                            onClick={() => goToTopic(item, 'theory')}
                            type="button"
                          >
                            <span className="learning-lesson__num">{done ? '✓' : item.code}</span>
                            <span className="learning-lesson__text">
                              <strong>{item.title}</strong>
                              <small>{item.cwe}</small>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })
          )}
        </nav>
      </aside>

      <main className="learning-stage">
        <header className="learning-stage__header">
          <div className="learning-stage__title">
            <span>
              {activeTrack === 'owasp' ? 'OWASP Top 10:2025' : `보안약점 49개 · ${currentTopic.category}`}
            </span>
            <strong>
              {currentTopic.code} · {currentTopic.title}
            </strong>
          </div>

          <div className="learning-mode-stepper" role="tablist" aria-label="이론 및 실습 페이지 전환">
            <button
              aria-selected={currentMode === 'theory'}
              className={`learning-mode-btn${currentMode === 'theory' ? ' is-active' : ''}`}
              onClick={() => goToTopic(currentTopic, 'theory')}
              role="tab"
              type="button"
            >
              <span>1</span> 핵심 이론
            </button>
            <span className="learning-mode-sep" aria-hidden="true">→</span>
            <button
              aria-selected={currentMode === 'lab'}
              className={`learning-mode-btn${currentMode === 'lab' ? ' is-active' : ''}`}
              onClick={() => goToTopic(currentTopic, 'lab')}
              role="tab"
              type="button"
            >
              <span>2</span> 미니 실습
            </button>
          </div>
        </header>

        <div className="learning-stage__viewport">
          {currentMode === 'theory' ? (
            <LearningTheoryView
              isCompleted={completedSet.has(currentTopic.id)}
              key={`theory-${currentTopic.id}`}
              onSelectTopic={(topic) => goToTopic(topic, 'theory')}
              onStartLab={() => goToTopic(currentTopic, 'lab')}
              topic={currentTopic}
            />
          ) : (
            <LearningLabStudio
              hasNextTopic={Boolean(nextTopic)}
              isCompleted={completedSet.has(currentTopic.id)}
              key={`lab-${currentTopic.id}`}
              onBackToTheory={() => goToTopic(currentTopic, 'theory')}
              onComplete={() => markTopicCompleted(currentTopic.id)}
              onNextTopic={() => {
                if (nextTopic) goToTopic(nextTopic, 'theory');
              }}
              topic={currentTopic}
            />
          )}
        </div>

        <footer className="learning-stage__controls">
          <button
            disabled={!prevTopic}
            onClick={() => prevTopic && goToTopic(prevTopic, 'theory')}
            type="button"
          >
            ← 이전 주제
          </button>
          <div>
            <strong>
              {currentMode === 'theory' ? '1페이지 · 핵심 이론' : '2페이지 · 인터랙티브 미니 실습'}
            </strong>
            <span>
              {currentMode === 'theory'
                ? '이론을 확인한 뒤 다음 페이지에서 공격·방어를 직접 실습하세요.'
                : 'Step 1 공격 재현 → Step 2 진단 → Step 3 패치 재검증 순으로 진행합니다.'}
            </span>
          </div>
          {currentMode === 'theory' ? (
            <button
              className="learning-stage__cta-next"
              onClick={() => goToTopic(currentTopic, 'lab')}
              type="button"
            >
              미니 실습으로 →
            </button>
          ) : (
            <button
              disabled={!nextTopic}
              onClick={() => nextTopic && goToTopic(nextTopic, 'theory')}
              type="button"
            >
              다음 주제 →
            </button>
          )}
        </footer>
      </main>
    </div>
  );
};

export default Learning;
