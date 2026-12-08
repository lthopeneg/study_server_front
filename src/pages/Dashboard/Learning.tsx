import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  WEAKNESS_CATEGORIES,
  findTopic,
  getTopicsByTrack,
  owaspTopics,
  weaknessTopics,
  type LearningTopic,
  type LearningTrackId,
} from '../../data/learning';
import LearningLabStudio from './Learning/LearningLabStudio';
import LearningTheoryView from './Learning/LearningTheoryView';
import './Learning.css';

type SlidePage = 1 | 2 | 3 | 4 | 5;

const SLIDE_META: { page: SlidePage; short: string; label: string }[] = [
  { page: 1, short: '개념·흐름', label: '1/5 · 핵심 개념과 발생 흐름' },
  { page: 2, short: '코드 비교', label: '2/5 · 취약 vs 안전 코드 비교' },
  { page: 3, short: '공격 재현', label: '3/5 · 미니 실습 1 (공격 재현)' },
  { page: 4, short: '원인 진단', label: '4/5 · 미니 실습 2 (원인 진단)' },
  { page: 5, short: '패치 검증', label: '5/5 · 미니 실습 3 (BEFORE → AFTER)' },
];

const parseSlidePage = (raw?: string): SlidePage => {
  if (raw === '2') return 2;
  if (raw === '3' || raw === 'lab') return 3;
  if (raw === '4') return 4;
  if (raw === '5') return 5;
  return 1;
};

const STORAGE_KEY = 'scs_learning_completed_v2';

const loadCompletedIds = (): string[] => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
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
  const currentPage: SlidePage = parseSlidePage(params.mode);
  const activeTrack: LearningTrackId = currentTopic.track;

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [completedIds, setCompletedIds] = useState<string[]>(loadCompletedIds);
  const [searchQuery, setSearchQuery] = useState('');
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    WEAKNESS_CATEGORIES.forEach((cat) => {
      initial[cat] = true;
    });
    return initial;
  });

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

  const goToPage = useCallback(
    (topic: LearningTopic, page: SlidePage = 1) => {
      navigate(`/learning/${topic.track}/${topic.id}/${page}`);
    },
    [navigate],
  );

  const switchTrack = (nextTrack: LearningTrackId) => {
    setSearchQuery('');
    const list = getTopicsByTrack(nextTrack);
    goToPage(list[0], 1);
  };

  const trackTopics = getTopicsByTrack(activeTrack);
  const currentIndex = trackTopics.findIndex((item) => item.id === currentTopic.id);
  const prevTopic = currentIndex > 0 ? trackTopics[currentIndex - 1] : null;
  const nextTopic =
    currentIndex >= 0 && currentIndex < trackTopics.length - 1
      ? trackTopics[currentIndex + 1]
      : null;

  const movePrevPage = useCallback(() => {
    if (currentPage > 1) {
      goToPage(currentTopic, (currentPage - 1) as SlidePage);
    } else if (prevTopic) {
      goToPage(prevTopic, 5);
    }
  }, [currentPage, currentTopic, goToPage, prevTopic]);

  const moveNextPage = useCallback(() => {
    if (currentPage < 5) {
      goToPage(currentTopic, (currentPage + 1) as SlidePage);
    } else if (nextTopic) {
      goToPage(nextTopic, 1);
    }
  }, [currentPage, currentTopic, goToPage, nextTopic]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (event.key === 'ArrowLeft') movePrevPage();
      if (event.key === 'ArrowRight') moveNextPage();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [moveNextPage, movePrevPage]);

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

  const currentMeta = SLIDE_META[currentPage - 1];

  return (
    <div className={`learning-classroom${sidebarOpen ? '' : ' is-sidebar-collapsed'}`}>
      {sidebarOpen && (
        <aside className="learning-sidebar" aria-label="학습 트랙 및 주제 목록">
          <div className="learning-sidebar__top">
            <span className="learning-sidebar__eyebrow">LEARNING STUDIO</span>
            <button
              aria-label="사이드바 접기"
              className="learning-sidebar__collapse"
              onClick={() => setSidebarOpen(false)}
              title="목록 접기"
              type="button"
            >
              ◀
            </button>
          </div>

          <div className="learning-track-tabs" role="tablist" aria-label="학습 트랙 선택">
            <button
              aria-selected={activeTrack === 'owasp'}
              className={`learning-track-tab${activeTrack === 'owasp' ? ' is-active' : ''}`}
              onClick={() => switchTrack('owasp')}
              role="tab"
              type="button"
            >
              <strong>OWASP 10</strong>
              <small>{owaspTopics.length}개</small>
            </button>
            <button
              aria-selected={activeTrack === 'weakness'}
              className={`learning-track-tab${activeTrack === 'weakness' ? ' is-active' : ''}`}
              onClick={() => switchTrack('weakness')}
              role="tab"
              type="button"
            >
              <strong>보안약점 49</strong>
              <small>{weaknessTopics.length}개</small>
            </button>
          </div>

          <div className="learning-progress-card">
            <div className="learning-progress-card__row">
              <span>{trackCompletedCount}/{trackTopics.length} 완료</span>
              <strong>{progressPercent}%</strong>
            </div>
            <div className="learning-progress-track" aria-hidden="true">
              <span style={{ width: `${progressPercent}%` }} />
            </div>
            <div className="learning-progress-card__foot">
              <small>브라우저 로컬 기록</small>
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
              placeholder={activeTrack === 'owasp' ? 'A01~A10 검색...' : 'SQL, XSS, CWE 검색...'}
              type="search"
              value={searchQuery}
            />
          </label>

          <nav className="learning-course-list" aria-label="주제 목록">
            {filteredTopics.length === 0 && (
              <p className="learning-empty">검색 결과가 없습니다.</p>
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
                      onClick={() => goToPage(item, 1)}
                      type="button"
                    >
                      <span className="learning-lesson__num">{done ? '✓' : item.code}</span>
                      <span className="learning-lesson__text">
                        <strong>{item.title}</strong>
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
                        <small>{catDoneCount}/{items.length}</small>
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
                              onClick={() => goToPage(item, 1)}
                              type="button"
                            >
                              <span className="learning-lesson__num">{done ? '✓' : item.code}</span>
                              <span className="learning-lesson__text">
                                <strong>{item.title}</strong>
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
      )}

      <main className="learning-stage">
        <header className="learning-stage__header">
          <div className="learning-stage__left">
            {!sidebarOpen && (
              <button
                aria-label="사이드바 펼치기"
                className="learning-sidebar-open-btn"
                onClick={() => setSidebarOpen(true)}
                type="button"
              >
                ☰ 목록
              </button>
            )}
            <div className="learning-stage__title">
              <span>
                {activeTrack === 'owasp' ? 'OWASP Top 10:2025' : `보안약점 49개 · ${currentTopic.category}`}
              </span>
              <strong>
                {currentTopic.code} · {currentTopic.title}
              </strong>
            </div>
          </div>

          <nav className="learning-slide-nav" aria-label="주제 내 페이지 이동">
            {SLIDE_META.map((item) => (
              <button
                aria-current={currentPage === item.page ? 'step' : undefined}
                className={`learning-slide-pill${currentPage === item.page ? ' is-active' : ''}${
                  item.page >= 3 ? ' is-lab' : ''
                }`}
                key={item.page}
                onClick={() => goToPage(currentTopic, item.page)}
                type="button"
              >
                <span>{item.page}</span>
                {item.short}
              </button>
            ))}
          </nav>
        </header>

        <div className="learning-stage__viewport">
          {currentPage <= 2 ? (
            <LearningTheoryView
              isCompleted={completedSet.has(currentTopic.id)}
              key={`theory-${currentTopic.id}`}
              onSelectTopic={(topic) => goToPage(topic, 1)}
              page={currentPage as 1 | 2}
              topic={currentTopic}
            />
          ) : (
            <LearningLabStudio
              hasNextTopic={Boolean(nextTopic)}
              isCompleted={completedSet.has(currentTopic.id)}
              key={`lab-${currentTopic.id}`}
              onComplete={() => markTopicCompleted(currentTopic.id)}
              onNextTopic={() => {
                if (nextTopic) goToPage(nextTopic, 1);
              }}
              page={currentPage as 3 | 4 | 5}
              topic={currentTopic}
            />
          )}
        </div>

        <footer className="learning-stage__controls">
          <button
            disabled={currentPage === 1 && !prevTopic}
            onClick={movePrevPage}
            type="button"
          >
            {currentPage > 1 ? `← 이전 (${SLIDE_META[currentPage - 2].short})` : '← 이전 주제'}
          </button>

          <div className="learning-stage__pager">
            <strong>{currentMeta.label}</strong>
            <span>키보드 ← / → 로도 페이지를 넘길 수 있습니다</span>
          </div>

          <button
            className="learning-stage__cta-next"
            disabled={currentPage === 5 && !nextTopic}
            onClick={moveNextPage}
            type="button"
          >
            {currentPage < 5 ? `다음 (${SLIDE_META[currentPage].short}) →` : '다음 주제 →'}
          </button>
        </footer>
      </main>
    </div>
  );
};

export default Learning;
