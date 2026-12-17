import { useCallback, useEffect, useRef, useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import { api } from '../../services/api';
import logoImg from '../../assets/logo.png';

const AUTO_REFRESH_COOLDOWN_MS = 60 * 1000;
const SESSION_EXPIRES_STORAGE_KEY = 'scs_session_expires_at';
const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const;

const DashboardLayout = () => {
    // Zustand 스토어에서 정보 꺼내오기
    const { username, expiresAt, logout, extendSession } = useAuthStore();
    const navigate = useNavigate();
    const location = useLocation();
    const isFullViewportPage =
        location.pathname.startsWith('/learning') ||
        location.pathname.startsWith('/admin/assessment');

    // 현재 시각을 1초마다 갱신해 남은 시간을 즉시 계산
    const [nowMs, setNowMs] = useState<number>(() => Date.now());
    const lastRefreshAtRef = useRef<number>(0);
    const isRefreshingRef = useRef<boolean>(false);
    const expiresAtRef = useRef<number | null>(expiresAt);

    useEffect(() => {
        expiresAtRef.current = expiresAt;
        if (expiresAt && lastRefreshAtRef.current === 0) {
            lastRefreshAtRef.current = Date.now();
        }
    }, [expiresAt]);

    const handleLogout = useCallback(async () => {
        try {
            await api.post('/api/logout');
        } catch (error) {
            console.error("로그아웃 에러:", error);
        } finally {
            try {
                window.localStorage.removeItem(SESSION_EXPIRES_STORAGE_KEY);
            } catch {
                // localStorage 접근 불가 환경 무시
            }
            logout();
            navigate('/login');
        }
    }, [logout, navigate]);

    const applyExtendedSession = useCallback(
        (nextExpiresAt: number) => {
            extendSession(nextExpiresAt);
            lastRefreshAtRef.current = Date.now();
            setNowMs(Date.now());
            try {
                window.localStorage.setItem(SESSION_EXPIRES_STORAGE_KEY, String(nextExpiresAt));
            } catch {
                // localStorage 접근 불가 환경 무시
            }
        },
        [extendSession],
    );

    // [1] 매 1초마다 남은 시간을 계산하고 만료 시 자동 로그아웃
    useEffect(() => {
        if (!expiresAt) return;

        const timer = setInterval(() => {
            const now = Date.now();
            setNowMs(now);
            const distance = Math.floor((expiresAt - now) / 1000);

            if (distance <= 0) {
                clearInterval(timer);
                void handleLogout();
                alert("보안을 위해 30분 동안 활동이 없어 세션이 만료되었습니다.");
            }
        }, 1000);

        return () => clearInterval(timer);
    }, [expiresAt, handleLogout]);

    // [2] 수동 연장 및 활동 기반 자동 연장 통신 함수
    const refreshSession = useCallback(
        async (manual: boolean) => {
            if (isRefreshingRef.current) return;
            const currentExpiresAt = expiresAtRef.current;
            if (!currentExpiresAt || currentExpiresAt <= Date.now()) return;

            if (!manual) {
                if (document.visibilityState !== 'visible') return;
                if (Date.now() - lastRefreshAtRef.current < AUTO_REFRESH_COOLDOWN_MS) return;
            }

            isRefreshingRef.current = true;
            try {
                const response = await api.post('/api/refresh');
                if (
                    response.data.status === 'success' &&
                    typeof response.data.expires_at === 'number'
                ) {
                    applyExtendedSession(response.data.expires_at);
                }
            } catch (error) {
                lastRefreshAtRef.current = Date.now();
                console.error("연장 에러:", error);
                if (manual) {
                    alert("세션 연장에 실패했습니다. 다시 로그인해주세요.");
                    void handleLogout();
                }
            } finally {
                isRefreshingRef.current = false;
            }
        },
        [applyExtendedSession, handleLogout],
    );

    // [3] 사용자 활동(클릭·키 입력·스크롤·터치·탭 복귀) 감지 시 최소 1분 간격으로 자동 연장
    useEffect(() => {
        if (!expiresAt) return;

        const onUserActivity = () => {
            void refreshSession(false);
        };
        const onVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                void refreshSession(false);
            }
        };

        ACTIVITY_EVENTS.forEach((eventName) => {
            window.addEventListener(eventName, onUserActivity, { passive: true, capture: true });
        });
        document.addEventListener('visibilitychange', onVisibilityChange);

        return () => {
            ACTIVITY_EVENTS.forEach((eventName) => {
                window.removeEventListener(eventName, onUserActivity, { capture: true });
            });
            document.removeEventListener('visibilitychange', onVisibilityChange);
        };
    }, [expiresAt, refreshSession]);

    // [4] 페이지 이동도 활동으로 간주해 자동 연장 확인
    useEffect(() => {
        const timerId = window.setTimeout(() => {
            void refreshSession(false);
        }, 0);
        return () => window.clearTimeout(timerId);
    }, [location.pathname, refreshSession]);

    // [5] 같은 브라우저의 다른 탭에서 연장한 만료 시각을 동기화
    useEffect(() => {
        const onStorage = (event: StorageEvent) => {
            if (event.key !== SESSION_EXPIRES_STORAGE_KEY || !event.newValue) return;
            const parsed = Number(event.newValue);
            if (Number.isFinite(parsed) && parsed > (expiresAtRef.current ?? 0)) {
                extendSession(parsed);
                lastRefreshAtRef.current = Date.now();
                setNowMs(Date.now());
            }
        };
        window.addEventListener('storage', onStorage);
        return () => window.removeEventListener('storage', onStorage);
    }, [extendSession]);

    const timeLeft = expiresAt ? Math.max(0, Math.floor((expiresAt - nowMs) / 1000)) : 0;

    // 초(sec)를 분:초(MM:SS) 포맷으로 예쁘게 바꿔주는 함수
    const formatTime = (seconds: number) => {
        const m = Math.floor(seconds / 60).toString().padStart(2, '0');
        const s = (seconds % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    };

    const handleExtend = () => {
        void refreshSession(true);
    };

    return (
        <div
            style={{
                display: 'flex',
                flexDirection: 'column',
                height: isFullViewportPage ? '100dvh' : undefined,
                minHeight: '100vh',
                overflow: isFullViewportPage ? 'hidden' : undefined,
                backgroundColor: '#f8fafc',
                fontFamily: 'sans-serif',
            }}
        >
            <nav
                style={{
                    position: 'sticky',
                    top: 0,
                    zIndex: 1000,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    backgroundColor: 'white',
                    color: '#334155',
                    padding: isFullViewportPage ? '0.45rem 1.4rem' : '1rem 2rem',
                    boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
                    flexShrink: 0,
                }}
            >
                <Link to="/" style={{ color: '#38bdf8', textDecoration: 'none', fontSize: '1.5rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <img src={logoImg} alt="SECURECODE SPACE Logo" style={{ height: isFullViewportPage ? '54px' : '98px', width: 'auto', objectFit: 'contain' }} />
                </Link>

                <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                    <span style={{ fontSize: '0.9rem' }}>환영합니다, <strong>{username}</strong>님!</span>

                    {/* 타이머 및 연장 버튼 UI (활동 시 자동 연장, 5분 미만이면 빨간색) */}
                    <div
                        title="클릭·입력·스크롤·페이지 이동 시 30분으로 자동 연장됩니다."
                        style={{ display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: '#f1f5f9', padding: '0.3rem 0.8rem', borderRadius: '20px' }}
                    >
                        <span style={{ fontWeight: 'bold', color: timeLeft < 300 ? '#ef4444' : '#10b981', fontFamily: 'monospace', fontSize: '1.1rem' }}>
                            {formatTime(timeLeft)}
                        </span>
                        <button
                            onClick={handleExtend}
                            style={{ padding: '0.2rem 0.6rem', backgroundColor: '#38bdf8', color: 'white', border: 'none', borderRadius: '12px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 'bold' }}
                        >
                            연장
                        </button>
                    </div>

                    <button
                        onClick={handleLogout}
                        style={{ padding: '0.5rem 1rem', backgroundColor: '#ef4444', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
                    >
                        로그아웃
                    </button>
                </div>
            </nav>

            <main
                style={{
                    flex: 1,
                    minHeight: 0,
                    padding: isFullViewportPage ? 0 : '2rem',
                    width: '100%',
                    boxSizing: 'border-box',
                    display: isFullViewportPage ? 'flex' : undefined,
                    overflow: isFullViewportPage ? 'hidden' : undefined,
                }}
            >
                <Outlet />
            </main>
        </div>
    );
};

export default DashboardLayout;
