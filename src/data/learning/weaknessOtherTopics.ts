import { buildWeakness } from './weaknessFactory';
import type { LearningTopic } from './types';

export const weaknessOtherTopics: LearningTopic[] = [
  // ── 3. 시간 및 상태 (2개: #34~#35) ──────────────────────────────────────
  buildWeakness({
    id: 'w34-toctou',
    order: 34,
    category: '시간 및 상태',
    cwe: 'CWE-367',
    title: '경쟁조건: 검사시점과 사용시점(TOCTOU)',
    subtitle: '잔액·권한·파일 존재 확인 시점(Check)과 실제 사용 시점(Use) 사이의 틈에 동시 요청이 끼어드는 약점',
    accent: '#0d9488',
    relatedIds: ['a06-insecure-design', 'a10-exceptional-conditions'],
    overview: '잔액 조회(SELECT) 후 차감(UPDATE) 사이에 잠금이나 원자적 조건이 없으면, 동시에 2개의 출금/쿠폰 요청이 들어왔을 때 둘 다 잔액 검사를 통과해 중복 출금이 발생합니다.',
    impact: '포인트·잔액 초과 인출, 1회용 쿠폰 다중 사용, 심볼릭 링크 교체 파일 변조가 발생합니다.',
    flow: ['동일 계정에서 10,000원 출금 요청 2건 동시 전송', '잠금 없이 잔액(10,000원) 확인 후 각각 차감', '잔액이 10,000원뿐인데 총 20,000원 출금 성공'],
    language: 'python',
    filename: 'wallet_withdraw.py',
    vuln: `def withdraw(account_id: int, amount: int):
    # 취약: 검사(Check)와 차감(Use) 사이에 행 잠금/원자 조건 없음
    acc = Account.query.get(account_id)
    if acc.balance < amount:
        raise ValueError("잔액 부족")
    acc.balance -= amount
    db.session.commit()`,
    vulnHi: ['acc = Account.query.get(account_id)', 'acc.balance -= amount'],
    safe: `def withdraw(account_id: int, amount: int):
    # 안전: 조건부 원자적 UPDATE 또는 SELECT ... FOR UPDATE 행 잠금 사용
    updated = Account.query.filter(
        Account.id == account_id, Account.balance >= amount
    ).update({Account.balance: Account.balance - amount})
    if updated != 1:
        db.session.rollback()
        raise ValueError("잔액 부족 또는 동시 요청 충돌")
    db.session.commit()`,
    safeHi: ['Account.balance >= amount', '.update({Account.balance: Account.balance - amount})'],
    checklist: ['잔액·재고·일회용 코드 소비는 SELECT ... FOR UPDATE 잠금 또는 조건부 원자적 UPDATE로 처리합니다.', '파일 작업 시 os.path.exists() 후 open() 대신 O_CREAT|O_EXCL 원자적 플래그를 사용합니다.', '중복 제출 방지를 위해 멱등성 키(Idempotency Key)와 DB 유니크 제약을 병행합니다.'],
    residualRisk: '애플리케이션 메모리 락(threading.Lock)은 다중 프로세스/다중 컨테이너 환경에서는 동작하지 않으므로 DB 트랜잭션·분산 락을 사용해야 합니다.',
    service: 'Wallet Withdraw API',
    endpoint: 'POST /api/wallet/withdraw (Concurrent x2)',
    inputLabel: '동시 요청 시나리오 (잔액: 10,000원)',
    normalVal: '단일 출금 10,000원 (1건)',
    normalResp: '{"withdrawn": 10000, "remain": 0}',
    attackLabel: 'Race Condition (10,000원 2건 동시 전송)',
    attackVal: '2 parallel POST withdraw(10000)',
    attackLogs: [
      '$ Thread-1 & Thread-2 동시 진입 (현재 잔액 10,000원)',
      '[RACE] Thread-1 SELECT balance=10000 (통과) | Thread-2 SELECT balance=10000 (통과!)',
      '[BREACH] 두 요청 모두 출금 승인 -> 총 20,000원 인출 (이중 지불 발생)!',
    ],
    attackStatus: 'DOUBLE SPEND',
    attackResp: '{"thread1": "200 OK", "thread2": "200 OK", "totalWithdrawn": 20000}',
    attackOutcome: '검사·사용 시점 경쟁조건으로 잔액 초과 이중 인출',
    diagQ: '다중 요청 환경에서 잔액 이중 인출(TOCTOU)을 막는 가장 확실한 DB 패턴은?',
    diagOpts: [
      { id: 'a', label: 'DB 트랜잭션의 조건부 원자적 UPDATE(WHERE balance >= amount) 또는 SELECT FOR UPDATE 행 잠금을 사용한다', correct: true, feedback: '정답입니다! DB 엔진이 검사와 갱신을 원자적으로 직렬화해 두 번째 요청을 정확히 거부합니다.' },
      { id: 'b', label: '출금 버튼 클릭 후 1초간 UI 버튼만 비활성화한다', correct: false, feedback: '공격자는 스크립트로 HTTP 요청 2개를 동시에 보낼 수 있습니다.' },
      { id: 'c', label: 'SELECT를 두 번 연속 실행한다', correct: false, feedback: '락 없는 반복 조회는 여전히 동시 요청 사이 간격을 없애지 못합니다.' },
    ],
    patchSummary: '조건부 원자적 UPDATE(balance >= amount) + 영향 행 수(updated == 1) 검증 적용',
    patchLogs: [
      '$ Thread-1 & Thread-2 동시 UPDATE ... WHERE balance >= 10000 (patched)',
      '[DB] Thread-1 행 잠금 획득 -> 잔액 10000->0 (updated=1, 성공)',
      '[BLOCK] Thread-2 대기 후 재평가 -> balance=0 < 10000 (updated=0 -> HTTP 409 거부)',
    ],
    beforeCell: '2건 모두 승인(20,000원 인출)',
    afterCell: '1건만 승인, 2번째 409 차단',
    tip: '"확인하고(Check) 나중에 바꾸는(Use)" 모든 코드에는 항상 동시 요청 2개가 겹치는 상황을 상상해 보세요.',
  }),

  buildWeakness({
    id: 'w35-infinite-loop',
    order: 35,
    category: '시간 및 상태',
    cwe: 'CWE-835',
    title: '종료되지 않는 반복문 또는 재귀 함수',
    subtitle: '외부 입력 기반 반복·재귀에 종료 조건이나 최대 횟수 상한이 없어 CPU/스택을 고갈시키는 약점',
    accent: '#0d9488',
    relatedIds: ['a10-exceptional-conditions', 'a06-insecure-design'],
    overview: '페이지네이션 크롤러, 트리 탐색, 리다이렉트 추적, JSON 중첩 파싱에서 순환 참조나 비정상 입력을 만났을 때 최대 반복/깊이 상한이 없으면 워커 스레드가 영구 점유됩니다.',
    impact: '워커 스레드 고갈로 전체 서비스 응답 불능(DoS), RecursionError 프로세스 장애가 발생합니다.',
    flow: ['순환 참조(A->B->A) 또는 count=-1 입력', '종료 상한 없는 while/재귀 함수 진입', 'CPU 100% 점유 및 요청 타임아웃 마비'],
    language: 'python',
    filename: 'tree_walker.py',
    vuln: `def resolve_parent(nodes: dict, start_id: str) -> str:
    cur = start_id
    # 취약: 순환 참조(A->B->A)나 최대 깊이 상한 없이 무한 반복
    while cur in nodes:
        cur = nodes[cur]
    return cur`,
    vulnHi: ['while cur in nodes:'],
    safe: `MAX_HOPS = 32

def resolve_parent(nodes: dict, start_id: str) -> str:
    cur, visited = start_id, set()
    for _ in range(MAX_HOPS):
        if cur not in nodes:
            return cur
        if cur in visited:
            raise ValueError("순환 참조가 감지되었습니다.")
        visited.add(cur)
        cur = nodes[cur]
    raise ValueError("최대 탐색 깊이(32)를 초과했습니다.")`,
    safeHi: ['for _ in range(MAX_HOPS):', 'cur in visited'],
    checklist: ['외부 입력이 관여하는 모든 while·재귀·리다이렉트 추적에 명시적 최대 반복/깊이 상한을 둡니다.', '그래프·폴더·링크 탐색에서는 visited 집합으로 순환 참조를 즉시 탐지합니다.', '정규표현식도 과도한 역추적(ReDoS)이 발생하지 않도록 단순 패턴과 입력 길이 제한을 적용합니다.'],
    residualRisk: '루프 상한을 두더라도 단일 요청에서 매우 큰 상한(예: 100만 회)을 허용하면 다수 동시 요청 시 CPU 부하가 커지므로 합리적 상한 설정이 필요합니다.',
    service: 'Category Tree Resolver',
    endpoint: 'POST /api/tree/resolve',
    inputLabel: '노드 참조 구조',
    normalVal: 'A -> B -> root (깊이 2)',
    normalResp: '{"root": "root", "hops": 2}',
    attackLabel: '순환 참조 주입 (A -> B -> A)',
    attackVal: '{"A": "B", "B": "A"}',
    attackLogs: [
      '$ resolve_parent({"A":"B","B":"A"}, "A")',
      '[LOOP] A -> B -> A -> B -> A ... (종료 조건 미도달!)',
      '[DOS] 워커 CPU 100% 점유 -> Gunicorn 60초 타임아웃까지 전체 요청 지연!',
    ],
    attackStatus: 'WORKER HANG (DoS)',
    attackResp: '{"error": "504 Gateway Timeout (무한 루프 워커 점유)"}',
    attackOutcome: '순환 참조로 무한 반복 발생 및 서비스 워커 마비',
    diagQ: '외부 데이터 기반 탐색 루프의 무한 반복을 막는 가장 확실한 패턴은?',
    diagOpts: [
      { id: 'a', label: 'visited 집합으로 순환 참조를 감지하고 최대 반복 횟수(MAX_HOPS) 상한을 강제한다', correct: true, feedback: '정답입니다! 순환 감지와 상한 제한을 함께 두면 어떤 입력에서도 종료가 보장됩니다.' },
      { id: 'b', label: 'while 대신 재귀 함수로 바꾼다', correct: false, feedback: '종료 조건 없는 재귀도 스택 오버플로우(RecursionError)를 일으킵니다.' },
      { id: 'c', label: '워커 타임아웃만 10분으로 늘린다', correct: false, feedback: '타임아웃을 늘리면 워커가 더 오래 마비되어 DoS 피해가 커집니다.' },
    ],
    patchSummary: 'visited 순환 감지 + MAX_HOPS(32) 상한 적용',
    patchLogs: [
      '$ resolve_parent({"A":"B","B":"A"}, "A") (patched)',
      '[CHECK] visited={"A","B"}에서 "A" 재방문 감지 -> 순환 참조 즉시 중단',
      '[BLOCK] HTTP 400 Bad Request (처리 시간 < 1ms)',
    ],
    beforeCell: '무한 루프 -> 워커 마비(504)',
    afterCell: '1ms 내 순환 탐지 -> 400 차단',
    tip: '외부 입력에 의존하는 반복문에는 "언제 반드시 끝나는가(상한)"를 코드에 명시하세요.',
  }),

  // ── 4. 에러처리 (3개: #36~#38) ──────────────────────────────────────────
  buildWeakness({
    id: 'w36-error-info-exposure',
    order: 36,
    category: '에러처리',
    cwe: 'CWE-209',
    title: '오류 메시지 정보노출',
    subtitle: '예외 원문·SQL 구문·내부 파일 경로·스택 트레이스를 클라이언트 응답에 그대로 반환하는 약점',
    accent: '#d97706',
    relatedIds: ['a02-security-misconfiguration', 'a10-exceptional-conditions'],
    overview: 'except Exception as e: return {"error": str(e)} 처럼 내부 예외 문구를 그대로 응답하면 DB 테이블 구조, SQL 문법, 서버 절대 경로, 라이브러리 버전이 공격자에게 노출됩니다.',
    impact: 'SQLi/경로조작 공격 정교화(정찰 정보 제공), 내부 인프라·계정 이름 유출로 이어집니다.',
    flow: ['잘못된 파라미터 전송으로 DB 예외 유발', 'str(e) 원문을 그대로 JSON 응답에 포함', 'SQL 구문·테이블명·DB 호스트 정보가 클라이언트에 노출'],
    language: 'python',
    filename: 'error_resp.py',
    vuln: `@app.get("/api/items/<item_id>")
def get_item(item_id):
    try:
        return fetch_item(item_id)
    except Exception as e:
        # 취약: 내부 예외 메시지 원문을 클라이언트에 그대로 노출
        return jsonify({"error": str(e)}), 500`,
    vulnHi: ['"error": str(e)'],
    safe: `@app.get("/api/items/<item_id>")
def get_item(item_id):
    try:
        return fetch_item(item_id)
    except ValueError:
        return jsonify({"error": "요청 형식이 올바르지 않습니다."}), 400
    except Exception:
        # 상세 원인은 서버 로그에만 기록하고 외부에는 고정 안내 문구 반환
        current_app.logger.exception("Failed to fetch item %s", item_id)
        return jsonify({"error": "요청을 처리하지 못했습니다."}), 500`,
    safeHi: ['current_app.logger.exception', '"요청을 처리하지 못했습니다."'],
    checklist: ['예상하지 못한 예외 원문(str(e), traceback)은 서버 로그에만 기록하고 응답에는 고정 안내 문구를 반환합니다.', '의도된 입력 검증 오류(ValueError 등)만 안전한 사용자 안내 메시지로 분리합니다.', '요청 ID(request_id)를 로그와 응답에 연결해 내부 정보 없이도 장애를 추적할 수 있게 합니다.'],
    residualRisk: '의도된 400 오류 메시지라도 "이미 존재하는 관리자 이메일"처럼 세부 정보를 과도하게 담으면 계정 열거에 쓰일 수 있습니다.',
    service: 'Item Lookup API',
    endpoint: 'GET /api/items/{id}',
    inputLabel: '요청 파라미터 선택',
    normalVal: 'id=101 (정상 정수)',
    normalResp: '{"id": 101, "name": "가이드북"}',
    attackLabel: '예외 유발 입력 (내부 SQL/경로 노출)',
    attackVal: 'id=invalid_uuid_trigger',
    attackLogs: [
      '$ GET /api/items/invalid_uuid_trigger',
      '[ERR] OperationalError: (1054, "Unknown column in study_prod.items_v2 at /app/db.py:88")',
      '[LEAK] str(e)가 HTTP 500 응답 본문에 그대로 노출됨!',
    ],
    attackStatus: '500 (내부 정보 노출)',
    attackResp: '{"error": "pymysql OperationalError: study_prod.items_v2 @ 10.0.1.8:3306"}',
    attackOutcome: 'DB 스키마명·테이블명·내부 호스트 IP 노출',
    diagQ: 'API 예외 처리에서 내부 정보 노출을 막으면서 디버깅 가능성도 유지하는 방법은?',
    diagOpts: [
      { id: 'a', label: '상세 스택은 서버 로그(request_id 포함)에만 남기고 클라이언트에는 고정 오류 메시지만 반환한다', correct: true, feedback: '정답입니다! 운영자는 request_id로 서버 로그를 추적하고, 외부에는 내부 구조를 숨길 수 있습니다.' },
      { id: 'b', label: 'str(e)의 앞 100글자만 잘라서 응답한다', correct: false, feedback: '앞 100글자에도 DB 드라이버, 테이블명, 파일 경로가 충분히 포함됩니다.' },
      { id: 'c', label: '오류가 나도 항상 HTTP 200 OK를 반환한다', correct: false, feedback: '잘못된 상태 코드는 클라이언트를 혼란스럽게 하며 원인 분리가 되지 않습니다.' },
    ],
    patchSummary: '예외 유형 분리(ValueError vs Exception) + 서버 로그 기록 및 고정 안내 응답 적용',
    patchLogs: [
      '$ GET /api/items/invalid_uuid_trigger (patched)',
      '[SERVER-LOG] request_id=req-882a: 상세 예외 서버 내부 로그 기록 완료',
      '[SAFE] 클라이언트 응답: HTTP 500 {"error": "요청을 처리하지 못했습니다."}',
    ],
    beforeCell: 'DB 스키마·내부 IP 그대로 노출',
    afterCell: '고정 오류 문구만 반환(로그 분리)',
    tip: 'SECURECODE SPACE도 의도된 입력 검증 메시지와 예상치 못한 내부 예외 고정 문구를 명확히 분리합니다.',
  }),

  buildWeakness({
    id: 'w37-ignored-error',
    order: 37,
    category: '에러처리',
    cwe: 'CWE-390',
    title: '오류상황 대응 부재',
    subtitle: '예외나 실패 반환값을 잡은 뒤 pass로 무시해 비정상 상태로 후속 로직을 계속 실행하는 약점',
    accent: '#d97706',
    relatedIds: ['a10-exceptional-conditions', 'w38-improper-exception'],
    overview: 'try-except 블록에 pass만 두거나 함수의 실패 반환값(False/None)을 확인하지 않으면, 보안 검사·서명 검증·권한 초기화가 실패했음에도 다음 코드가 정상인 것처럼 실행됩니다.',
    impact: '보안 검증 무력화, 불완전 상태 커밋, 조용한 데이터 손상 및 원인 파악 불가가 발생합니다.',
    flow: ['토큰 폐기 또는 권한 검사 호출', 'except Exception: pass 로 실패 무시', '오류를 감지하지 못한 채 보호 로직 계속 진행'],
    language: 'python',
    filename: 'token_revoke.py',
    vuln: `def check_and_consume_otp(code: str) -> bool:
    try:
        verify_otp_signature(code)
    except Exception:
        # 취약: 검증 실패 예외를 아무 조치 없이 삼킴(pass)
        pass
    return True`,
    vulnHi: ['except Exception:', 'pass'],
    safe: `def check_and_consume_otp(code: str) -> bool:
    try:
        verify_otp_signature(code)
    except InvalidOtpError as err:
        logger.warning("OTP verification failed: %s", type(err).__name__)
        return False
    return True`,
    safeHi: ['except InvalidOtpError', 'return False'],
    checklist: ['보안·데이터 무결성 로직에서 빈 except: pass 블록을 금지합니다.', '파일 쓰기·외부 API·DB 갱신의 반환값과 실패 상태를 반드시 검사합니다.', '오류 발생 시 로깅·롤백·안전한 실패 반환(False/예외 전파)을 수행합니다.'],
    residualRisk: '로그만 남기고 여전히 return True로 넘어가면 보안 우회가 남으므로 반드시 제어 흐름도 실패 분기로 전환해야 합니다.',
    service: 'OTP Verifier',
    endpoint: 'POST /api/otp/verify',
    inputLabel: 'OTP 검증 시나리오',
    normalVal: '유효 OTP 서명 코드',
    normalResp: '{"verified": true}',
    attackLabel: '오류 무시 우회 (손상된 OTP -> except: pass)',
    attackVal: 'CORRUPTED_OTP_999',
    attackLogs: [
      '$ check_and_consume_otp("CORRUPTED_OTP_999")',
      '[ERR] InvalidOtpError 발생 -> 그러나 except: pass로 조용히 무시됨!',
      '[BYPASS] 다음 줄 return True 실행 -> 잘못된 OTP가 인증 통과됨!',
    ],
    attackStatus: '200 OK (검증 우회)',
    attackResp: '{"verified": true, "warning": "InvalidOtpError가 pass로 무시됨"}',
    attackOutcome: '오류 무시(pass)로 인해 무효 OTP가 인증 성공으로 처리됨',
    diagQ: 'try-except 블록에 pass만 작성했을 때 발생하는 가장 큰 보안 위험은?',
    diagOpts: [
      { id: 'a', label: '보안 검사 실패가 조용히 삼켜져 이후 민감 로직이 그대로 실행(Fail-Open)될 수 있다', correct: true, feedback: '정답입니다! 실패를 무시하면 공격자가 오류를 유발해 검증을 우회할 수 있습니다.' },
      { id: 'b', label: 'Python 문법 오류가 발생해 실행이 안 된다', correct: false, feedback: '문법적으로는 정상 실행되기 때문에 더 발견하기 어렵습니다.' },
      { id: 'c', label: '메모리 사용량이 2배로 늘어난다', correct: false, feedback: '핵심 문제는 메모리보다 제어 흐름 붕괴와 보안 우회입니다.' },
    ],
    patchSummary: 'except: pass 제거 -> 구체적 예외 처리 + 로깅 + return False(Fail-Closed) 적용',
    patchLogs: [
      '$ check_and_consume_otp("CORRUPTED_OTP_999") (patched)',
      '[WARN] OTP verification failed: InvalidOtpError',
      '[BLOCK] return False -> HTTP 401 인증 거부',
    ],
    beforeCell: '예외 무시 후 return True 통과',
    afterCell: '예외 로깅 + return False 차단',
    tip: '코드 리뷰에서 "except ...: pass"를 보면 무조건 "실패해도 정말 다음 줄을 실행해도 되는가?"를 확인하세요.',
  }),

  buildWeakness({
    id: 'w38-improper-exception',
    order: 38,
    category: '에러처리',
    cwe: 'CWE-755',
    title: '부적절한 예외 처리',
    subtitle: '광범위한 단일 예외 포착으로 복구·롤백·실패 구분을 망가뜨리는 약점',
    accent: '#d97706',
    relatedIds: ['a10-exceptional-conditions', 'w37-ignored-error', 'w36-error-info-exposure'],
    overview: '입력 오류(ValueError), 권한 오류(PermissionError), DB 장애(OperationalError)를 구분하지 않고 하나의 광범위한 except Exception으로 뭉뚱그려 처리하면 잘못된 HTTP 상태와 트랜잭션 미롤백이 발생합니다.',
    impact: '부분 반영된 DB 트랜잭션 오염, 500 서버 장애를 400 사용자 오류로 오분류, 보안 예외 은폐가 발생합니다.',
    flow: ['결제 트랜잭션 중 2단계 DB 쓰기 실패', '광범위 except에서 롤백 없이 400 응답만 반환', '1단계 차감 상태가 세션에 남아 후속 요청 오염'],
    language: 'python',
    filename: 'tx_handler.py',
    vuln: `def transfer_points(src, dst, amount):
    try:
        src.points -= amount
        dst.points += amount
        db.session.commit()
    except Exception:
        # 취약: 어떤 예외인지 구분·롤백 없이 모두 입력 오류(400)로 처리
        return {"error": "잘못된 요청"}, 400`,
    vulnHi: ['except Exception:', '롤백 없이'],
    safe: `from sqlalchemy.exc import SQLAlchemyError

def transfer_points(src, dst, amount):
    if amount <= 0:
        raise ValueError("양수 금액만 가능합니다.")
    try:
        src.points -= amount
        dst.points += amount
        db.session.commit()
    except SQLAlchemyError:
        # DB 오류 시 반드시 롤백해 세션·데이터 정합성 복구
        db.session.rollback()
        logger.exception("Point transfer DB error")
        return {"error": "일시적 처리 오류가 발생했습니다."}, 500`,
    safeHi: ['except SQLAlchemyError:', 'db.session.rollback()', '500'],
    checklist: ['예상 가능한 입력 예외(400)와 시스템/DB 예외(500)를 명확히 분리해 처리합니다.', 'DB 쓰기 예외 시 반드시 db.session.rollback()으로 세션을 원복합니다.', '광범위 except가 필요한 최상위 경계에서도 로깅과 안전한 실패 상태 코드를 보장합니다.'],
    residualRisk: '외부 결제 API 호출과 DB 커밋이 섞인 분산 작업에서는 단일 롤백만으로 부족하므로 보상 트랜잭션이나 상태 머신이 필요합니다.',
    service: 'Point Transfer API',
    endpoint: 'POST /api/points/transfer',
    inputLabel: '예외 상황 선택',
    normalVal: '정상 이체 (amount=500)',
    normalResp: '{"status": "transferred", "amount": 500}',
    attackLabel: 'DB 커밋 실패 시 롤백 누락 재현',
    attackVal: 'DB Deadlock / Constraint Error',
    attackLogs: [
      '$ transfer_points(src, dst, 500) -> DB 커밋 중 SQLAlchemyError 발생',
      '[WARN] 광범위 except에서 db.session.rollback() 누락 + HTTP 400 오분류!',
      '[DIRTY] PendingRollbackError 상태로 다음 요청까지 연쇄 실패 발생!',
    ],
    attackStatus: '400 (세션 오염)',
    attackResp: '{"error": "잘못된 요청", "sessionDirty": true}',
    attackOutcome: '부적절한 예외 처리로 세션 오염 및 서버 장애 은폐',
    diagQ: 'DB 트랜잭션 중 SQLAlchemyError가 발생했을 때 올바른 예외 처리 절차는?',
    diagOpts: [
      { id: 'a', label: 'db.session.rollback()으로 트랜잭션을 원복하고 서버 로그 기록 후 500 오류를 반환한다', correct: true, feedback: '정답입니다! 롤백으로 세션 정합성을 복구하고 입력 오류(400)와 서버 오류(500)를 구분해야 합니다.' },
      { id: 'b', label: '롤백 없이 바로 200 OK를 돌려준다', correct: false, feedback: '실패한 거래를 성공으로 오인하게 만들고 DB 세션이 오염됩니다.' },
      { id: 'c', label: 'except BaseException으로 키보드 인터럽트까지 모두 삼킨다', correct: false, feedback: 'BaseException 포착은 정상 종료 신호(SystemExit 등)까지 막아 위험합니다.' },
    ],
    patchSummary: '구체 예외(ValueError vs SQLAlchemyError) 분리 + db.session.rollback() 적용',
    patchLogs: [
      '$ transfer_points(src, dst, 500) [DB error simulated, patched]',
      '[ROLLBACK] db.session.rollback() 실행 -> 세션 정합성 즉시 복구',
      '[SAFE] 서버 로그 기록 + HTTP 500 반환 (후속 요청 정상 동작)',
    ],
    beforeCell: '롤백 누락 + 400 오분류(세션 오염)',
    afterCell: '롤백 복구 + 500 정확 분리',
    tip: '예외 처리는 "오류를 숨기는 코드"가 아니라 "안전한 상태로 복구하는 코드"여야 합니다.',
  }),

  // ── 5. 코드오류 (5개: #39~#43) ──────────────────────────────────────────
  buildWeakness({
    id: 'w39-null-pointer',
    order: 39,
    category: '코드오류',
    cwe: 'CWE-476',
    title: 'Null Pointer 역참조',
    subtitle: 'None/null 가능성이 있는 객체를 검사 없이 역참조해 서비스 예외·장애를 유발하는 약점',
    accent: '#e11d48',
    relatedIds: ['a10-exceptional-conditions', 'w38-improper-exception'],
    overview: 'DB 조회 결과(first()), 요청 JSON 필드(get()), 외부 응답이 None/null일 수 있는데 바로 .attr나 메서드를 호출하면 AttributeError/NullReferenceException으로 요청이 중단됩니다.',
    impact: '악의적 누락 입력만으로 반복적 500 크래시(DoS), C/C++ 환경에서는 프로세스 즉시 종료가 발생합니다.',
    flow: ['존재하지 않는 사용자 ID 또는 누락된 JSON 필드 전달', 'None 검사 없이 user.email.lower() 호출', 'AttributeError / NullReferenceException 크래시 발생'],
    language: 'python',
    filename: 'profile_fmt.py',
    vuln: `def get_user_domain(login_id: str) -> str:
    user = User.query.filter_by(login_id=login_id).first()
    # 취약: user가 None일 가능성을 확인하지 않고 바로 역참조
    return user.email.split("@")[1]`,
    vulnHi: ['user.email.split("@")[1]'],
    safe: `def get_user_domain(login_id: str) -> str | None:
    user = User.query.filter_by(login_id=login_id).first()
    if user is None or not user.email or "@" not in user.email:
        return None
    return user.email.split("@", 1)[1]`,
    safeHi: ['if user is None or not user.email', 'split("@", 1)'],
    checklist: ['DB 조회·딕셔너리·외부 API 반환값은 역참조 전 반드시 None/null 체크(Early Return)를 수행합니다.', 'C#/TypeScript에서는 Nullable 참조 타입과 Optional Chaining(?.)을 적극 활용합니다.', '존재하지 않는 ID·누락 필드에 대한 단위 테스트를 반드시 작성합니다.'],
    residualRisk: 'None 체크를 추가해도 기본값으로 잘못된 권한이나 빈 식별자를 반환하면 논리 오류가 생길 수 있어 명확한 400/404 처리가 필요합니다.',
    service: 'Profile Domain Resolver',
    endpoint: 'GET /api/profile/domain?login_id=',
    inputLabel: '조회할 login_id',
    normalVal: 'alice',
    normalResp: '{"domain": "example.com"}',
    attackLabel: '미존재 ID로 None 역참조 유발',
    attackVal: 'nonexistent_user',
    attackLogs: [
      '$ get_user_domain("nonexistent_user")',
      '[DB] User.query.first() -> None 반환',
      '[CRASH] AttributeError: "NoneType" object has no attribute "email" (HTTP 500)',
    ],
    attackStatus: '500 CRASH',
    attackResp: '{"error": "AttributeError: NoneType has no attribute email"}',
    attackOutcome: 'null/None 검사 누락으로 비정상 예외 중단 발생',
    diagQ: 'Null/None 역참조를 예방하는 가장 깔끔한 코드 습관은?',
    diagOpts: [
      { id: 'a', label: '역참조 직전에 None·형식 가드 절(Early Return)로 검사하고 없으면 안전하게 404/None을 반환한다', correct: true, feedback: '정답입니다! 가드 절 패턴은 중첩을 줄이고 null 경계를 명확히 합니다.' },
      { id: 'b', label: 'DB에 없는 사용자는 절대 조회되지 않는다고 가정한다', correct: false, feedback: '외부 요청 파라미터는 언제든 존재하지 않는 값을 보낼 수 있습니다.' },
      { id: 'c', label: '예외가 나도 서버를 재시작하면 되므로 무시한다', correct: false, feedback: '단일 요청으로 반복 장애를 일으키는 DoS 벡터가 됩니다.' },
    ],
    patchSummary: 'None 및 이메일 형식 가드 절 추가 -> 미존재 시 안전한 404 반환',
    patchLogs: [
      '$ get_user_domain("nonexistent_user") (patched)',
      '[GUARD] user is None 감지 -> 역참조 없이 조기 종료',
      '[SAFE] HTTP 404 Not Found 정상 응답 (크래시 0건)',
    ],
    beforeCell: 'AttributeError 500 크래시',
    afterCell: 'None 가드 절 -> 404 정상 처리',
    tip: 'first(), get(), find()처럼 "없으면 None"을 반환하는 함수 다음 줄에는 항상 None 가드를 두세요.',
  }),

  buildWeakness({
    id: 'w40-improper-resource-release',
    order: 40,
    category: '코드오류',
    cwe: 'CWE-404',
    title: '부적절한 자원 해제',
    subtitle: '파일 핸들·DB 커넥션·소켓을 예외 경로에서 닫지 않아 자원 고갈(Leak)을 유발하는 약점',
    accent: '#e11d48',
    relatedIds: ['a10-exceptional-conditions', 'w38-improper-exception'],
    overview: 'open()이나 소켓·DB 연결을 연 뒤 중간에 예외가 발생해 close()가 실행되지 않으면, 파일 디스크립터와 커넥션 풀이 빠르게 고갈되어 전체 서버가 신규 요청을 받지 못합니다.',
    impact: 'Too many open files 오류, DB 커넥션 풀 고갈로 인한 전체 서비스 마비(DoS)가 발생합니다.',
    flow: ['파일·소켓 open() 후 파싱 수행', '잘못된 입력으로 중간 예외 발생 -> close() 미실행', '반복 호출 시 파일 디스크립터/커넥션 풀 고갈'],
    language: 'python',
    filename: 'file_parser.py',
    vuln: `def load_config(path: str) -> dict:
    f = open(path, "r", encoding="utf-8")
    # json.load 중 예외가 나면 f.close()가 실행되지 않고 핸들 누수
    data = json.load(f)
    f.close()
    return data`,
    vulnHi: ['f = open(path', 'f.close()'],
    safe: `def load_config(path: str) -> dict:
    # with 컨텍스트 매니저로 정상·예외 모든 경로에서 자동 close 보장
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)`,
    safeHi: ['with open(path, "r", encoding="utf-8") as f:'],
    checklist: ['Python은 with 문, C#은 using 문(IDisposable)을 사용해 모든 경로에서 자원 해제를 보장합니다.', 'HTTP 클라이언트·DB 세션·비관리 메모리(Marshal.FreeHGlobal)도 try-finally 또는 컨텍스트 매니저로 해제합니다.', '커넥션 풀에 최대 크기와 획득 타임아웃(pool_timeout)을 설정합니다.'],
    residualRisk: 'with 문을 쓰더라도 함수 외부로 열려 있는 스트림을 반환하거나 백그라운드 스레드에 넘기면 수명 관리가 깨질 수 있습니다.',
    service: 'Config File Loader',
    endpoint: 'POST /api/config/parse',
    inputLabel: '입력 파일 상태',
    normalVal: '유효 JSON 파일',
    normalResp: '{"loaded": true, "openFds": 12}',
    attackLabel: '손상 JSON 반복 전송 (핸들 누수 유발)',
    attackVal: 'invalid_json x 500 requests',
    attackLogs: [
      '$ load_config("broken.json") x 500',
      '[LEAK] JSONDecodeError로 f.close() 건너뜀 -> 미반환 파일 디스크립터 누적!',
      '[DOS] OSError: [Errno 24] Too many open files -> 서비스 마비!',
    ],
    attackStatus: 'FD EXHAUSTED',
    attackResp: '{"error": "Too many open files", "leakedHandles": 500}',
    attackOutcome: '예외 경로 자원 미해제로 파일 핸들·커넥션 고갈',
    diagQ: '파일·소켓·DB 연결의 자원 누수를 가장 확실히 방지하는 언어 패턴은?',
    diagOpts: [
      { id: 'a', label: 'Python의 with 컨텍스트 매니저 / C#의 using 문(또는 try-finally)으로 자동 해제를 보장한다', correct: true, feedback: '정답입니다! 예외가 발생해도 __exit__ / Dispose()가 반드시 호출됩니다.' },
      { id: 'b', label: '함수 맨 마지막 줄에 close()만 적어 두면 충분하다', correct: false, feedback: '중간에 예외가 나거나 조기 return하면 마지막 줄 close()는 실행되지 않습니다.' },
      { id: 'c', label: '가비지 컬렉터가 언젠가 닫아줄 때까지 기다린다', correct: false, feedback: 'GC 시점은 보장되지 않아 고부하 시 먼저 파일 핸들이 바닥납니다.' },
    ],
    patchSummary: 'with open(...) 컨텍스트 매니저 적용으로 예외 경로 포함 100% 자원 해제 보장',
    patchLogs: [
      '$ load_config("broken.json") x 500 (patched)',
      '[WITH] JSONDecodeError 발생 직후 __exit__ -> f.close() 즉시 실행',
      '[SAFE] 500회 실패 후에도 누수 핸들 0개 (openFds=12 유지)',
    ],
    beforeCell: '예외마다 핸들 누수 -> 서비스 마비',
    afterCell: 'with 자동 해제 -> 누수 0건',
    tip: '열었으면(open/connect/alloc) 반드시 with·using·finally로 닫는 짝을 먼저 작성하세요.',
  }),

  buildWeakness({
    id: 'w41-use-after-free',
    order: 41,
    category: '코드오류',
    cwe: 'CWE-416',
    title: '해제된 자원 사용',
    subtitle: '이미 해제(Free/Dispose)된 메모리 포인터나 핸들을 다시 참조해 충돌·오염을 일으키는 약점',
    accent: '#e11d48',
    relatedIds: ['w16-buffer-overflow', 'w40-improper-resource-release'],
    overview: 'C/C++이나 C# 비관리 메모리(Marshal.FreeHGlobal)에서 자원을 해제한 뒤 포인터를 초기화하지 않고 재사용(Dangling Pointer)하면, 다른 데이터가 덮어쓴 메모리를 읽거나 임의 코드 실행으로 이어집니다.',
    impact: '이중 해제(Double Free), 힙 메모리 변조, 프로세스 크래시 및 원격 코드 실행이 발생합니다.',
    flow: ['비관리 힙 버퍼 할당 및 해제(FreeHGlobal)', '포인터를 IntPtr.Zero로 비우지 않고 재접근', '이미 재할당된 힙 메모리를 잘못 읽기/쓰기'],
    language: 'csharp',
    filename: 'NativeBuffer.cs',
    vuln: `IntPtr ptr = Marshal.AllocHGlobal(64);
Marshal.FreeHGlobal(ptr);
// 취약: 해제된 포인터(Dangling Pointer)를 다시 참조·이중 해제 위험
byte first = Marshal.ReadByte(ptr);`,
    vulnHi: ['Marshal.FreeHGlobal(ptr);', 'Marshal.ReadByte(ptr);'],
    safe: `IntPtr ptr = Marshal.AllocHGlobal(64);
try {
    byte first = Marshal.ReadByte(ptr);
    ProcessByte(first);
} finally {
    if (ptr != IntPtr.Zero) {
        Marshal.FreeHGlobal(ptr);
        ptr = IntPtr.Zero; // 해제 즉시 널 포인터로 무효화
    }
}`,
    safeHi: ['finally', 'ptr = IntPtr.Zero;'],
    checklist: ['비관리 메모리·핸들은 해제 즉시 포인터를 NULL / IntPtr.Zero로 초기화합니다.', 'C#에서는 SafeHandle + using 패턴을 사용해 수명과 단일 해제를 보장합니다.', '가능하면 비관리 포인터 대신 관리되는 byte[] / Span<byte>를 사용합니다.'],
    residualRisk: '멀티스레드 환경에서는 한 스레드가 해제하는 동안 다른 스레드가 같은 핸들에 접근할 수 있으므로 동기화나 SafeHandle 참조 카운팅이 필요합니다.',
    service: 'Unmanaged Buffer Handler',
    endpoint: 'NATIVE ReadAfterFree()',
    inputLabel: '메모리 수명 시나리오',
    normalVal: '할당 -> 읽기 -> finally 해제',
    normalResp: '{"status": "ok", "freedOnce": true}',
    attackLabel: 'Use-After-Free (해제 후 포인터 재참조)',
    attackVal: 'FreeHGlobal(ptr) -> ReadByte(ptr)',
    attackLogs: [
      '$ Marshal.FreeHGlobal(0x7ff01200) -> 힙 반환 완료',
      '[WARN] ptr 미초기화 상태로 Marshal.ReadByte(0x7ff01200) 호출!',
      '[UAF] 해제된 메모리 영역 접근 -> 힙 오염 / AccessViolationException!',
    ],
    attackStatus: 'USE-AFTER-FREE',
    attackResp: '{"error": "AccessViolation / Dangling Pointer Reference"}',
    attackOutcome: '해제된 힙 포인터 재참조로 메모리 손상 및 크래시',
    diagQ: '비관리 메모리에서 해제된 자원 사용(UAF)과 이중 해제를 막는 가장 안전한 습관은?',
    diagOpts: [
      { id: 'a', label: 'try-finally(또는 SafeHandle)에서 사용 종료 후 1회만 해제하고 즉시 포인터를 IntPtr.Zero로 초기화한다', correct: true, feedback: '정답입니다! 해제 후 널 초기화와 SafeHandle 래핑이 UAF·Double Free를 함께 막습니다.' },
      { id: 'b', label: '메모리를 아예 해제하지 않는다', correct: false, feedback: '해제하지 않으면 메모리 누수(CWE-404)로 프로세스가 종료됩니다.' },
      { id: 'c', label: 'FreeHGlobal을 두 번 호출해 확실히 비운다', correct: false, feedback: '이중 해제(Double Free) 자체가 심각한 힙 손상 취약점입니다.' },
    ],
    patchSummary: 'try-finally 단일 해제 + ptr = IntPtr.Zero 즉시 무효화 적용',
    patchLogs: [
      '$ safe native read -> finally FreeHGlobal -> ptr = IntPtr.Zero (patched)',
      '[OK] 해제 이후 포인터 값 = 0x0 (재접근 시 즉시 감지)',
      '[SAFE] UAF 및 이중 해제 경로 제거 완료',
    ],
    beforeCell: 'Dangling Pointer 접근(UAF)',
    afterCell: 'finally 단일 해제 + Zero 초기화',
    tip: 'Python 본문 가이드 외 확장 약점(C/C++/비관리 C#)이지만, 네이티브 모듈·ctypes를 다룰 때 반드시 챙겨야 합니다.',
  }),

  buildWeakness({
    id: 'w42-uninitialized-variable',
    order: 42,
    category: '코드오류',
    cwe: 'CWE-457',
    title: '초기화되지 않은 변수 사용',
    subtitle: '분기 누락 등으로 초기화되지 않은 변수를 조건 판단이나 반환에 사용해 오동작·정보 노출을 부르는 약점',
    accent: '#e11d48',
    relatedIds: ['a10-exceptional-conditions', 'w39-null-pointer'],
    overview: 'C/C++에서는 초기화되지 않은 지역 변수에 이전 스택의 쓰레기 값(이전 비밀번호 잔재 등)이 들어 있어 보안 분기가 오동작하고, Python/JS에서도 특정 분기 누락 시 UnboundLocalError가 발생합니다.',
    impact: '이전 스택 메모리 노출(C/C++), 예상치 못한 권한 분기 통과, 런타임 크래시가 발생합니다.',
    flow: ['조건 분기 진입 전 변수 is_authorized 미초기화', '일부 else 분기 누락으로 미초기화 상태 유지', '이전 스택 값(0이 아님) 또는 예외로 잘못된 판단'],
    language: 'c',
    filename: 'auth_flag.c',
    vuln: `int check_access(int role_code) {
    int allowed; // 취약: 초기화하지 않으면 스택 쓰레기 값(non-zero) 잔존 가능
    if (role_code == 1) {
        allowed = 1;
    }
    return allowed;
}`,
    vulnHi: ['int allowed;', 'return allowed;'],
    safe: `int check_access(int role_code) {
    // 안전: 선언 시점부터 기본 거부(0)로 명시적 초기화
    int allowed = 0;
    if (role_code == 1) {
        allowed = 1;
    }
    return allowed;
}`,
    safeHi: ['int allowed = 0;'],
    checklist: ['모든 변수는 선언과 동시에 안전한 기본값(보안 플래그는 false/0)으로 초기화합니다.', '모든 if/switch 분기에 명확한 else/default 기본 처리 경로를 둡니다.', '컴파일러 경고(-Wall -Werror, TypeScript strict)로 미초기화 변수 사용을 빌드 단계에서 차단합니다.'],
    residualRisk: '기본값으로 초기화하더라도 잘못된 기본값(예: allowed = 1)을 넣으면 기본 허용 취약점이 되므로 보안 플래그는 항상 보수적(거부) 값으로 초기화해야 합니다.',
    service: 'Access Flag Evaluator',
    endpoint: 'FUNC check_access(role_code)',
    inputLabel: 'role_code 입력값',
    normalVal: 'role_code=1 (관리자)',
    normalResp: '{"allowed": 1}',
    attackLabel: '분기 누락 (role_code=0 -> 스택 잔재 non-zero)',
    attackVal: 'role_code=0 (미초기화 스택 값=0x7f1a)',
    attackLogs: [
      '$ check_access(role_code=0)',
      '[WARN] if (role_code == 1) 미진입 -> allowed 미초기화!',
      '[LEAK/BYPASS] 이전 스택 잔재값 0x7f1a(참) 반환 -> 권한 검사 통과!',
    ],
    attackStatus: 'BYPASSED (UNINIT)',
    attackResp: '{"allowed": 32538, "meaning": "truthy -> 권한 우회!"}',
    attackOutcome: '미초기화 스택 쓰레기 값이 참(non-zero)으로 평가되어 접근 허용',
    diagQ: '보안 플래그 변수를 선언할 때 반드시 지켜야 하는 원칙은?',
    diagOpts: [
      { id: 'a', label: '선언 시점부터 기본 거부 값(0 / false)으로 명시적 초기화하고 컴파일러 경고를 켠다', correct: true, feedback: '정답입니다! 명시적 기본 거부 초기화가 분기 누락 사고를 방지합니다.' },
      { id: 'b', label: '지역 변수는 항상 0으로 자동 초기화되므로 신경 쓰지 않는다', correct: false, feedback: 'C/C++의 스택 지역 변수는 자동 초기화되지 않으며 쓰레기 값이 들어 있습니다.' },
      { id: 'c', label: 'allowed = 1로 초기화한 뒤 틀릴 때만 0으로 바꾼다', correct: false, feedback: '기본 허용 초기화는 조건 누락 시 권한 우회로 직결됩니다.' },
    ],
    patchSummary: '선언 시 기본 거부 초기화(int allowed = 0) 및 strict 경고 활성화',
    patchLogs: [
      '$ check_access(role_code=0) (patched)',
      '[OK] allowed = 0 (명시적 기본 거부 초기화)',
      '[BLOCK] 반환값 0 -> 권한 없음 차단',
    ],
    beforeCell: '스택 잔재(32538) 반환 -> 우회',
    afterCell: '기본값 0 반환 -> 안전 차단',
    tip: 'Python에서도 모든 분기 전에 변수를 안전 기본값으로 초기화해 UnboundLocalError와 로직 누락을 막으세요.',
  }),

  buildWeakness({
    id: 'w43-unsafe-deserialization',
    order: 43,
    category: '코드오류',
    cwe: 'CWE-502',
    title: '신뢰할 수 없는 데이터의 역직렬화',
    subtitle: '외부 바이트열을 pickle·yaml.load·BinaryFormatter 등으로 역직렬화해 임의 코드를 실행하는 약점',
    accent: '#e11d48',
    relatedIds: ['a08-integrity-failures', 'w02-code-injection'],
    overview: '객체 그래프 전체를 복원하는 직렬화 포맷(Python pickle, PyYAML unsafe load, .NET BinaryFormatter)은 역직렬화 도중 임의 클래스 생성자와 함수를 호출할 수 있어 원격 코드 실행으로 직결됩니다.',
    impact: '단일 HTTP 요청이나 캐시·큐 메시지 변조로 서버 원격 코드 실행(RCE)이 발생합니다.',
    flow: ['외부 YAML/직렬화 설정 업로드', 'yaml.load(text, Loader=yaml.Loader) 호출', '!!python/object/apply:os.system 태그가 서버 명령 실행'],
    language: 'python',
    filename: 'yaml_loader.py',
    vuln: `import yaml

def parse_rules(raw_yaml: str):
    # 취약: 전체 Python 객체 생성을 허용하는 unsafe Loader 사용
    return yaml.load(raw_yaml, Loader=yaml.UnsafeLoader)`,
    vulnHi: ['Loader=yaml.UnsafeLoader', 'yaml.load'],
    safe: `import yaml

def parse_rules(raw_yaml: str) -> dict:
    # 안전: 기본 데이터 타입(dict, list, str, int)만 허용하는 safe_load 사용
    data = yaml.safe_load(raw_yaml)
    if not isinstance(data, dict):
        raise ValueError("올바른 YAML 객체 형식이 아닙니다.")
    return data`,
    safeHi: ['yaml.safe_load(raw_yaml)', 'isinstance(data, dict)'],
    checklist: ['외부 입력에는 JSON 또는 yaml.safe_load()처럼 순수 데이터만 복원하는 파서를 사용합니다.', 'Python pickle, .NET BinaryFormatter, Java ObjectInputStream을 외부 입력에 금지합니다.', '역직렬화 후 허용 스키마·필드 타입을 명시적으로 검증합니다.'],
    residualRisk: 'yaml.safe_load()라도 거대한 앵커/별칭(YAML Bomb) 입력은 메모리를 소모할 수 있으므로 입력 바이트 크기 상한을 함께 제한합니다.',
    service: 'Rule YAML Importer',
    endpoint: 'POST /api/rules/import',
    inputLabel: 'YAML 규칙 페이로드',
    normalVal: 'max_retry: 3\\ntimeout: 10',
    normalResp: '{"max_retry": 3, "timeout": 10}',
    attackLabel: 'YAML 역직렬화 RCE (!!python/object/apply)',
    attackVal: '!!python/object/apply:os.system ["whoami"]',
    attackLogs: [
      '$ yaml.load("!!python/object/apply:os.system [\'whoami\']", Loader=UnsafeLoader)',
      '[WARN] UnsafeLoader가 !!python/object/apply 태그를 Python 호출로 해석!',
      '[RCE] os.system("whoami") 실행 트리거 감지!',
    ],
    attackStatus: 'RCE TRIGGERED',
    attackResp: '{"warning": "YAML 역직렬화 중 임의 Python 함수 호출됨"}',
    attackOutcome: '안전하지 않은 YAML 로더로 인해 파일 파싱 시 RCE 발생',
    diagQ: '외부에서 업로드된 YAML 설정 파일을 안전하게 파싱하는 방법은?',
    diagOpts: [
      { id: 'a', label: 'yaml.safe_load()를 사용하고 최상위 구조와 필드 타입을 검증한다', correct: true, feedback: '정답입니다! safe_load는 Python 임의 객체 태그(!!python/...)를 거부하고 순수 데이터만 로드합니다.' },
      { id: 'b', label: 'pickle.loads()로 포맷을 바꾼다', correct: false, feedback: 'pickle 역시 외부 입력에 대해 대표적인 RCE 취약 포맷입니다.' },
      { id: 'c', label: '파일 확장자가 .yml인지만 확인한다', correct: false, feedback: '정상 .yml 파일 안에 악성 태그를 넣는 공격입니다.' },
    ],
    patchSummary: 'yaml.UnsafeLoader 제거 -> yaml.safe_load() + 스키마 타입 검증 적용',
    patchLogs: [
      '$ yaml.safe_load("!!python/object/apply:os.system [\'whoami\']") (patched)',
      '[BLOCK] ConstructorError: could not determine a constructor for tag "!!python/object/apply"',
      '[SAFE] HTTP 400 Bad Request 반환 (코드 실행 차단)',
    ],
    beforeCell: 'os.system() RCE 트리거',
    afterCell: 'ConstructorError -> 400 차단',
    tip: '외부 데이터 교환에는 항상 "코드 실행 기능이 없는 데이터 전용 포맷(JSON, safe_load)"을 선택하세요.',
  }),

  // ── 6. 캡슐화 (4개: #44~#47) ───────────────────────────────────────────
  buildWeakness({
    id: 'w44-session-data-exposure',
    order: 44,
    category: '캡슐화',
    cwe: 'CWE-488',
    title: '잘못된 세션에 의한 데이터 정보 노출',
    subtitle: '전역/클래스 공유 변수에 사용자별 요청 데이터를 저장해 다른 사용자에게 섞여 노출되는 약점',
    accent: '#0891b2',
    relatedIds: ['a01-broken-access-control', 'w46-return-private-array'],
    overview: 'Flask·ASP.NET 같은 다중 스레드/요청 웹 서버에서 모듈 전역 변수나 싱글턴 인스턴스 필드에 현재 사용자 정보를 저장하면, 동시에 접속한 다른 사용자의 응답에 타인 정보가 섞여 나갑니다.',
    impact: '다른 사용자의 프로필·주문 내역·권한이 교차 노출되는 심각한 세션 혼선이 발생합니다.',
    flow: ['사용자 A 요청이 전역 변수 current_profile 갱신', '사용자 B 요청이 직후 같은 전역 변수를 덮어쓰거나 읽음', '사용자 A 응답에 사용자 B의 개인정보가 반환됨'],
    language: 'python',
    filename: 'profile_state.py',
    vuln: `# 취약: 모든 요청 스레드가 공유하는 모듈 전역 변수에 사용자 상태 저장
CURRENT_PROFILE = {}

@app.get("/api/me")
def get_me():
    CURRENT_PROFILE["user"] = load_user(get_jwt_identity())
    return jsonify(CURRENT_PROFILE["user"])`,
    vulnHi: ['CURRENT_PROFILE = {}', 'CURRENT_PROFILE["user"]'],
    safe: `from flask import g

@app.get("/api/me")
def get_me():
    # 안전: 요청별 격리 지역 변수 또는 flask.g(요청 컨텍스트)만 사용
    profile = load_user(get_jwt_identity())
    g.current_profile = profile
    return jsonify(profile)`,
    safeHi: ['profile = load_user', 'g.current_profile'],
    checklist: ['사용자별 데이터는 모듈 전역 변수·싱글턴 필드·클래스 속성에 절대 저장하지 않습니다.', '함수 지역 변수, 요청 컨텍스트(flask.g / HttpContext.Items), 또는 사용자별 세션 저장소만 사용합니다.', '동시 다중 사용자 요청 테스트로 응답 교차 오염 여부를 확인합니다.'],
    residualRisk: 'CDN이나 리버스 프록시 캐시에 개인화 응답이 캐시되어도 세션 교차 노출이 일어나므로 인증 API에는 Cache-Control: no-store가 필수입니다.',
    service: 'Multi-User Profile API',
    endpoint: 'GET /api/me (Concurrent A & B)',
    inputLabel: '동시 접속 시뮬레이션',
    normalVal: '단독 접속 (User A)',
    normalResp: '{"user": "alice", "email": "alice@corp.test"}',
    attackLabel: '동시 접속 교차 오염 (User A 응답에 User B 노출)',
    attackVal: 'User A & User B 동시 GET /api/me',
    attackLogs: [
      '$ Thread-1(alice) -> CURRENT_PROFILE["user"] = alice',
      '$ Thread-2(bob)   -> CURRENT_PROFILE["user"] = bob (전역 dict 덮어씀!)',
      '[LEAK] Thread-1(alice)가 bob의 이메일·프로필을 응답으로 수신!',
    ],
    attackStatus: 'CROSS-SESSION LEAK',
    attackResp: '{"requester": "alice", "returnedProfile": "bob@corp.test"}',
    attackOutcome: '전역 상태 공유로 타 사용자 개인정보 교차 유출',
    diagQ: '웹 서버에서 요청별 사용자 데이터를 안전하게 보관하는 위치는?',
    diagOpts: [
      { id: 'a', label: '핸들러 지역 변수 또는 프레임워크의 요청 격리 객체(flask.g / HttpContext.Items)', correct: true, feedback: '정답입니다! 요청이 끝나면 자동 폐기되고 다른 요청과 완전히 격리됩니다.' },
      { id: 'b', label: '모듈 최상단 global dict 변수', correct: false, feedback: '모든 스레드와 요청이 같은 dict를 공유해 세션 데이터가 뒤섞입니다.' },
      { id: 'c', label: '컨트롤러 클래스의 static 필드', correct: false, feedback: 'static 필드 역시 모든 사용자가 공유하므로 교차 노출이 발생합니다.' },
    ],
    patchSummary: '전역 CURRENT_PROFILE 제거 -> 요청별 지역 변수/flask.g 및 Cache-Control: no-store 적용',
    patchLogs: [
      '$ Thread-1(alice) & Thread-2(bob) 동시 요청 (patched)',
      '[ISO] 각 요청 스택 지역 변수로 완전 격리 실행',
      '[SAFE] alice -> alice 프로필, bob -> bob 프로필 정확 반환',
    ],
    beforeCell: 'alice에게 bob 프로필 노출',
    afterCell: '요청별 완전 격리 응답',
    tip: '인증 API 응답에는 Cache-Control: no-store 헤더를 함께 붙여 중간 캐시 교차 노출도 예방하세요.',
  }),

  buildWeakness({
    id: 'w45-leftover-debug-code',
    order: 45,
    category: '캡슐화',
    cwe: 'CWE-489',
    title: '제거되지 않고 남은 디버그 코드',
    subtitle: '개발 편의를 위해 만든 테스트 백도어·임시 로그인 우회·디버그 엔드포인트가 운영에 남은 약점',
    accent: '#0891b2',
    relatedIds: ['a02-security-misconfiguration', 'w30-sensitive-info-in-comments'],
    overview: '개발 중 빠르게 관리자 화면을 보려고 넣어둔 ?debug_admin=1 분기나 /api/debug/env 같은 임시 엔드포인트를 제거하지 않고 배포하면 누구나 인증을 우회할 수 있습니다.',
    impact: '인증 완전 우회, 서버 환경변수·비밀키 덤프, 운영 데이터 무단 조작이 발생합니다.',
    flow: ['운영 서버로 ?debug=1 또는 /api/debug/config 호출', '제거되지 않은 개발용 백도어 분기 활성화', '비밀번호 없이 관리자 세션 발급 및 환경변수 노출'],
    language: 'python',
    filename: 'debug_backdoor.py',
    vuln: `@app.post("/api/login")
def login():
    # 취약: 개발 중 추가한 테스트 우회 코드가 운영에 그대로 잔존
    if request.args.get("dev_bypass") == "true":
        return issue_token("admin")
    return normal_login()`,
    vulnHi: ['request.args.get("dev_bypass") == "true"', 'issue_token("admin")'],
    safe: `@app.post("/api/login")
def login():
    # 안전: 운영 코드에 인증 우회·디버그 엔드포인트를 두지 않고
    # 자동화 테스트는 별도 tests/ 디렉터리의 모킹/픽스처로만 수행
    return normal_login()`,
    safeHi: ['return normal_login()'],
    checklist: ['운영 소스코드에 인증 우회 플래그, 임시 관리자 생성, /debug/env 경로를 넣지 않습니다.', '테스트용 계정과 모킹은 배포 아티팩트에서 제외되는 tests/ 폴더에서만 관리합니다.', '배포 전 코드 리뷰와 라우트 목록 점검으로 등록된 엔드포인트가 명세와 일치하는지 확인합니다.'],
    residualRisk: '라우트를 등록하지 않고 파일만 남겨 두어도 실수로 다시 import될 위험이 있으므로 미사용 레거시 파일은 과감히 제거하는 것이 안전합니다.',
    service: 'Auth Login Endpoint',
    endpoint: 'POST /api/login?dev_bypass=true',
    inputLabel: '로그인 요청 파라미터',
    normalVal: 'POST /api/login (정상 자격증명)',
    normalResp: '{"status": "success", "role": "USER"}',
    attackLabel: '잔존 디버그 백도어 (?dev_bypass=true)',
    attackVal: '?dev_bypass=true (비밀번호 없음)',
    attackLogs: [
      '$ POST /api/login?dev_bypass=true',
      '[WARN] 제거되지 않은 개발 우회 분기 진입!',
      '[BREACH] 비밀번호 검증 없이 admin 토큰 즉시 발급됨!',
    ],
    attackStatus: '200 OK (백도어 우회)',
    attackResp: '{"token": "admin_jwt...", "bypassed": true}',
    attackOutcome: '남아 있던 개발용 디버그 코드로 관리자 인증 완전 우회',
    diagQ: '개발 편의용 테스트 로그인 코드를 안전하게 관리하는 방법은?',
    diagOpts: [
      { id: 'a', label: '운영 앱 코드에서 완전히 제거하고, 테스트는 tests/ 폴더의 단위 테스트 픽스처로만 분리한다', correct: true, feedback: '정답입니다! 운영 코드 자체에 우회 분기가 없어야 설정 실수로 활성화될 위험이 사라집니다.' },
      { id: 'b', label: '파라미터 이름만 ?dev_bypass 대신 ?xyz99로 바꾼다', correct: false, feedback: '이름 숨기기는 코드나 트래픽 노출 시 즉시 뚫립니다.' },
      { id: 'c', label: '주석으로 "운영에서 쓰지 마세요"라고 적어 둔다', correct: false, feedback: '주석은 실행을 막아주지 않습니다.' },
    ],
    patchSummary: 'dev_bypass 디버그 우회 코드 완전 제거 + 정상 인증 단일 경로 유지',
    patchLogs: [
      '$ POST /api/login?dev_bypass=true (patched)',
      '[AUTH] dev_bypass 쿼리 무시 -> 정상 아이디·비밀번호 검증 수행',
      '[BLOCK] HTTP 401 Unauthorized 반환',
    ],
    beforeCell: '쿼리 1개로 admin 토큰 발급',
    afterCell: '백도어 제거 -> 401 정상 차단',
    tip: '개발 편의 코드는 반드시 운영 코드와 분리된 테스트 스위트에만 작성하세요.',
  }),

  buildWeakness({
    id: 'w46-return-private-array',
    order: 46,
    category: '캡슐화',
    cwe: 'CWE-495',
    title: 'Public 메소드로부터 반환된 Private 배열',
    subtitle: '클래스 내부의 private 배열/컬렉션 참조를 그대로 반환해 외부에서 내부 상태를 변조할 수 있는 약점',
    accent: '#0891b2',
    relatedIds: ['w47-assign-public-to-private', 'w44-session-data-exposure'],
    overview: '객체의 private 권한 목록이나 허용 IP 배열을 복사 없이 참조 그대로 return 하면, 호출자가 반환받은 배열을 수정할 때 객체 내부의 보안 정책 배열까지 함께 변조됩니다.',
    impact: '호출 측 코드가 보안 허용 목록(allowedRoles/allowedIps)에 임의 권한을 몰래 추가할 수 있습니다.',
    flow: ['getAllowedRoles()가 내부 private 배열 참조 직접 반환', '외부 호출자가 반환 배열의 [0] 요소를 "ADMIN"으로 덮어씀', '원본 객체의 내부 보안 정책 배열이 함께 오염됨'],
    language: 'csharp',
    filename: 'AccessPolicy.cs',
    vuln: `public class AccessPolicy {
    private string[] allowedRoles = { "USER", "VIEWER" };

    // 취약: private 배열의 원본 참조를 그대로 외부에 반환
    public string[] GetAllowedRoles() => allowedRoles;
}`,
    vulnHi: ['return allowedRoles;', '=> allowedRoles;'],
    safe: `public class AccessPolicy {
    private readonly string[] allowedRoles = { "USER", "VIEWER" };

    // 안전: 방어적 복사본(또는 읽기 전용 컬렉션) 반환으로 내부 상태 보호
    public string[] GetAllowedRoles() => (string[])allowedRoles.Clone();
}`,
    safeHi: ['(string[])allowedRoles.Clone()', 'readonly'],
    checklist: ['내부 가변 배열/리스트를 반환할 때는 방어적 복사(Clone, list(items), tuple) 또는 IReadOnlyList를 반환합니다.', '객체 요소까지 가변이라면 얕은 복사가 아닌 불변 DTO/깊은 복사를 고려합니다.', 'Python에서는 불변 컬렉션(tuple, frozenset)을 기본으로 사용하면 실수를 크게 줄입니다.'],
    residualRisk: '얕은 복사(Clone)는 배열 구조 변경은 막지만 배열 안에 담긴 가변 객체의 필드 수정까지 막지는 못하므로 불변 객체(string/record)와 조합해야 합니다.',
    service: 'Role Policy Object',
    endpoint: 'METHOD AccessPolicy.GetAllowedRoles()',
    inputLabel: '반환 배열 조작 시뮬레이션',
    normalVal: '목록 단순 조회',
    normalResp: '["USER", "VIEWER"]',
    attackLabel: '반환 참조 변조 (roles[0] = "ADMIN")',
    attackVal: 'var r = policy.GetAllowedRoles(); r[0] = "ADMIN";',
    attackLogs: [
      '$ r = policy.GetAllowedRoles(); r[0] = "ADMIN"',
      '[WARN] 원본 배열 참조가 공유됨 -> policy 내부 allowedRoles[0]까지 "ADMIN"으로 변경!',
      '[BREACH] 캡슐화 붕괴로 객체 내부 보안 정책 무단 변조!',
    ],
    attackStatus: 'INTERNAL STATE MUTATED',
    attackResp: '{"internalAllowedRoles": ["ADMIN", "VIEWER"]}',
    attackOutcome: 'private 배열 참조 노출로 객체 내부 보안 정책 변조',
    diagQ: 'private 배열 반환으로 인한 캡슐화 붕괴를 막는 올바른 방법은?',
    diagOpts: [
      { id: 'a', label: '배열의 방어적 복사본(Clone)이나 읽기 전용 컬렉션(IReadOnlyList/tuple)을 반환한다', correct: true, feedback: '정답입니다! 외부에서 반환값을 수정해도 객체 내부 원본 배열은 영향을 받지 않습니다.' },
      { id: 'b', label: 'allowedRoles 필드 이름만 _roles로 바꾼다', correct: false, feedback: '변수명과 무관하게 같은 메모리 참조가 반환되면 동일하게 변조됩니다.' },
      { id: 'c', label: '메서드 주석에 "수정하지 마세요"라고 적는다', correct: false, feedback: '주석은 런타임 변조를 강제 차단하지 못합니다.' },
    ],
    patchSummary: '방어적 복사(Clone) 반환으로 내부 private 배열 참조 격리 적용',
    patchLogs: [
      '$ r = policy.GetAllowedRoles(); r[0] = "ADMIN" (patched)',
      '[OK] 복사본 r만 변경됨 -> 원본 policy 내부 배열은 ["USER", "VIEWER"] 유지',
      '[SAFE] 캡슐화 무결성 보존 확인',
    ],
    beforeCell: '내부 정책 배열이 ["ADMIN",...]로 변조',
    afterCell: '원본 ["USER","VIEWER"] 안전 유지',
    tip: 'Python에서는 list 대신 tuple/frozenset을 반환하면 자연스럽게 불변 캡슐화를 지킬 수 있습니다.',
  }),

  buildWeakness({
    id: 'w47-assign-public-to-private',
    order: 47,
    category: '캡슐화',
    cwe: 'CWE-496',
    title: 'Private 배열에 Public 데이터 할당',
    subtitle: '외부에서 전달받은 가변 배열 참조를 복사 없이 private 필드에 대입해 나중에 변조되는 약점',
    accent: '#0891b2',
    relatedIds: ['w46-return-private-array', 'w44-session-data-exposure'],
    overview: '생성자나 Setter에서 외부 배열을 this.roles = inputRoles 처럼 그대로 대입하면, 검증을 마친 뒤에도 호출자가 원래 가지고 있던 배열 참조를 수정해 객체 내부 데이터를 바꿀 수 있습니다.',
    impact: '생성 시점 유효성 검증을 통과한 뒤, 외부 참조를 통해 허용 목록이나 서명 바이트 배열이 변조됩니다.',
    flow: ['외부 배열 roles=["USER"]를 객체 생성자에 전달', '방어적 복사 없이 private 필드에 참조 그대로 저장', '호출자가 생성 직후 roles[0]="ADMIN"으로 바꿔 내부 상태 오염'],
    language: 'csharp',
    filename: 'UserContext.cs',
    vuln: `public class UserContext {
    private string[] roles;

    public void SetRoles(string[] inputRoles) {
        // 취약: 외부에서 넘긴 배열 참조를 복사 없이 그대로 대입
        this.roles = inputRoles;
    }
}`,
    vulnHi: ['this.roles = inputRoles;'],
    safe: `public class UserContext {
    private string[] roles = Array.Empty<string>();

    public void SetRoles(string[] inputRoles) {
        // 안전: null 검사 + 방어적 복사본을 생성해 내부 필드에 보관
        this.roles = inputRoles == null ? Array.Empty<string>() : (string[])inputRoles.Clone();
    }
}`,
    safeHi: ['(string[])inputRoles.Clone()', 'Array.Empty<string>()'],
    checklist: ['외부에서 받은 가변 배열·리스트·딕셔너리를 private 필드에 저장할 때는 반드시 방어적 복사본을 저장합니다.', '입력 검증은 반드시 복사본을 만든 뒤에 수행해 검증과 저장 사이의 TOCTOU를 막습니다.', '불변 타입(string, tuple, ImmutableArray)으로 변환해 보관하면 가장 안전합니다.'],
    residualRisk: '복사 전 원본 배열을 먼저 검증하면 멀티스레드 환경에서 검증 직후·복사 직전에 외부 스레드가 값을 바꿀 수 있으므로 "복사 후 검증" 순서가 더 안전합니다.',
    service: 'UserContext Setter',
    endpoint: 'METHOD UserContext.SetRoles(input)',
    inputLabel: '외부 배열 수정 시뮬레이션',
    normalVal: 'input=["USER"] 설정 후 수정 없음',
    normalResp: '{"roles": ["USER"]}',
    attackLabel: '설정 후 외부 배열 변조 (input[0] = "ADMIN")',
    attackVal: 'ctx.SetRoles(input); input[0] = "ADMIN";',
    attackLogs: [
      '$ input = ["USER"]; ctx.SetRoles(input)',
      '$ input[0] = "ADMIN" (외부 배열 변경)',
      '[BREACH] 참조 공유로 ctx 내부 private roles까지 ["ADMIN"]으로 변조됨!',
    ],
    attackStatus: 'PRIVATE FIELD TAMPERED',
    attackResp: '{"ctxInternalRoles": ["ADMIN"]}',
    attackOutcome: '외부 참조 유지를 통해 객체 내부 private 배열 무단 변조',
    diagQ: '외부 배열을 객체 내부 private 필드에 저장할 때 가장 안전한 순서는?',
    diagOpts: [
      { id: 'a', label: '외부 배열을 방어적으로 복사(Clone/tuple 변환)한 뒤 복사본을 검증해 내부 필드에 저장한다', correct: true, feedback: '정답입니다! 복사 후 검증 순서로 처리하면 외부 스레드 변조까지 차단할 수 있습니다.' },
      { id: 'b', label: '배열을 검증한 뒤 참조를 그대로 대입한다', correct: false, feedback: '대입 이후 호출자가 원본 배열을 수정하면 검증 결과가 무효화됩니다.' },
      { id: 'c', label: 'private 필드를 public으로 바꾼다', correct: false, feedback: '캡슐화가 완전히 사라져 더 취약해집니다.' },
    ],
    patchSummary: 'SetRoles 시 방어적 복사((string[])inputRoles.Clone()) 적용',
    patchLogs: [
      '$ input = ["USER"]; ctx.SetRoles(input); input[0] = "ADMIN" (patched)',
      '[OK] input 변경이 ctx 내부 복사본에 영향을 주지 않음',
      '[SAFE] ctx 내부 roles = ["USER"] 그대로 보존',
    ],
    beforeCell: '외부 변경으로 내부 roles="ADMIN"',
    afterCell: '방어적 복사 -> 내부 ["USER"] 유지',
    tip: 'CWE-495(반환 시 복사)와 CWE-496(할당 시 복사)은 캡슐화 보호의 양쪽 문입니다.',
  }),

  // ── 7. API 오용 (2개: #48~#49) ──────────────────────────────────────────
  buildWeakness({
    id: 'w48-dns-security-decision',
    order: 48,
    category: 'API 오용',
    cwe: 'CWE-247',
    title: 'DNS lookup에 의존한 보안결정',
    subtitle: '역방향 DNS 조회(PTR 레코드) 호스트명을 신뢰해 접근 통제나 인증을 허용하는 약점',
    accent: '#4f46e5',
    relatedIds: ['w15-untrusted-security-decision', 'w12-ssrf'],
    overview: '클라이언트 IP의 역방향 DNS 조회(socket.gethostbyaddr) 결과가 ".trusted.corp"로 끝나는지 보고 관리자 접근을 허용하면, 공격자가 자신의 IP에 대한 PTR 레코드를 조작해 손쉽게 인증을 우회합니다.',
    impact: '외부 공격자가 PTR 레코드 위조만으로 사내 전용 API·관리자 페이지에 접근합니다.',
    flow: ['외부 공격자 IP에서 접속', 'socket.gethostbyaddr(ip) 결과가 *.trusted.corp인지 검사', '공격자가 제어하는 DNS PTR 레코드 위조로 보안 검사 통과'],
    language: 'python',
    filename: 'dns_auth.py',
    vuln: `import socket

def is_trusted_host(client_ip: str) -> bool:
    # 취약: 공격자가 조작 가능한 역방향 DNS(PTR) 이름으로 신뢰 판단
    hostname = socket.gethostbyaddr(client_ip)[0]
    return hostname.endswith(".trusted.corp")`,
    vulnHi: ['socket.gethostbyaddr(client_ip)', 'endswith(".trusted.corp")'],
    safe: `import hmac

def is_trusted_client(provided_token: str, expected_token: str) -> bool:
    # 안전: DNS 이름 대신 상호 TLS(mTLS) 인증서 또는 서명 토큰으로 신원 검증
    return hmac.compare_digest(provided_token, expected_token)`,
    safeHi: ['hmac.compare_digest'],
    checklist: ['인증·접근 통제 판단에 역방향 DNS(gethostbyaddr/PTR)나 도메인 이름 조회를 사용하지 않습니다.', '클라이언트 신원 확인은 mTLS 클라이언트 인증서, 서명된 JWT/HMAC, 또는 고정 방화벽 IP 허용 목록으로 수행합니다.', 'DNS 조회 자체가 느리거나 실패할 수 있어 가용성 위험도 함께 줄어듭니다.'],
    residualRisk: '고정 IP 허용 목록만 쓸 때도 공용 IP 변경이나 내부 NAT 공유가 있을 수 있으므로 암호학적 인증(JWT/mTLS)을 주 인증 수단으로 삼아야 합니다.',
    service: 'Internal Admin Gate',
    endpoint: 'GET /api/internal/metrics',
    inputLabel: '접속 클라이언트 검증 방식',
    normalVal: '사내 클라이언트 + mTLS/토큰 인증',
    normalResp: '{"metrics": {"cpu": 18}}',
    attackLabel: 'PTR 역방향 DNS 스푸핑 (fake.trusted.corp)',
    attackVal: 'IP=198.51.100.77 (PTR="evil.trusted.corp")',
    attackLogs: [
      '$ gethostbyaddr("198.51.100.77") -> "evil.trusted.corp"',
      '[WARN] .endswith(".trusted.corp") == True! 공격자 조작 PTR을 신뢰함!',
      '[BYPASS] 외부 IP가 사내 신뢰 호스트로 오인되어 내부 지표 접근 성공!',
    ],
    attackStatus: '200 OK (DNS 스푸핑 우회)',
    attackResp: '{"trusted": true, "spoofedPtr": "evil.trusted.corp"}',
    attackOutcome: '역방향 DNS PTR 레코드 조작으로 접근 통제 우회',
    diagQ: '역방향 DNS 조회(PTR)를 보안 접근 통제에 사용하면 안 되는 이유는?',
    diagOpts: [
      { id: 'a', label: 'IP 대역을 보유한 공격자가 자신의 PTR 레코드를 원하는 도메인 이름으로 자유롭게 설정할 수 있기 때문이다', correct: true, feedback: '정답입니다! DNS PTR은 암호학적 인증이 아니므로 mTLS나 서명 토큰으로 대체해야 합니다.' },
      { id: 'b', label: 'IPv4에서는 DNS 조회가 불가능하기 때문이다', correct: false, feedback: '조회는 되지만 공격자가 응답 문자열을 조작할 수 있어 신뢰할 수 없습니다.' },
      { id: 'c', label: '도메인 이름 대소문자 구분 때문만 문제다', correct: false, feedback: '대소문자가 아니라 PTR 레코드의 신뢰성 부재 자체가 본질적 문제입니다.' },
    ],
    patchSummary: 'gethostbyaddr 기반 신뢰 판단 제거 -> 암호학적 토큰/mTLS 인증으로 전환',
    patchLogs: [
      '$ is_trusted_client(token="") [IP=198.51.100.77, patched]',
      '[AUTH] 유효한 인증서·서명 토큰 없음 (DNS PTR 조회 안 함)',
      '[BLOCK] HTTP 401/403 차단',
    ],
    beforeCell: 'PTR 스푸핑으로 접근 통과',
    afterCell: '암호학적 인증 미통과 -> 403 차단',
    tip: '네트워크 식별(IP/DNS)은 보조 수단일 뿐, 주 인증은 항상 암호학적 증명(인증서·서명 토큰)이어야 합니다.',
  }),

  buildWeakness({
    id: 'w49-dangerous-api',
    order: 49,
    category: 'API 오용',
    cwe: 'CWE-676',
    title: '취약한 API 사용',
    subtitle: '보안 결함이 알려진 구형·위험 함수(mktemp, strcpy, md5, shell=True 등)를 호출하는 약점',
    accent: '#4f46e5',
    relatedIds: ['a03-supply-chain-failures', 'w16-buffer-overflow', 'w34-toctou'],
    overview: '임시 파일명만 먼저 만드는 tempfile.mktemp()(경쟁조건), 경계 검사가 없는 C의 strcpy/gets, 구형 XML·암호 API처럼 보안상 위험해 폐기(Deprecated)된 API를 사용하면 예측 가능한 취약점이 생깁니다.',
    impact: '임시 파일 심볼릭 링크 하이재킹, 버퍼 오버플로우, 지원 종료 SDK 취약점 방치로 이어집니다.',
    flow: ['임시 파일 생성을 위해 tempfile.mktemp() 호출', '이름 생성과 파일 열기 사이 틈에 공격자가 심볼릭 링크 배치', '애플리케이션이 의도치 않은 대상 파일을 덮어씀'],
    language: 'python',
    filename: 'temp_export.py',
    vuln: `import tempfile

def export_csv(content: str) -> str:
    # 취약: 폐기된 mktemp()는 이름만 반환해 파일 열기 전 TOCTOU 위험 존재
    path = tempfile.mktemp(suffix=".csv")
    with open(path, "w", encoding="utf-8") as f:
        f.write(content)
    return path`,
    vulnHi: ['tempfile.mktemp('],
    safe: `import tempfile

def export_csv(content: str) -> str:
    # 안전: NamedTemporaryFile은 0o600 권한으로 원자적 생성(O_EXCL)
    with tempfile.NamedTemporaryFile(mode="w", suffix=".csv", encoding="utf-8", delete=False) as f:
        f.write(content)
        return f.name`,
    safeHi: ['tempfile.NamedTemporaryFile('],
    checklist: ['언어·프레임워크 공식 문서에서 보안상 비권장(Deprecated)된 API(mktemp, yaml.load, strcpy 등)를 대체 API로 교체합니다.', '정적 분석(Bandit, Semgrep, ESLint security)으로 위험 API 호출을 CI에서 자동 검출합니다.', '지원 종료된 외부 SDK(예: 구형 google-generativeai)도 최신 안전 SDK로 교체하고 제거합니다.'],
    residualRisk: '안전한 대체 API(NamedTemporaryFile)를 써도 delete=False로 만든 임시 파일을 작업 종료 후 정리하지 않으면 디스크가 찰 수 있습니다.',
    service: 'CSV Temp Exporter',
    endpoint: 'FUNC export_csv()',
    inputLabel: '임시 파일 생성 API 비교',
    normalVal: 'NamedTemporaryFile (원자적 생성)',
    normalResp: '{"file": "/tmp/tmp9x2a.csv", "mode": "0600", "atomic": true}',
    attackLabel: '취약 API mktemp() 심볼릭 링크 선점',
    attackVal: 'mktemp() -> symlink(/tmp/tmp123.csv -> /app/config)',
    attackLogs: [
      '$ path = tempfile.mktemp(suffix=".csv") -> "/tmp/tmp123.csv"',
      '[RACE] open() 직전 공격자가 /tmp/tmp123.csv를 심볼릭 링크로 선점!',
      '[BREACH] open(path, "w")가 링크 대상 시스템 파일을 덮어씀!',
    ],
    attackStatus: 'SYMLINK HIJACKED',
    attackResp: '{"overwrittenTarget": "/app/config", "api": "tempfile.mktemp"}',
    attackOutcome: '폐기된 위험 API(mktemp) 사용으로 임시 파일 하이재킹 발생',
    diagQ: 'Python에서 임시 파일을 안전하게 생성하기 위해 mktemp() 대신 사용해야 하는 API는?',
    diagOpts: [
      { id: 'a', label: 'tempfile.NamedTemporaryFile() 또는 TemporaryDirectory()로 안전 권한·원자적 생성을 사용한다', correct: true, feedback: '정답입니다! OS 수준 O_CREAT|O_EXCL 및 0o600 권한으로 심볼릭 링크 선점을 차단합니다.' },
      { id: 'b', label: '/tmp/export_1.csv 고정 경로를 사용한다', correct: false, feedback: '고정 경로는 예측이 더 쉬워 심볼릭 링크 공격과 동시 요청 충돌에 더 취약합니다.' },
      { id: 'c', label: 'mktemp() 결과에 숫자를 붙여 사용한다', correct: false, feedback: '이름 생성과 열기가 분리된 구조 자체가 문제입니다.' },
    ],
    patchSummary: '폐기된 tempfile.mktemp() 제거 -> tempfile.NamedTemporaryFile(O_EXCL·0o600) 적용',
    patchLogs: [
      '$ tempfile.NamedTemporaryFile(suffix=".csv") (patched)',
      '[OS] O_CREAT | O_EXCL | 0o600 원자적 생성 완료',
      '[SAFE] 심볼릭 링크 선점 및 타 사용자 접근 차단',
    ],
    beforeCell: 'mktemp() 경쟁조건 -> 파일 덮어쓰기',
    afterCell: 'NamedTemporaryFile 원자적 안전 생성',
    tip: '안전한 표준 API가 이미 있는데 위험한 구형 API를 쓰지 않도록 정적 분석기를 활용하세요.',
  }),
];
