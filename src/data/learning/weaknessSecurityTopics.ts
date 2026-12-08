import { buildWeakness } from './weaknessFactory';
import type { LearningTopic } from './types';

const CAT = '보안기능' as const;
const ACCENT = '#7c3aed';

export const weaknessSecurityTopics: LearningTopic[] = [
  buildWeakness({
    id: 'w18-missing-authentication',
    order: 18,
    category: CAT,
    cwe: 'CWE-306',
    title: '적절한 인증 없는 중요 기능 허용',
    subtitle: '계좌 이체·관리자 설정 같은 중요 API에 로그인 인증 검증을 누락한 약점',
    accent: ACCENT,
    relatedIds: ['a07-authentication-failures', 'a01-broken-access-control', 'w19-improper-authorization'],
    overview: '중요한 데이터 조회나 상태 변경 엔드포인트에 @jwt_required() 같은 인증 미들웨어가 빠져 있으면, 로그인하지 않은 익명 사용자도 URL만 알면 바로 호출할 수 있습니다.',
    impact: '익명 사용자의 무단 계정 삭제, 비밀번호 초기화, 내부 백업 다운로드가 발생합니다.',
    flow: ['익명 HTTP POST /api/admin/reset', '인증 데코레이터 누락으로 바로 핸들러 진입', '비인증 요청으로 중요 설정 초기화 실행'],
    language: 'python',
    filename: 'admin_reset.py',
    vuln: `@app.post("/api/admin/reset-cache")
def reset_cache():
    # 인증 데코레이터 없이 중요 운영 기능 노출
    cache.clear()
    return {"status": "cleared"}`,
    vulnHi: ['@app.post("/api/admin/reset-cache")', 'def reset_cache():'],
    safe: `@app.post("/api/admin/reset-cache")
@jwt_required()
def reset_cache():
    actor = User.query.filter_by(login_id=get_jwt_identity(), role="ADMIN").first()
    if not actor:
        return {"error": "관리자 인증이 필요합니다."}, 403
    cache.clear()
    return {"status": "cleared"}`,
    safeHi: ['@jwt_required()', 'role="ADMIN"'],
    checklist: ['공개 API(로그인·헬스체크)를 제외한 모든 경로에 인증을 기본 적용합니다.', '배포 후 스모크 테스트에서 주요 보호 API가 익명 요청에 401을 반환하는지 자동 점검합니다.', '민감한 작업(비밀번호 변경·결제)은 현재 비밀번호 재인증을 추가합니다.'],
    residualRisk: '인증만 추가하고 역할(ADMIN) 검사를 빠뜨리면 일반 로그인 사용자가 호출할 수 있으므로 인가 검사가 함께 필요합니다.',
    service: 'Ops Control API',
    endpoint: 'POST /api/admin/reset-cache',
    inputLabel: '요청 인증 상태',
    normalVal: '관리자 JWT 쿠키 포함 요청',
    normalResp: '{"status": "cleared"}',
    attackLabel: '익명 직접 호출 (Cookie/Token 없음)',
    attackVal: 'Anonymous POST (No Auth Header)',
    attackLogs: [
      '$ POST /api/admin/reset-cache (Cookie: 없음)',
      '[WARN] @jwt_required() 누락 -> 인증 검사 건너뜀!',
      '[BREACH] 익명 외부 요청으로 운영 캐시 전체 초기화 실행됨!',
    ],
    attackStatus: '200 OK (익명 실행)',
    attackResp: '{"status": "cleared", "actor": "anonymous"}',
    attackOutcome: '인증 없는 익명 사용자가 중요 운영 API 실행',
    diagQ: '중요 기능의 인증 누락을 구조적으로 방지하는 가장 좋은 방법은?',
    diagOpts: [
      { id: 'a', label: 'API 경로를 /api/_internal_9921 처럼 숨긴 이름으로 바꾼다', correct: false, feedback: '경로 은닉(Security by Obscurity)은 번들 JS나 프록시 로그에서 즉시 노출됩니다.' },
      { id: 'b', label: '보호 API에 서버 인증 미들웨어(@jwt_required)와 권한 검사를 강제하고 배포 시 익명 401 테스트를 수행한다', correct: true, feedback: '정답입니다! 인증 강제와 배포 스모크 테스트로 누락을 이중 방지합니다.' },
      { id: 'c', label: '프론트엔드에서 비로그인 시 버튼만 숨긴다', correct: false, feedback: 'curl로 직접 API를 호출하면 그대로 실행됩니다.' },
    ],
    patchSummary: '@jwt_required() 인증 강제 및 ADMIN 역할 검사 추가',
    patchLogs: [
      '$ POST /api/admin/reset-cache (Cookie: 없음, patched)',
      '[AUTH] JWT 쿠키 누락 감지',
      '[BLOCK] HTTP 401 Unauthorized 반환 -> 핸들러 진입 차단',
    ],
    beforeCell: '익명 요청 200 OK 실행',
    afterCell: '익명 요청 401 즉시 차단',
    tip: 'SECURECODE SPACE의 deploy.yml도 배포 직후 보호 API가 익명 요청에 401을 반환하는지 자동 검증합니다.',
  }),

  buildWeakness({
    id: 'w19-improper-authorization',
    order: 19,
    category: CAT,
    cwe: 'CWE-863',
    title: '부적절한 인가',
    subtitle: '인증은 확인했지만 역할(Role)이나 리소스 소유권 검사가 잘못되어 권한을 넘는 약점',
    accent: ACCENT,
    relatedIds: ['a01-broken-access-control', 'w18-missing-authentication'],
    overview: '로그인한 일반 사용자(USER)가 관리자 전용 API를 호출하거나, 다른 사용자의 게시물·스크랩을 삭제할 때 소유자 일치 여부를 검증하지 않으면 수평/수직 권한 상승이 발생합니다.',
    impact: '타인 데이터 삭제·열람(수평 권한 상승), 일반 계정의 관리자 기능 실행(수직 권한 상승)이 발생합니다.',
    flow: ['일반 사용자 user_2가 DELETE /api/bookmarks/9 요청', '로그인만 확인하고 bookmark.user_id == current_user.id 미검사', 'user_1 소유의 스크랩 레코드 삭제 완료'],
    language: 'python',
    filename: 'bookmark_api.py',
    vuln: `@app.delete("/api/bookmarks/<int:bid>")
@jwt_required()
def delete_bookmark(bid):
    # 소유자 확인 없이 ID만으로 삭제
    item = Bookmark.query.get_or_404(bid)
    db.session.delete(item); db.session.commit()
    return {"deleted": bid}`,
    vulnHi: ['Bookmark.query.get_or_404(bid)'],
    safe: `@app.delete("/api/bookmarks/<int:bid>")
@jwt_required()
def delete_bookmark(bid):
    user = User.query.filter_by(login_id=get_jwt_identity()).first_or_404()
    # 소유자(user_id) 조건을 쿼리에 포함해 타인 리소스 조작 차단
    item = Bookmark.query.filter_by(id=bid, user_id=user.id).first()
    if not item:
        return {"error": "삭제 권한이 없거나 존재하지 않습니다."}, 404
    db.session.delete(item); db.session.commit()
    return {"deleted": bid}`,
    safeHi: ['filter_by(id=bid, user_id=user.id)'],
    checklist: ['조회·수정·삭제 쿼리에 항상 user_id=current_user.id 소유 조건을 결합합니다.', '관리자 전용 엔드포인트는 공통 role=="ADMIN" 검사를 적용합니다.', '타인 소유 리소스 접근 시 존재 여부를 드러내지 않도록 403 또는 404로 일관되게 응답합니다.'],
    residualRisk: '벌크 삭제(delete-batch)나 하위 리소스 수정 API에서 일부 경로만 인가 검사가 누락되지 않도록 통합 테스트가 필요합니다.',
    service: 'Bookmark Service',
    endpoint: 'DELETE /api/bookmarks/{id}',
    inputLabel: '삭제 대상 북마크 ID (현재 로그인: user_2)',
    normalVal: 'id=15 (user_2 소유)',
    normalResp: '{"deleted": 15}',
    attackLabel: '수평 권한 상승 (타인 북마크 id=9 삭제)',
    attackVal: 'id=9 (user_1 소유)',
    attackLogs: [
      '$ DELETE /api/bookmarks/9 (actor=user_2)',
      '[WARN] user_id 조건 없이 Bookmark.get(9) 조회 -> user_1 소유 행 삭제!',
      '[BREACH] 타 사용자의 데이터 무단 삭제 완료',
    ],
    attackStatus: '200 OK (타인 데이터 삭제)',
    attackResp: '{"deleted": 9, "owner": "user_1"}',
    attackOutcome: '인가 검증 누락으로 타인 리소스 무단 삭제',
    diagQ: '타인 소유 북마크 삭제(부적절한 인가)를 막는 가장 확실한 방법은?',
    diagOpts: [
      { id: 'a', label: '조회·삭제 조건에 현재 로그인한 user.id 일치를 강제한다', correct: true, feedback: '정답입니다! DB 조회 단계에서 소유자 조건을 함께 걸면 인가 누락 가능성을 크게 줄입니다.' },
      { id: 'b', label: 'DELETE 대신 POST 메서드로 변경한다', correct: false, feedback: 'HTTP 메서드 변경은 인가 결함을 해결하지 못합니다.' },
      { id: 'c', label: '클라이언트에 본인 목록만 표시하면 충분하다', correct: false, feedback: '공격자는 목록에 없는 ID=9를 직접 요청할 수 있습니다.' },
    ],
    patchSummary: 'filter_by(id=bid, user_id=user.id) 소유권 강제 조건 적용',
    patchLogs: [
      '$ DELETE /api/bookmarks/9 (actor=user_2, patched)',
      '[DB] WHERE id = 9 AND user_id = 2 -> 일치 행 0건',
      '[BLOCK] HTTP 404 반환 -> user_1 데이터 안전 보존',
    ],
    beforeCell: 'user_1 북마크 삭제 성공',
    afterCell: '소유자 불일치 -> 404 차단',
    tip: '인증(누구인가)과 인가(무엇을 할 수 있는가)는 반드시 분리해서 둘 다 확인해야 합니다.',
  }),

  buildWeakness({
    id: 'w20-incorrect-permission',
    order: 20,
    category: CAT,
    cwe: 'CWE-732',
    title: '중요한 자원에 대한 잘못된 권한 설정',
    subtitle: '비밀키·백업·설정 파일에 0o777/0o666 같은 과도한 파일 권한을 부여한 약점',
    accent: ACCENT,
    relatedIds: ['a02-security-misconfiguration', 'w22-cleartext-sensitive-data'],
    overview: 'DB 백업 파일, TLS 개인키, .env 설정 파일, 공유 임시 파일에 모든 사용자 읽기/쓰기 권한(chmod 666/777)을 주면 같은 서버의 다른 프로세스나 저권한 계정이 비밀정보를 읽거나 변조할 수 있습니다.',
    impact: '암호화 키·백업 덤프 유출, 실행 스크립트 변조를 통한 권한 상승으로 이어집니다.',
    flow: ['백업 스크립트가 덤프 파일 생성', '기본 umask 또는 chmod 0o644/0o777 부여', '시스템 내 다른 계정이 DB 백업 파일 열람'],
    language: 'python',
    filename: 'backup_writer.py',
    vuln: `import os

def write_secret_backup(path: str, data: bytes):
    with open(path, "wb") as f:
        f.write(data)
    # 모든 사용자에게 읽기/쓰기 허용 (과도한 권한)
    os.chmod(path, 0o666)`,
    vulnHi: ['os.chmod(path, 0o666)'],
    safe: `import os

def write_secret_backup(path: str, data: bytes):
    # 파일 생성 시점부터 소유자 전용(0o600) 권한으로 원자적 생성
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "wb") as f:
        f.write(data)`,
    safeHi: ['os.open(', '0o600'],
    checklist: ['비밀키·.env·백업 파일은 생성 시점부터 소유자 전용 권한(0o600)으로 제한합니다.', '디렉터리는 0o700, 컨테이너 마운트 중 쓰기가 불필요한 볼륨은 읽기 전용(:ro)으로 연결합니다.', '운영 점검 워크플로에서 주요 비밀 파일 권한이 느슨해지지 않았는지 주기적으로 검사합니다.'],
    residualRisk: '파일 권한을 0o600으로 줄여도 프로세스가 root로 실행 중이면 침해 시 동일한 권한을 가지므로 비루트(non-root) 계정 실행을 병행하는 것이 좋습니다.',
    service: 'Backup File Manager',
    endpoint: 'JOB backup_database.py',
    inputLabel: '파일 권한 설정 비교',
    normalVal: 'mode=0o600 (소유자만 rw)',
    normalResp: '-rw------- 1 app app backup.sql.enc',
    attackLabel: '과도한 권한 (0o666 -> 타 계정 열람)',
    attackVal: 'mode=0o666 (rw-rw-rw-)',
    attackLogs: [
      '$ ls -l /var/backups/db_dump.sql',
      '[WARN] 권한 -rw-rw-rw- (0666) -> other 사용자 읽기/쓰기 허용!',
      '[LEAK] 저권한 계정(guest)이 DB 백업 파일 열람 및 변조 가능!',
    ],
    attackStatus: 'WORLD READABLE',
    attackResp: '-rw-rw-rw- 1 app app db_dump.sql (권한 과다)',
    attackOutcome: '시스템 내 비인가 사용자가 민감 백업 파일 읽기·수정 가능',
    diagQ: '민감 파일을 생성할 때 open() 후 나중에 os.chmod(0o600) 하는 것보다 os.open(..., 0o600)이 더 안전한 이유는?',
    diagOpts: [
      { id: 'a', label: '생성 직후 chmod 실행 전 사이의 짧은 시간(경쟁 구간)에도 타 사용자 접근을 막을 수 있다', correct: true, feedback: '정답입니다! 생성 시점부터 최소 권한(0o600)으로 원자적으로 만들어야 안전합니다.' },
      { id: 'b', label: 'os.open은 파일을 자동 암호화해 주기 때문이다', correct: false, feedback: 'os.open은 암호화가 아니라 파일 생성 권한(mode)을 원자적으로 지정합니다.' },
      { id: 'c', label: 'chmod 0o777보다 실행 속도가 빨라서이다', correct: false, feedback: '속도가 아니라 최소 권한(Least Privilege) 보안 원칙 때문입니다.' },
    ],
    patchSummary: 'os.open(..., 0o600)으로 생성 시점부터 소유자 전용 권한 강제',
    patchLogs: [
      '$ write_secret_backup("/var/backups/db_dump.sql.enc") (patched)',
      '[PERM] -rw------- (0600) 소유자(app) 전용 생성 완료',
      '[BLOCK] 타 계정(guest) 열람 시도 -> Permission denied 차단',
    ],
    beforeCell: '0o666 (전체 읽기/쓰기 노출)',
    afterCell: '0o600 (소유자 전용 격리)',
    tip: 'Docker 볼륨도 쓰기가 필요 없으면 반드시 :ro(읽기 전용)로 마운트하세요.',
  }),

  buildWeakness({
    id: 'w21-weak-crypto-algorithm',
    order: 21,
    category: CAT,
    cwe: 'CWE-327',
    title: '취약한 암호화 알고리즘 사용',
    subtitle: 'DES·RC4·MD5·SHA-1·AES-ECB처럼 이미 안전성이 깨진 암호 알고리즘을 사용하는 약점',
    accent: ACCENT,
    relatedIds: ['a04-cryptographic-failures', 'w24-insufficient-key-length', 'w31-hash-without-salt'],
    overview: 'DES(56비트 키), RC4, MD5, SHA-1, 그리고 동일 평문 블록이 동일 암호문으로 나오는 AES-ECB 모드는 현대 컴퓨팅 환경에서 기밀성·충돌 저항성이 무너졌습니다.',
    impact: '암호문 패턴 노출(ECB 펭귄 현상), 단시간 키 전수조사(DES), 해시 충돌 위조가 발생합니다.',
    flow: ['민감 백업 데이터 암호화', 'AES-ECB 또는 DES 알고리즘 호출', '평문 패턴 노출 및 무결성 변조 감지 불가'],
    language: 'python',
    filename: 'cipher_util.py',
    vuln: `from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes

def encrypt_data(key: bytes, plaintext: bytes) -> bytes:
    # ECB 모드는 동일 블록 패턴을 그대로 노출하고 무결성 검증도 없음
    cipher = Cipher(algorithms.AES(key), modes.ECB())
    enc = cipher.encryptor()
    return enc.update(pad(plaintext)) + enc.finalize()`,
    vulnHi: ['modes.ECB()'],
    safe: `import os
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

def encrypt_data(key: bytes, plaintext: bytes) -> bytes:
    # 인증 암호화(AEAD): 매번 새 96비트 논스 + 기밀성·무결성 동시 보장
    nonce = os.urandom(12)
    return nonce + AESGCM(key).encrypt(nonce, plaintext, None)`,
    safeHi: ['AESGCM(key)', 'os.urandom(12)'],
    checklist: ['대칭키 암호화에는 AES-GCM 또는 ChaCha20-Poly1305 같은 인증 암호화(AEAD)를 사용합니다.', 'DES, 3DES, RC4, AES-ECB, MD5, SHA-1 신규 사용을 금지합니다.', 'GCM 모드에서는 같은 키로 동일한 nonce(IV)를 절대 재사용하지 않습니다.'],
    residualRisk: 'AES-GCM을 써도 고정된 nonce를 재사용하면 기밀성과 인증 태그가 모두 깨지므로 반드시 매 암호화마다 CSPRNG 새 nonce를 생성해야 합니다.',
    service: 'Backup Crypto Engine',
    endpoint: 'FUNC encrypt_data()',
    inputLabel: '암호화 대상 입력 패턴',
    normalVal: '단일 레코드 평문',
    normalResp: '{"mode": "ECB", "ciphertext": "4f8a..."}',
    attackLabel: '동일 블록 반복 입력 (ECB 패턴 노출)',
    attackVal: 'SECRET_BLOCK_01 | SECRET_BLOCK_01',
    attackLogs: [
      '$ encrypt_data(key, b"SECRET_BLOCK_01 " * 2) [mode=AES-ECB]',
      '[WARN] 블록 1 암호문 == 블록 2 암호문 (7a9c11... == 7a9c11...)!',
      '[LEAK] 키 없이도 평문 반복 구조 유추 가능 + 암호문 변조 감지 불가',
    ],
    attackStatus: 'PATTERN LEAKED',
    attackResp: '{"block1": "7a9c11e0...", "block2": "7a9c11e0...", "identical": true}',
    attackOutcome: 'ECB 모드로 평문 패턴 노출 및 변조 탐지 부재',
    diagQ: '현대 애플리케이션에서 대칭키 데이터 암호화 시 가장 권장되는 방식은?',
    diagOpts: [
      { id: 'a', label: '매번 무작위 nonce를 생성하는 AES-GCM(AEAD) 인증 암호화를 사용한다', correct: true, feedback: '정답입니다! AES-GCM은 기밀성과 무결성(변조 탐지)을 함께 제공합니다.' },
      { id: 'b', label: 'DES로 두 번 암호화한다', correct: false, feedback: 'DES는 56비트 키와 64비트 블록 한계로 폐기된 알고리즘입니다.' },
      { id: 'c', label: 'AES-ECB를 유지하되 Base64로 감싼다', correct: false, feedback: 'Base64는 인코딩일 뿐 블록 중복 패턴을 숨기지 못합니다.' },
    ],
    patchSummary: 'AES-ECB 제거 -> AES-GCM(12바이트 랜덤 nonce + 인증 태그) 전환',
    patchLogs: [
      '$ encrypt_data(key, b"SECRET_BLOCK_01 " * 2) [mode=AES-GCM]',
      '[OK] 랜덤 96-bit nonce 생성 -> 블록 1 != 블록 2 완전 무작위화',
      '[SAFE] 1비트 변조 시 InvalidTag 예외로 즉시 거부',
    ],
    beforeCell: '동일 블록 암호문 일치(패턴 노출)',
    afterCell: '랜덤 nonce + 변조 탐지(AES-GCM)',
    tip: '암호화에는 "기밀성 + 무결성"을 동시에 주는 AEAD(AES-GCM / Fernet)를 기본값으로 쓰세요.',
  }),

  buildWeakness({
    id: 'w22-cleartext-sensitive-data',
    order: 22,
    category: CAT,
    cwe: 'CWE-311',
    title: '암호화되지 않은 중요정보',
    subtitle: '비밀번호·개인정보·토큰을 암호화 없이 평문 전송(HTTP)하거나 DB/파일에 평문 저장하는 약점',
    accent: ACCENT,
    relatedIds: ['a04-cryptographic-failures', 'w21-weak-crypto-algorithm', 'w29-persistent-cookie'],
    overview: '로그인 요청이나 결제 정보를 HTTP로 전송하거나, 주민번호·API 토큰·비밀번호를 DB/설정 파일에 평문 저장하면 네트워크 스니핑이나 DB 유출 시 즉시 노출됩니다.',
    impact: '공용 Wi-Fi 도청으로 세션·비밀번호 탈취, DB 유출 시 개인정보 보호법 위반 및 대규모 피해가 발생합니다.',
    flow: ['사용자 로그인/개인정보 저장 요청', 'HTTP 평문 전송 + Secure 플래그 없는 쿠키 발급', '네트워크 스니핑으로 비밀번호·세션 쿠키 원문 캡처'],
    language: 'python',
    filename: 'cookie_config.py',
    vuln: `# 취약: HTTP에서도 인증 쿠키 전송 허용 + DB에 평문 비밀번호 저장
app.config["JWT_COOKIE_SECURE"] = False
user = User(login_id=uid, password=raw_password)`,
    vulnHi: ['JWT_COOKIE_SECURE"] = False', 'password=raw_password'],
    safe: `# 안전: HTTPS 전용 Secure 쿠키 + 단방향 해시 저장
app.config["JWT_COOKIE_SECURE"] = True
app.config["JWT_COOKIE_HTTPONLY"] = True
user = User(login_id=uid, password=generate_password_hash(raw_password))`,
    safeHi: ['JWT_COOKIE_SECURE"] = True', 'generate_password_hash(raw_password)'],
    checklist: ['운영 트래픽은 HTTPS 강제 + HSTS 헤더, 인증 쿠키는 Secure·HttpOnly 속성을 적용합니다.', '비밀번호는 단방향 해시, 복호화가 꼭 필요한 민감 컬럼(예: 외부 API 키)은 AEAD 암호화합니다.', 'DB 백업 파일도 평문 .sql 대신 암호화(.enc)해 보관합니다.'],
    residualRisk: '리버스 프록시 앞단만 HTTPS이고 내부 구간 설정이 잘못되어 Secure 쿠키가 꺼지면 평문 전송 위험이 남습니다.',
    service: 'Session & Credential Transport',
    endpoint: 'POST /api/login (HTTP vs HTTPS)',
    inputLabel: '전송 채널 상태',
    normalVal: 'HTTPS (TLS 1.3) + Secure 쿠키',
    normalResp: '[Encrypted TLS Stream] Set-Cookie: access=...; Secure; HttpOnly',
    attackLabel: '평문 HTTP 스니핑 (MITM 패킷 캡처)',
    attackVal: 'http://site.local/api/login (평문)',
    attackLogs: [
      '$ tcpdump -A port 80',
      '[SNIFF] 평문 HTTP POST 본문 캡처: {"login_id":"alice","password":"MyPassword!1"}',
      '[LEAK] JWT_COOKIE_SECURE=False -> HTTP 연결에도 인증 쿠키 평문 노출!',
    ],
    attackStatus: 'CLEARTEXT CAPTURED',
    attackResp: '{"capturedPassword": "MyPassword!1", "cookie": "access_token=eyJ..."}',
    attackOutcome: '네트워크 도청으로 자격증명과 세션 쿠키 원문 탈취',
    diagQ: '전송 중·저장 중 중요정보 평문 노출을 막기 위한 올바른 조합은?',
    diagOpts: [
      { id: 'a', label: 'HTTPS 강제(HSTS) + Secure 쿠키 + 비밀번호 단방향 해시(민감 데이터 AEAD 암호화)', correct: true, feedback: '정답입니다! 전송 구간(TLS)과 저장 구간(해시/암호화) 모두를 보호해야 합니다.' },
      { id: 'b', label: '프론트엔드에서 비밀번호를 Base64로 인코딩해 HTTP로 보낸다', correct: false, feedback: 'Base64는 누구나 즉시 디코딩할 수 있어 평문 전송과 다름없습니다.' },
      { id: 'c', label: 'HTTPS만 적용하면 DB에는 비밀번호를 평문 저장해도 된다', correct: false, feedback: 'DB 유출이나 SQLi 발생 시 전체 회원 비밀번호가 그대로 노출됩니다.' },
    ],
    patchSummary: 'HTTPS/HSTS 강제 + JWT_COOKIE_SECURE=True + 비밀번호 단방향 해시 저장 적용',
    patchLogs: [
      '$ HTTP 요청 -> 308 Permanent Redirect to https://... (HSTS 활성)',
      '[COOKIE] Secure; HttpOnly; SameSite=Lax 적용 -> HTTP 전송 차단',
      '[DB] password 컬럼 단방향 해시 저장 확인',
    ],
    beforeCell: 'HTTP 평문 패킷·DB 평문 노출',
    afterCell: 'TLS 암호화 전송 + 해시 저장',
    tip: '전송(In-Transit)과 저장(At-Rest) 양쪽 경계를 항상 세트로 점검하세요.',
  }),

  buildWeakness({
    id: 'w23-hardcoded-credentials',
    order: 23,
    category: CAT,
    cwe: 'CWE-798',
    title: '하드코드된 중요정보',
    subtitle: 'DB 비밀번호·JWT 비밀키·API 키를 소스코드나 기본값 문자열로 직접 넣어둔 약점',
    accent: ACCENT,
    relatedIds: ['a04-cryptographic-failures', 'w30-sensitive-info-in-comments'],
    overview: '소스코드에 os.getenv("JWT_SECRET_KEY", "dev-secret-123")처럼 공개 기본값을 두거나 API 키를 직접 적으면, Git 이력·컨테이너 이미지·협업 저장소를 통해 비밀키가 영구 노출됩니다.',
    impact: 'JWT 위조(임의 관리자 토큰 생성), DB 무단 접속, OpenAI/클라우드 API 키 도용 과금이 발생합니다.',
    flow: ['소스코드에 JWT 비밀키 기본값 하드코딩', '환경변수 누락 시 공개 기본키로 서버 정상 기동', '공격자가 공개된 기본키로 ADMIN JWT 임의 서명'],
    language: 'python',
    filename: 'secret_loader.py',
    vuln: `import os

# 취약: 환경변수 누락 시 공개된 기본 비밀키로 자동 실행
JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "super-secret-default-key")`,
    vulnHi: ['"super-secret-default-key"'],
    safe: `import os

# 안전: 필수 비밀정보가 없으면 공개 기본값으로 실행하지 않고 즉시 기동 중단
JWT_SECRET_KEY = os.environ["JWT_SECRET_KEY"]
if len(JWT_SECRET_KEY) < 32:
    raise RuntimeError("JWT_SECRET_KEY는 32자 이상의 무작위 비밀키여야 합니다.")`,
    safeHi: ['os.environ["JWT_SECRET_KEY"]', 'len(JWT_SECRET_KEY) < 32'],
    checklist: ['DB 비밀번호·JWT 키·SMTP·AI API 키는 소스코드에 하드코딩하지 않고 환경변수/Secrets로 주입합니다.', '필수 비밀정보 누락 시 기본값으로 넘어가기보다 즉시 시작을 중단(Fail-Fast)합니다.', '이미 Git에 커밋된 비밀키는 파일만 지워도 히스토리에 남으므로 즉시 키를 폐기·재발급합니다.'],
    residualRisk: '코드에서 제거해도 로컬 .env가 실수로 이미지에 복사(.dockerignore 누락)되면 유출될 수 있으므로 .gitignore와 .dockerignore, 시크릿 스캔(Trivy)을 함께 유지합니다.',
    service: 'JWT Auth Bootstrap',
    endpoint: 'APP STARTUP (JWT_SECRET_KEY)',
    inputLabel: '환경변수 설정 상태',
    normalVal: 'JWT_SECRET_KEY=<64자 랜덤 Secret 주입>',
    normalResp: '[OK] 안전 비밀키 로드 -> 서버 기동',
    attackLabel: '비밀키 누락 -> 기본값 폴백 JWT 위조',
    attackVal: 'JWT_SECRET_KEY 미설정 (기본값 사용)',
    attackLogs: [
      '$ start app (JWT_SECRET_KEY="")',
      '[WARN] 기본값 "super-secret-default-key"로 서버가 조용히 기동됨!',
      '[FORGE] 공격자가 코드의 기본키로 {"sub":"admin","role":"ADMIN"} JWT 위조 성공!',
    ],
    attackStatus: 'JWT FORGED',
    attackResp: '{"forgedToken": "eyJhbG...", "acceptedAs": "ADMIN"}',
    attackOutcome: '하드코드 기본키를 이용한 관리자 토큰 위조',
    diagQ: '운영 배포 시 필수 비밀키(JWT_SECRET_KEY)가 누락되었을 때 가장 안전한 동작은?',
    diagOpts: [
      { id: 'a', label: '서비스 중단을 막기 위해 코드 내 고정 기본키로 실행한다', correct: false, feedback: '소스코드에 적힌 기본키는 누구나 토큰을 위조할 수 있는 백도어가 됩니다.' },
      { id: 'b', label: '기본값을 두지 않고 서버 시작을 즉시 중단(Fail-Fast)해 잘못된 배포를 막는다', correct: true, feedback: '정답입니다! SECURECODE SPACE의 app.py도 os.environ["JWT_SECRET_KEY"]로 누락 시 즉시 중단합니다.' },
      { id: 'c', label: '비밀키 문자열을 Base64로 인코딩해 코드에 넣는다', correct: false, feedback: 'Base64 인코딩은 하드코딩과 동일하게 즉시 디코딩됩니다.' },
    ],
    patchSummary: '하드코드 기본값 제거 + 환경변수 필수화(os.environ) 및 최소 길이 검증 적용',
    patchLogs: [
      '$ start app (JWT_SECRET_KEY 미설정, patched)',
      '[FAIL-FAST] KeyError: "JWT_SECRET_KEY" 누락 -> 서버 시작 즉시 중단',
      '[SAFE] 취약한 기본키로 운영 서비스가 열리는 사고 원천 차단',
    ],
    beforeCell: '기본키로 기동 -> ADMIN JWT 위조',
    afterCell: '누락 시 즉시 기동 중단(Fail-Fast)',
    tip: '비밀키가 한 번이라도 Git에 올라갔다면 삭제만으로 끝내지 말고 반드시 새 키로 로테이션하세요.',
  }),

  buildWeakness({
    id: 'w24-insufficient-key-length',
    order: 24,
    category: CAT,
    cwe: 'CWE-326',
    title: '충분하지 않은 키 길이 사용',
    subtitle: 'RSA 512/1024비트나 짧은 대칭키·HMAC 키처럼 전수조사 가능한 키 길이를 쓰는 약점',
    accent: ACCENT,
    relatedIds: ['a04-cryptographic-failures', 'w21-weak-crypto-algorithm'],
    overview: '알고리즘이 AES나 RSA라도 키 길이가 충분하지 않으면(예: RSA 1024비트, 짧은 8바이트 JWT 시크릿) 오프라인 무차별 대입이나 인수분해로 키가 복원됩니다.',
    impact: '암호문 해독, 전자서명 위조, JWT HS256 비밀키 크래킹으로 이어집니다.',
    flow: ['RSA 키쌍 생성 또는 JWT 서명키 설정', 'key_size=1024 또는 짧은 6자 비밀키 사용', '오프라인 키 크래킹으로 서명키 복원'],
    language: 'python',
    filename: 'keygen.py',
    vuln: `from cryptography.hazmat.primitives.asymmetric import rsa

def create_signing_key():
    # 취약: 1024비트 RSA 키는 현대 환경에서 안전 기준 미달
    return rsa.generate_private_key(public_exponent=65537, key_size=1024)`,
    vulnHi: ['key_size=1024'],
    safe: `from cryptography.hazmat.primitives.asymmetric import rsa

def create_signing_key():
    # 권장: RSA 최소 2048비트(장기 보관 시 3072비트) 또는 ECDSA P-256/Ed25519
    return rsa.generate_private_key(public_exponent=65537, key_size=2048)`,
    safeHi: ['key_size=2048'],
    checklist: ['대칭키(AES)는 최소 128비트(권장 256비트), HMAC-SHA256 키는 최소 256비트(32바이트) 이상을 사용합니다.', 'RSA는 최소 2048비트 이상, ECC는 P-256 이상 또는 Ed25519를 사용합니다.', 'secrets.token_bytes(32)로 엔트로피가 충분한 무작위 키를 생성합니다.'],
    residualRisk: '키 길이가 충분해도 동일한 키를 수년간 교체 없이 쓰거나 여러 환경(개발·운영)에서 공유하면 노출 위험이 커집니다.',
    service: 'Key Policy Validator',
    endpoint: 'POST /api/crypto/check-key',
    inputLabel: '키 스펙 선택',
    normalVal: 'RSA-2048 / AES-256',
    normalResp: '{"status": "compliant", "bits": 2048}',
    attackLabel: '짧은 키 사용 (RSA-1024 / 6바이트 HMAC 키)',
    attackVal: 'RSA-1024 / HS256 secret="abc123"',
    attackLogs: [
      '$ validate_key_policy(rsa_bits=1024, hmac_secret="abc123")',
      '[WARN] RSA 1024비트: NIST 권장 최소 기준(2048비트) 미달!',
      '[CRACK] 6바이트 HS256 비밀키 -> GPU 오프라인 크래킹으로 수 초 내 복원 가능!',
    ],
    attackStatus: 'WEAK KEY LENGTH',
    attackResp: '{"rsaBits": 1024, "hmacBytes": 6, "compliant": false}',
    attackOutcome: '키 엔트로피 부족으로 서명 위조 및 해독 위험',
    diagQ: '현대 웹 서비스의 최소 키 길이 기준으로 올바른 것은?',
    diagOpts: [
      { id: 'a', label: 'RSA는 2048비트 이상, AES는 128/256비트, HS256 JWT 시크릿은 256비트(32바이트) 이상', correct: true, feedback: '정답입니다! 충분한 키 길이와 암호학적 무작위성이 함께 충족되어야 합니다.' },
      { id: 'b', label: 'RSA 512비트면 속도가 빠르고 충분히 안전하다', correct: false, feedback: 'RSA 512비트는 일반 PC에서도 수 시간 내 인수분해가 가능합니다.' },
      { id: 'c', label: '키 길이는 상관없고 Base64로 길게 늘리면 된다', correct: false, feedback: '인코딩은 문자열 길이만 늘릴 뿐 실제 엔트로피(키 강도)를 높이지 않습니다.' },
    ],
    patchSummary: 'RSA 최소 2048비트(또는 Ed25519) 및 대칭/HMAC 키 최소 256비트 강제',
    patchLogs: [
      '$ create_signing_key(key_size=2048) (patched)',
      '[OK] RSA 2048비트 키 생성 및 HMAC 32바이트 이상 정책 통과',
      '[SAFE] 최소 키 길이 기준 충족',
    ],
    beforeCell: 'RSA-1024 / 6B 키(기준 미달)',
    afterCell: 'RSA-2048 / 32B 이상 강제',
    tip: 'JWT HS256 시크릿 생성 시에는 python -c "import secrets; print(secrets.token_hex(32))"처럼 256비트 이상을 사용하세요.',
  }),

  buildWeakness({
    id: 'w25-weak-random',
    order: 25,
    category: CAT,
    cwe: 'CWE-330',
    title: '적절하지 않은 난수 값 사용',
    subtitle: '인증코드·비밀번호 재설정 토큰에 예측 가능한 일반 의사난수(random)를 사용하는 약점',
    accent: ACCENT,
    relatedIds: ['a04-cryptographic-failures', 'a07-authentication-failures'],
    overview: 'Python의 random 모듈(Mersenne Twister)이나 시간(time.time()) 시드 기반 난수는 통계용이므로, 출력 일부를 관찰하면 다음 토큰이나 6자리 인증코드를 예측할 수 있습니다.',
    impact: '비밀번호 재설정 토큰 예측, 이메일 인증코드 탈취, 세션 ID 예측으로 계정 탈취가 발생합니다.',
    flow: ['비밀번호 재설정 요청', 'random.randint() / random.choices()로 토큰 생성', '예측 가능한 시드/상태로 타인의 재설정 토큰 추측'],
    language: 'python',
    filename: 'token_gen.py',
    vuln: `import random

def issue_reset_code() -> str:
    # 취약: 비암호학적 의사난수(Mersenne Twister) 사용
    return "".join(str(random.randint(0, 9)) for _ in range(6))`,
    vulnHi: ['import random', 'random.randint(0, 9)'],
    safe: `import secrets

def issue_reset_token() -> str:
    # 안전: OS CSPRNG 기반 secrets 모듈 사용
    return secrets.token_urlsafe(32)

def issue_otp_code() -> str:
    return f"{secrets.randbelow(1_000_000):06d}"`,
    safeHi: ['import secrets', 'secrets.token_urlsafe(32)', 'secrets.randbelow'],
    checklist: ['토큰·세션 ID·OTP·솔트 생성에는 반드시 암호학적 난수(Python secrets, C# RandomNumberGenerator)를 사용합니다.', '비밀번호 재설정 링크 토큰은 최소 128~256비트(token_urlsafe(32)) 길이를 사용합니다.', '인증코드에는 짧은 만료 시간(예: 5분)과 시도 횟수 제한을 함께 적용합니다.'],
    residualRisk: 'CSPRNG로 6자리 숫자 OTP를 만들어도 시도 횟수 제한이 없으면 100만 번 무차별 대입으로 뚫릴 수 있어 Rate Limit이 필수입니다.',
    service: 'Reset Token Generator',
    endpoint: 'POST /api/auth/reset-token',
    inputLabel: '난수 생성기 비교',
    normalVal: 'secrets.token_urlsafe(32)',
    normalResp: '{"token": "9kL2_xQ8mP... (256-bit CSPRNG)"}',
    attackLabel: '예측 가능한 random 시드 재현',
    attackVal: 'random.seed(timestamp) -> 다음 코드 예측',
    attackLogs: [
      '$ issue_reset_code() [using random module]',
      '[WARN] 비암호학적 PRNG(Mersenne Twister) 사용 감지!',
      '[PREDICT] 공격자가 관측한 이전 출력/시각으로 다음 인증코드 예측 성공!',
    ],
    attackStatus: 'TOKEN PREDICTED',
    attackResp: '{"predictedCode": "482910", "actualCode": "482910", "match": true}',
    attackOutcome: '비암호학적 난수 예측으로 인증코드·토큰 탈취',
    diagQ: 'Python에서 인증 토큰·OTP 생성 시 사용해야 하는 표준 모듈은?',
    diagOpts: [
      { id: 'a', label: 'secrets 모듈(secrets.token_urlsafe, secrets.randbelow)', correct: true, feedback: '정답입니다! secrets는 OS의 암호학적 난수 생성기(CSPRNG)를 사용합니다.' },
      { id: 'b', label: 'random.seed(time.time()) 후 random.randint()', correct: false, feedback: '시각을 시드로 쓰면 공격자가 요청 시각 근처만 대입해도 동일한 시퀀스를 그대로 재현합니다.' },
      { id: 'c', label: 'uuid.uuid1()', correct: false, feedback: 'UUID v1은 타임스탬프와 MAC 주소 기반이라 예측 가능합니다.' },
    ],
    patchSummary: 'random 모듈 제거 -> OS CSPRNG 기반 secrets 모듈 적용',
    patchLogs: [
      '$ issue_reset_token() [using secrets.token_urlsafe(32)]',
      '[OK] OS 엔트로피 풀(/dev/urandom) 기반 256비트 토큰 발급',
      '[SAFE] 이전 출력으로 다음 값 예측 불가',
    ],
    beforeCell: 'random 예측 가능(토큰 일치)',
    afterCell: 'CSPRNG(secrets) 예측 불가',
    tip: '보안 용도 난수에는 "random 금지, secrets(Python) / RandomNumberGenerator(C#)" 규칙을 기억하세요.',
  }),

  buildWeakness({
    id: 'w26-weak-password',
    order: 26,
    category: CAT,
    cwe: 'CWE-521',
    title: '취약한 패스워드 허용',
    subtitle: '길이·복잡도·유출 사전 검증 없이 "1234" 같은 단순 비밀번호 가입을 허용하는 약점',
    accent: ACCENT,
    relatedIds: ['a07-authentication-failures', 'w33-missing-rate-limit', 'w31-hash-without-salt'],
    overview: '회원가입이나 비밀번호 변경 시 최소 길이(예: 10~12자 이상), 문자 조합 또는 흔한 유출 비밀번호(password, 12345678, 아이디 포함)를 서버에서 검증하지 않으면 사전 공격에 쉽게 탈취됩니다.',
    impact: '온라인 추측 공격(Password Spraying)으로 다수 계정이 단시간에 침해됩니다.',
    flow: ['회원가입 password="1234" 전송', '서버 측 비밀번호 강도 검증 생략', '취약 비밀번호 계정이 생성되어 사전 공격에 즉시 탈취'],
    language: 'python',
    filename: 'password_policy.py',
    vuln: `def validate_signup_password(login_id: str, pw: str) -> bool:
    # 취약: 4자 이상만 확인하고 단순 숫자·아이디 동일 비밀번호 허용
    return len(pw) >= 4`,
    vulnHi: ['len(pw) >= 4'],
    safe: `COMMON_WEAK = {"password", "12345678", "qwerty123", "admin1234"}

def validate_signup_password(login_id: str, pw: str) -> tuple[bool, str]:
    if len(pw) < 10:
        return False, "비밀번호는 10자 이상이어야 합니다."
    if pw.lower() in COMMON_WEAK or login_id.lower() in pw.lower():
        return False, "추측하기 쉬운 비밀번호나 아이디 포함은 사용할 수 없습니다."
    classes = sum(bool(fn(pw)) for fn in (
        lambda s: any(c.islower() for c in s),
        lambda s: any(c.isupper() for c in s),
        lambda s: any(c.isdigit() for c in s),
        lambda s: any(not c.isalnum() for c in s),
    ))
    return (classes >= 3, "영문 대/소문자·숫자·특수문자 중 3종 이상 조합하세요.")`,
    safeHi: ['len(pw) < 10', 'COMMON_WEAK', 'classes >= 3'],
    checklist: ['최소 길이(10~12자 이상)와 흔한 비밀번호·아이디 포함 차단을 백엔드에서 강제합니다.', '비밀번호 최대 길이를 너무 짧게 자르지 말고(최소 64자 이상 허용) 공백 포함 패스프레이즈를 지원합니다.', '강한 비밀번호 정책과 로그인 시도 제한(Rate Limit)을 함께 운영합니다.'],
    residualRisk: '규칙을 통과한 비밀번호(예: Password123!)도 흔히 쓰이므로 유출 사전 목록 차단과 MFA가 추가 방어선 역할을 합니다.',
    service: 'Signup Policy Validator',
    endpoint: 'POST /api/signup',
    inputLabel: '회원가입 비밀번호 입력',
    normalVal: 'BlueSky!Note2026',
    normalResp: '{"accepted": true, "strength": "strong"}',
    attackLabel: '취약 비밀번호 가입 ("1234")',
    attackVal: '1234',
    attackLogs: [
      '$ POST /api/signup (login_id=kim, password="1234")',
      '[WARN] len("1234") >= 4 통과! 단순 숫자 비밀번호 계정 생성됨',
      '[RISK] Password Spraying 공격 시 1순위 후보로 즉시 탈취 위험',
    ],
    attackStatus: '201 Created (취약 계정)',
    attackResp: '{"accepted": true, "warning": "4자리 숫자 비밀번호 허용됨"}',
    attackOutcome: '추측이 매우 쉬운 비밀번호 계정이 운영에 등록됨',
    diagQ: '비밀번호 정책을 구현할 때 반드시 백엔드에서 검증해야 하는 이유는?',
    diagOpts: [
      { id: 'a', label: '프론트엔드 유효성 검사는 요청을 직접 보내 쉽게 우회할 수 있기 때문이다', correct: true, feedback: '정답입니다! 프론트 안내는 UX용이고, 백엔드 검증이 실제 보안 기준입니다.' },
      { id: 'b', label: '브라우저가 특수문자 정규식을 지원하지 않기 때문이다', correct: false, feedback: '브라우저도 정규식을 지원하지만 클라이언트 코드는 신뢰 경계 밖입니다.' },
      { id: 'c', label: '비밀번호를 8자로 정확히 고정해야 안전하기 때문이다', correct: false, feedback: '길이를 짧게 고정할수록 엔트로피가 낮아져 취약해집니다.' },
    ],
    patchSummary: '백엔드 최소 10자 + 3종 문자 조합 + 흔한 비밀번호·아이디 포함 차단 적용',
    patchLogs: [
      '$ POST /api/signup (password="1234", patched)',
      '[POLICY] 길이 미달(4 < 10) 감지',
      '[BLOCK] HTTP 400 Bad Request ("비밀번호는 10자 이상이어야 합니다.")',
    ],
    beforeCell: '"1234" 가입 통과',
    afterCell: '정책 위반 -> 400 즉시 거부',
    tip: '비밀번호 규칙을 만족하더라도 아이디와 동일하거나 흔한 유출 단어(password1234)는 서버에서 거부하세요.',
  }),

  buildWeakness({
    id: 'w27-improper-signature-check',
    order: 27,
    category: CAT,
    cwe: 'CWE-347',
    title: '부적절한 전자서명 확인',
    subtitle: 'JWT·웹훅·소프트웨어 패키지의 전자서명 검증을 생략하거나 alg:none을 허용하는 약점',
    accent: ACCENT,
    relatedIds: ['a08-integrity-failures', 'a07-authentication-failures'],
    overview: 'JWT를 디코딩할 때 verify_signature=False를 쓰거나 헤더의 alg:"none"을 허용하면, 공격자가 서명 없이 페이로드(role:"ADMIN")를 임의로 수정한 토큰이 통과됩니다.',
    impact: '인증 토큰 위조, 결제·GitHub 웹훅 위조, 변조된 라이선스·업데이트 파일 신뢰가 발생합니다.',
    flow: ['변조된 JWT(alg:none, role:ADMIN) 전송', 'verify_signature=False 또는 알고리즘 미고정 검증', '위조된 관리자 클레임을 정상 토큰으로 신뢰'],
    language: 'python',
    filename: 'jwt_verify.py',
    vuln: `import jwt

def parse_token(token: str):
    # 취약: 서명 검증 비활성화 -> 누구나 payload 변조 가능
    return jwt.decode(token, options={"verify_signature": False})`,
    vulnHi: ['"verify_signature": False'],
    safe: `import jwt

def parse_token(token: str, secret: str):
    # 안전: 서명 검증 강제 + 허용 알고리즘 명시적 고정(["HS256"])
    return jwt.decode(token, secret, algorithms=["HS256"])`,
    safeHi: ['algorithms=["HS256"]', 'jwt.decode(token, secret'],
    checklist: ['JWT 검증 시 서명 검증을 항상 켜고 허용 알고리즘(예: ["HS256"])을 서버에서 고정합니다.', '웹훅(HMAC) 비교 시 == 대신 hmac.compare_digest() 상수 시간 비교를 사용합니다.', '외부 배포 패키지·문서 서명은 신뢰된 공개키 저장소로 검증합니다.'],
    residualRisk: '서명이 유효하더라도 만료(exp), 발급자(iss), 세션 폐기 여부를 함께 검증하지 않으면 탈취된 옛 토큰이 계속 쓰일 수 있습니다.',
    service: 'Token Signature Verifier',
    endpoint: 'GET /api/admin/me (Bearer JWT)',
    inputLabel: '전송 JWT 상태',
    normalVal: 'HS256 정상 서명 토큰 (role=USER)',
    normalResp: '{"sub": "alice", "role": "USER"}',
    attackLabel: '서명 위조 (alg:none + role:ADMIN)',
    attackVal: 'eyJhbGciOiJub25lIn0.eyJzdWIiOiJhbGljZSIsInJvbGUiOiJBRE1JTiJ9.',
    attackLogs: [
      '$ parse_token("eyJhbGciOiJub25lIn0... (서명부 비어 있음)")',
      '[WARN] verify_signature=False -> 서명 확인 건너뜀!',
      '[BREACH] 위조된 클레임 {"sub":"alice","role":"ADMIN"} 신뢰 완료!',
    ],
    attackStatus: '200 OK (서명 위조 통과)',
    attackResp: '{"sub": "alice", "role": "ADMIN", "verified": false}',
    attackOutcome: '전자서명 미검증으로 일반 계정이 ADMIN 클레임 위조',
    diagQ: 'JWT 서명 검증 시 반드시 서버 코드에 고정해야 하는 항목은?',
    diagOpts: [
      { id: 'a', label: '서명 검증 활성화 + 서버가 허용하는 알고리즘 목록(algorithms=["HS256"]) 명시', correct: true, feedback: '정답입니다! 토큰 헤더의 alg 값을 그대로 믿으면 alg:none이나 RS256→HS256 혼동 공격에 노출됩니다.' },
      { id: 'b', label: '토큰 헤더의 alg 값을 읽어 그대로 검증에 사용한다', correct: false, feedback: '공격자가 헤더를 조작해 alg:none이나 키 혼동 공격을 일으킬 수 있습니다.' },
      { id: 'c', label: '토큰에 점(.)이 2개 있는지만 확인한다', correct: false, feedback: '점 2개는 형식일 뿐 서명의 진위를 검증하지 못합니다.' },
    ],
    patchSummary: 'verify_signature 강제 활성화 + algorithms=["HS256"] 고정 적용',
    patchLogs: [
      '$ jwt.decode(forged_token, secret, algorithms=["HS256"]) (patched)',
      '[VERIFY] InvalidAlgorithmError / InvalidSignatureError 발생!',
      '[BLOCK] HTTP 401 Unauthorized 반환 -> 위조 토큰 거부',
    ],
    beforeCell: 'alg:none ADMIN 토큰 통과',
    afterCell: '서명·알고리즘 검증 실패 -> 401 차단',
    tip: '웹훅 HMAC 검증에서도 반드시 hmac.compare_digest()를 사용해 타이밍 부채널을 줄이세요.',
  }),

  buildWeakness({
    id: 'w28-improper-cert-validation',
    order: 28,
    category: CAT,
    cwe: 'CWE-295',
    title: '부적절한 인증서 유효성 검증',
    subtitle: 'TLS 통신에서 verify=False 등으로 서버 인증서·호스트명 검증을 꺼서 MITM을 허용하는 약점',
    accent: ACCENT,
    relatedIds: ['a04-cryptographic-failures', 'a02-security-misconfiguration'],
    overview: '개발 중 자체 서명 인증서 오류를 피하려고 requests.get(url, verify=False)나 C# ServerCertificateCustomValidationCallback = () => true를 남기면, 공격자가 가짜 인증서로 중간자 공격(MITM)을 수행해도 알아채지 못합니다.',
    impact: '외부 결제/OAuth/API 통신의 토큰·민감정보 도청 및 응답 변조가 발생합니다.',
    flow: ['서버→외부 API HTTPS 호출', 'verify=False로 인증서 체인·호스트명 검증 생략', '중간자 공격자의 자체 서명 위조 인증서를 그대로 신뢰'],
    language: 'python',
    filename: 'payment_client.py',
    vuln: `import requests

def call_payment_api(payload: dict):
    # 취약: TLS 인증서 유효성·호스트명 검증 비활성화
    return requests.post("https://pay.partner.test/charge", json=payload, verify=False)`,
    vulnHi: ['verify=False'],
    safe: `import requests

def call_payment_api(payload: dict):
    # 안전: 기본 CA 번들 검증(verify=True) 유지, 사설 CA는 경로를 명시
    return requests.post(
        "https://pay.partner.test/charge",
        json=payload,
        verify=True,
        timeout=10,
    )`,
    safeHi: ['verify=True', 'timeout=10'],
    checklist: ['모든 운영 HTTPS 클라이언트에서 verify=False, NODE_TLS_REJECT_UNAUTHORIZED=0 설정을 금지합니다.', '사내 사설 CA를 써야 한다면 검증을 끄지 말고 해당 CA 인증서 번들 경로(verify="/path/ca.pem")를 지정합니다.', '인증서 만료일·신뢰 체인·호스트명(SAN) 일치를 모두 검증합니다.'],
    residualRisk: '운영 환경의 OS/certifi 루트 CA 번들이 오래되면 정상 인증서 오류나 폐기된 CA 신뢰 문제가 생길 수 있어 정기 업데이트가 필요합니다.',
    service: 'Partner Payment Client',
    endpoint: 'HTTPS POST https://pay.partner.test/charge',
    inputLabel: '원격 서버 인증서 상태',
    normalVal: '신뢰된 CA 정상 인증서 (SAN 일치)',
    normalResp: '{"status": "charged", "tls": "verified"}',
    attackLabel: 'MITM 위조 인증서 (Self-Signed / CN 불일치)',
    attackVal: 'Self-Signed Cert (CN=attacker.test)',
    attackLogs: [
      '$ POST https://pay.partner.test/charge (verify=False)',
      '[WARN] InsecureRequestWarning: 인증서 체인·호스트명 검증 생략!',
      '[MITM] 공격자 자체 서명 인증서(CN=attacker.test)에 API 키·결제정보 전송됨!',
    ],
    attackStatus: 'MITM COMPROMISED',
    attackResp: '{"leakedTo": "CN=attacker.test", "apiKeyExposed": true}',
    attackOutcome: '인증서 검증 누락으로 HTTPS 암호화가 중간자 공격에 무력화',
    diagQ: '사내 테스트 서버의 사설 인증서 오류를 해결하는 올바른 방법은?',
    diagOpts: [
      { id: 'a', label: 'verify=False를 넣고 경고만 urllib3.disable_warnings()로 숨긴다', correct: false, feedback: '경고를 숨겨도 중간자 공격에 완전히 노출된 취약 상태 그대로입니다.' },
      { id: 'b', label: '검증을 끄지 않고 사내 루트 CA 인증서 파일 경로를 verify="/etc/ssl/corp-ca.pem"으로 지정한다', correct: true, feedback: '정답입니다! 신뢰할 CA를 명시하면 만료·호스트명·서명 검증을 그대로 유지할 수 있습니다.' },
      { id: 'c', label: 'HTTPS 대신 HTTP로 바꾼다', correct: false, feedback: '평문 전송으로 더 심각한 도청 위험이 생깁니다.' },
    ],
    patchSummary: 'verify=False 제거 -> 기본 TLS 인증서 체인·호스트명 검증(verify=True) 강제',
    patchLogs: [
      '$ POST https://pay.partner.test/charge (verify=True, patched)',
      '[TLS] SSLError: CERTIFICATE_VERIFY_FAILED (self-signed / hostname mismatch)',
      '[BLOCK] 위조 인증서 연결 즉시 중단 -> API 키 미전송',
    ],
    beforeCell: '위조 인증서에 비밀키 전송',
    afterCell: 'SSLError로 즉시 연결 차단',
    tip: '암호화 통신에서 상대방 신원(인증서)을 확인하지 않으면 암호화 자체의 의미가 사라집니다.',
  }),

  buildWeakness({
    id: 'w29-persistent-cookie',
    order: 29,
    category: CAT,
    cwe: 'CWE-539',
    title: '사용자 하드디스크에 저장되는 쿠키를 통한 정보 노출',
    subtitle: '장기 만료(Max-Age) 영구 쿠키에 민감정보나 장기 세션을 담아 공용 PC 등에서 노출되는 약점',
    accent: ACCENT,
    relatedIds: ['a04-cryptographic-failures', 'w22-cleartext-sensitive-data'],
    overview: '인증 쿠키나 개인정보를 Max-Age=31536000(1년) 같은 영구 쿠키로 브라우저 디스크에 평문 저장하면, 공용 단말기나 악성 확장 프로그램·로컬 파일 접근을 통해 계정이 탈취됩니다.',
    impact: '브라우저 종료 후에도 세션이 디스크에 남아 공용 PC 타 사용자가 그대로 로그인 상태로 접근합니다.',
    flow: ['로그인 응답 Set-Cookie 발급', '민감 정보(email/role) + max_age=30일 + HttpOnly 누락', '디스크 쿠키 저장소에서 장기 세션·개인정보 추출'],
    language: 'python',
    filename: 'session_cookie.py',
    vuln: `def attach_session(resp, user):
    # 취약: 30일 영구 쿠키 + HttpOnly/Secure 누락 + 민감 정보 직접 저장
    resp.set_cookie("user_info", f"{user.email}:{user.role}", max_age=60*60*24*30)
    return resp`,
    vulnHi: ['max_age=60*60*24*30', 'f"{user.email}:{user.role}"'],
    safe: `def attach_session(resp, jwt_token: str):
    # 안전: 민감 정보 미포함, 짧은 세션 수명 + HttpOnly/Secure/SameSite 강제
    resp.set_cookie(
        "access_token_cookie",
        jwt_token,
        httponly=True,
        secure=True,
        samesite="Lax",
        max_age=1800,  # 30분 단기 세션 (또는 세션 쿠키)
    )
    return resp`,
    safeHi: ['httponly=True', 'secure=True', 'samesite="Lax"', 'max_age=1800'],
    checklist: ['쿠키에는 이메일·권한·비밀번호 같은 민감정보를 직접 넣지 않고 서버 검증용 세션/토큰만 담습니다.', 'HttpOnly, Secure, SameSite 속성을 설정하고 수명을 짧게(또는 브라우저 세션 쿠키) 유지합니다.', '로그아웃 시 쿠키 삭제와 동시에 서버 세션도 즉시 폐기합니다.'],
    residualRisk: '브라우저의 "이전 세션 복원" 기능은 세션 쿠키도 일시 유지할 수 있으므로 서버 측 만료(exp) 검증이 반드시 함께 있어야 합니다.',
    service: 'Cookie Issuer',
    endpoint: 'POST /api/login (Set-Cookie)',
    inputLabel: '쿠키 발급 정책',
    normalVal: 'HttpOnly·Secure·30분 단기 세션',
    normalResp: 'Set-Cookie: access_token=...; HttpOnly; Secure; SameSite=Lax; Max-Age=1800',
    attackLabel: '영구 쿠키 디스크 노출 (30일 Max-Age + 평문 정보)',
    attackVal: 'Cookies SQLite DB -> user_info 추출',
    attackLogs: [
      '$ inspect browser Cookies DB (브라우저 종료 후)',
      '[WARN] max_age=2592000(30일) -> 디스크에 영구 저장 확인!',
      '[LEAK] HttpOnly 누락 + 평문 "admin@corp.test:ADMIN" 추출 완료',
    ],
    attackStatus: 'COOKIE EXPOSED',
    attackResp: '{"cookie": "user_info=admin@corp.test:ADMIN", "expiresInDays": 30}',
    attackOutcome: '디스크 잔존 장기 쿠키로 민감정보 및 장기 세션 노출',
    diagQ: '인증 쿠키를 안전하게 관리하기 위한 올바른 설정은?',
    diagOpts: [
      { id: 'a', label: '민감정보를 쿠키에 넣지 않고 HttpOnly·Secure·SameSite와 짧은 만료 + 서버 측 만료 검증을 적용한다', correct: true, feedback: '정답입니다! 쿠키 속성과 서버 수명 통제가 함께 적용되어야 안전합니다.' },
      { id: 'b', label: 'Max-Age를 1년으로 설정해 사용자가 매번 로그인하지 않게 한다', correct: false, feedback: '장기 영구 쿠키는 탈취 시 피해 기간을 극대화합니다.' },
      { id: 'c', label: '쿠키 대신 localStorage에 평문으로 저장한다', correct: false, feedback: 'localStorage도 디스크에 영구 저장되며 XSS 발생 시 JS로 즉시 탈취됩니다.' },
    ],
    patchSummary: '민감정보 쿠키 저장 제거 + HttpOnly/Secure/SameSite + 30분 단기 수명 적용',
    patchLogs: [
      '$ attach_session(resp, jwt_token) (patched)',
      '[COOKIE] HttpOnly=True, Secure=True, SameSite=Lax, Max-Age=1800 적용',
      '[SAFE] 평문 이메일/권한 미포함 + 서버 세션 만료 동기화 확인',
    ],
    beforeCell: '30일 영구 쿠키 + 평문 정보 노출',
    afterCell: '단기 HttpOnly/Secure 토큰만 발급',
    tip: '쿠키 삭제(클라이언트)와 세션 폐기(서버)를 항상 함께 수행하세요.',
  }),

  buildWeakness({
    id: 'w30-sensitive-info-in-comments',
    order: 30,
    category: CAT,
    cwe: 'CWE-615',
    title: '주석문 안에 포함된 시스템 주요정보',
    subtitle: 'HTML·JS 번들·소스 주석에 테스트 계정·내부 IP·API 키·TODO 취약 메모를 남긴 약점',
    accent: ACCENT,
    relatedIds: ['w23-hardcoded-credentials', 'w45-leftover-debug-code'],
    overview: '개발 중 편의를 위해 HTML이나 프론트엔드 JS 주석에 관리자 테스트 비밀번호, 내부 API 주소, 임시 토큰을 적어 두고 배포하면 브라우저 "소스 보기"만으로 노출됩니다.',
    impact: '관리자 계정 무단 접속, 내부 백엔드 엔드포인트 및 인프라 구조 노출로 이어집니다.',
    flow: ['로그인 페이지 템플릿/JS 주석에 테스트 계정 기록', '운영 빌드·HTML 응답에 주석 포함 배포', '공격자가 개발자도구에서 주석 속 계정·내부 경로 수집'],
    language: 'html',
    filename: 'login_page.html',
    vuln: `<form action="/api/login" method="post">
  <!-- TODO: 배포 전 삭제! 임시 관리자 admin / P@ssw0rd!2026 (내부 DB 10.0.2.15) -->
  <input name="login_id" />
  <input name="password" type="password" />
</form>`,
    vulnHi: ['임시 관리자 admin / P@ssw0rd!2026', '10.0.2.15'],
    safe: `<form action="/api/login" method="post">
  <!-- 시스템 내부 주소·계정·비밀정보는 주석에 절대 기록하지 않음 -->
  <input name="login_id" autocomplete="username" />
  <input name="password" type="password" autocomplete="current-password" />
</form>`,
    safeHi: ['autocomplete="username"', 'autocomplete="current-password"'],
    checklist: ['HTML·JS·서버 소스 주석에 비밀번호, API 키, 내부 IP, 백도어 경로를 절대 남기지 않습니다.', '프론트 빌드 시 주석 제거(minify)와 소스맵(.map) 운영 비공개를 확인합니다.', 'CI 파이프라인에 시크릿/민감 패턴 스캔(Trivy/gitleaks)을 연동합니다.'],
    residualRisk: '프론트 번들에서 주석을 지워도 공개 Git 저장소 과거 커밋에 남아 있으면 여전히 유출되므로 커밋 전 사전 검사가 중요합니다.',
    service: 'Login HTML Renderer',
    endpoint: 'GET /login (View Source)',
    inputLabel: 'HTML 응답 점검',
    normalVal: '주석 정리된 프로덕션 HTML',
    normalResp: '<form action="/api/login">...</form>',
    attackLabel: '소스 보기로 주석 속 관리자 계정 추출',
    attackVal: 'curl -s /login | grep "<!--"',
    attackLogs: [
      '$ curl -s http://lab.local/login | grep "<!--"',
      '[LEAK] <!-- TODO: 임시 관리자 admin / P@ssw0rd!2026 (내부 DB 10.0.2.15) -->',
      '[BREACH] 브라우저 소스 보기 1초 만에 관리자 자격증명과 내부 IP 확보!',
    ],
    attackStatus: '200 OK (주석 정보 유출)',
    attackResp: '<!-- TODO: 임시 관리자 admin / P@ssw0rd!2026 -->',
    attackOutcome: '배포 HTML 주석에서 관리자 계정과 내부 인프라 정보 노출',
    diagQ: '소스코드나 HTML 주석으로 인한 정보 노출을 방지하는 가장 올바른 습관은?',
    diagOpts: [
      { id: 'a', label: '민감정보·테스트 계정은 주석에도 절대 적지 않고, 빌드 시 주석 제거·시크릿 스캔을 적용한다', correct: true, feedback: '정답입니다! "나중에 지워야지" 하고 적은 주석이 운영 배포와 Git 이력에 그대로 남는 경우가 매우 많습니다.' },
      { id: 'b', label: 'HTML 주석 대신 JS // 주석으로 옮겨 적는다', correct: false, feedback: 'JS 파일도 브라우저로 그대로 다운로드되므로 동일하게 노출됩니다.' },
      { id: 'c', label: '주석 글씨 색을 흰색으로 바꾼다', correct: false, feedback: 'HTML 주석은 화면 색과 무관하게 소스 보기·curl로 그대로 보입니다.' },
    ],
    patchSummary: 'HTML·소스 내 민감 주석 전면 제거 + 배포 번들 주석 제거 및 시크릿 스캔 적용',
    patchLogs: [
      '$ curl -s http://lab.local/login | grep "<!--" (patched)',
      '[OK] 민감 정보 포함 주석 0건',
      '[SAFE] 시크릿 스캐너(Trivy secret) 검사 통과',
    ],
    beforeCell: '임시 관리자 계정·내부 IP 노출',
    afterCell: '민감 주석 0건 (안전 배포)',
    tip: '임시 계정과 내부 주소는 코드가 아니라 팀 내 안전한 비밀번호 관리자/비밀 저장소에서만 관리하세요.',
  }),

  buildWeakness({
    id: 'w31-hash-without-salt',
    order: 31,
    category: CAT,
    cwe: 'CWE-759',
    title: '솔트 없이 일방향 해시 함수 사용',
    subtitle: '사용자별 고유 랜덤 솔트 없이 비밀번호를 해시해 레인보우 테이블과 중복 노출을 유발하는 약점',
    accent: ACCENT,
    relatedIds: ['a04-cryptographic-failures', 'w21-weak-crypto-algorithm', 'w25-weak-random'],
    overview: 'SHA-256처럼 안전한 해시라도 솔트(Salt) 없이 계산하면, 같은 비밀번호를 쓰는 사용자들은 모두 동일한 해시값을 갖게 되고 미리 계산된 레인보우 테이블로 즉시 역조회됩니다.',
    impact: '동일 비밀번호 계정 일괄 식별, 사전 해시 테이블을 이용한 대규모 비밀번호 복원이 발생합니다.',
    flow: ['사용자 비밀번호 입력', 'hashlib.sha256(pw) 솔트 없이 계산', '유출 DB에서 사전 테이블과 해시 1:1 매칭으로 원문 복원'],
    language: 'python',
    filename: 'pw_hash.py',
    vuln: `import hashlib

def hash_pw(password: str) -> str:
    # 취약: 솔트도 없고 키 스트레칭도 없는 단순 SHA-256
    return hashlib.sha256(password.encode()).hexdigest()`,
    vulnHi: ['hashlib.sha256(password.encode())'],
    safe: `import hashlib, os

def hash_pw(password: str) -> str:
    # 안전: 사용자별 16바이트 랜덤 솔트 + 높은 반복 횟수(PBKDF2/scrypt)
    salt = os.urandom(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 600_000)
    return f"{salt.hex()}\${dk.hex()}"`,
    safeHi: ['salt = os.urandom(16)', 'pbkdf2_hmac', '600_000'],
    checklist: ['매 비밀번호 저장마다 최소 128비트(16바이트) 이상의 고유 CSPRNG 솔트를 생성합니다.', '단순 해시(SHA-256) 대신 PBKDF2, bcrypt, scrypt, Argon2id 같은 느린 KDF를 사용합니다.', '솔트는 비밀일 필요는 없지만 사용자마다 고유해야 하며 해시 문자열과 함께 저장합니다.'],
    residualRisk: '전역 고정 솔트(모든 사용자 동일 솔트)는 사용자 간 동일 비밀번호 구분을 막지 못하므로 반드시 계정별 고유 랜덤 솔트를 써야 합니다.',
    service: 'Password Hash Inspector',
    endpoint: 'FUNC hash_pw()',
    inputLabel: '해시 테스트 비밀번호',
    normalVal: '두 계정이 같은 비밀번호 사용',
    normalResp: 'userA_hash != userB_hash (고유 솔트 적용 시)',
    attackLabel: '솔트 없는 해시 충돌·사전 매칭 재현',
    attackVal: 'userA="welcome1", userB="welcome1"',
    attackLogs: [
      '$ hash_pw("welcome1") [솔트 없음]',
      '[WARN] userA 해시: 8a9b... == userB 해시: 8a9b... (완전 일치!)',
      '[CRACK] 레인보우 테이블 1회 조회로 두 계정 비밀번호 동시 복원!',
    ],
    attackStatus: 'RAINBOW MATCH',
    attackResp: '{"sameHash": true, "rainbowCracked": true}',
    attackOutcome: '고유 솔트 부재로 레인보우 테이블 즉시 매칭 및 중복 비밀번호 노출',
    diagQ: '비밀번호 해싱 시 솔트(Salt)의 올바른 사용 원칙은?',
    diagOpts: [
      { id: 'a', label: '모든 사용자에게 같은 고정 문자열 "MY_APP_SALT"를 붙인다', correct: false, feedback: '고정 솔트는 같은 비밀번호 사용자의 해시가 동일해지고 공격자가 해당 솔트 기준 테이블을 1번만 만들면 전체가 뚫립니다.' },
      { id: 'b', label: '비밀번호 저장·변경마다 16바이트 이상의 고유 랜덤 솔트를 새로 생성하고 PBKDF2/scrypt/Argon2id를 사용한다', correct: true, feedback: '정답입니다! 고유 랜덤 솔트 + 키 스트레칭이 레인보우 테이블과 GPU 고속 크래킹을 모두 완화합니다.' },
      { id: 'c', label: 'SHA-256을 두 번 중첩(sha256(sha256(pw)))한다', correct: false, feedback: '2회 연산은 GPU에서 여전히 초당 수십억 회 계산되며 솔트 부재 문제도 그대로입니다.' },
    ],
    patchSummary: '계정별 16바이트 랜덤 솔트(os.urandom) + PBKDF2-HMAC-SHA256 600,000회 적용',
    patchLogs: [
      '$ hash_pw("welcome1") x 2 (patched)',
      '[OK] userA: 3f9a1c...$e10b...  |  userB: 9c4d7e...$41a2...',
      '[SAFE] 동일 비밀번호도 완전히 다른 해시 -> 레인보우 테이블 무력화',
    ],
    beforeCell: '동일 해시 + 레인보우 즉시 복원',
    afterCell: '고유 랜덤 솔트 + 60만 회 KDF',
    tip: '직접 구현하기보다 Werkzeug의 generate_password_hash(scrypt/pbkdf2)나 argon2-cffi를 사용하는 것이 안전합니다.',
  }),

  buildWeakness({
    id: 'w32-download-without-integrity',
    order: 32,
    category: CAT,
    cwe: 'CWE-494',
    title: '무결성 검사 없는 코드 다운로드',
    subtitle: '원격 스크립트·바이너리·CDN 자산을 해시/서명 검증 없이 다운로드해 실행하는 약점',
    accent: ACCENT,
    relatedIds: ['a03-supply-chain-failures', 'a08-integrity-failures'],
    overview: 'curl https://.../install.sh | bash 나 해시(SHA-256)/서명 검증 없는 자동 업데이트·CDN 스크립트 로딩은 원격 서버 침해 또는 중간 변조 시 악성 코드를 그대로 실행하게 됩니다.',
    impact: '서버 원격 코드 실행, 공급망 백도어 설치, 프론트엔드 CDN 변조를 통한 XSS가 발생합니다.',
    flow: ['원격 설치 파일·플러그인 URL 다운로드', 'SHA-256 체크섬·전자서명 비교 생략', '변조된 원격 바이너리/스크립트를 즉시 실행'],
    language: 'python',
    filename: 'plugin_updater.py',
    vuln: `import requests, subprocess

def install_tool(url: str):
    # 취약: 다운로드한 파일의 SHA-256 해시·서명 확인 없이 즉시 실행
    data = requests.get(url, timeout=10).content
    open("/tmp/tool.sh", "wb").write(data)
    subprocess.run(["bash", "/tmp/tool.sh"], check=True)`,
    vulnHi: ['subprocess.run(["bash", "/tmp/tool.sh"]', '해시·서명 확인 없이'],
    safe: `import hashlib, hmac, requests

def download_verified(url: str, expected_sha256: str) -> bytes:
    data = requests.get(url, timeout=10).content
    actual = hashlib.sha256(data).hexdigest()
    # 신뢰된 기대 해시(또는 공개키 서명) 일치 여부를 상수 시간 비교
    if not hmac.compare_digest(actual, expected_sha256.lower()):
        raise ValueError("다운로드 파일 무결성 검증 실패")
    return data`,
    safeHi: ['hashlib.sha256(data).hexdigest()', 'hmac.compare_digest(actual, expected_sha256.lower())'],
    checklist: ['외부 바이너리·패키지 다운로드 후 반드시 신뢰된 출처의 SHA-256 해시 또는 GPG/Cosign 서명을 검증합니다.', '프론트엔드는 가능한 한 번들에 자산을 포함하고(예: Monaco 동일 출처 번들), 외부 CDN 사용 시 integrity(SRI) 속성을 명시합니다.', 'CI/Docker 빌드에서 curl | sh 패턴 대신 버전·체크섬이 고정된 패키지를 사용합니다.'],
    residualRisk: '체크섬 파일을 변조된 바이너리와 같은 침해 서버에서 함께 내려받으면 둘 다 위조될 수 있으므로, 기대 해시나 서명 공개키는 별도 신뢰 채널에 고정해야 합니다.',
    service: 'Plugin Updater',
    endpoint: 'JOB install_tool(url)',
    inputLabel: '다운로드 산출물 상태',
    normalVal: '공식 릴리스 (SHA-256 일치)',
    normalResp: '{"sha256": "a1b2...9f", "verified": true}',
    attackLabel: '변조된 원격 스크립트 다운로드 (해시 불일치)',
    attackVal: 'tampered tool.sh (백도어 1줄 삽입)',
    attackLogs: [
      '$ download https://mirror.test/tool.sh',
      '[WARN] 실제 SHA-256=deadbeef... (기대 해시와 불일치, 하지만 검사 없음!)',
      '[RCE] 변조된 스크립트가 검증 없이 즉시 실행됨!',
    ],
    attackStatus: 'TAMPERED EXECUTED',
    attackResp: '{"executed": true, "hashChecked": false}',
    attackOutcome: '변조된 원격 코드가 무결성 확인 없이 실행됨',
    diagQ: '원격 다운로드 파일의 무결성 검증에서 반드시 지켜야 할 원칙은?',
    diagOpts: [
      { id: 'a', label: 'HTTPS로 다운로드했으면 원격 서버 파일 변조도 자동으로 막히므로 해시 검사는 불필요하다', correct: false, feedback: 'HTTPS는 전송 구간만 보호할 뿐, 원격 미러/CDN 서버 자체가 해킹되어 변조된 파일은 막지 못합니다.' },
      { id: 'b', label: '별도로 고정한 기대 SHA-256 해시나 신뢰 공개키 서명을 실행 전에 반드시 검증한다', correct: true, feedback: '정답입니다! 기대 해시/서명 불일치 시 실행 전에 즉시 폐기해야 합니다.' },
      { id: 'c', label: '파일 크기가 0바이트보다 큰지만 확인한다', correct: false, feedback: '변조된 악성 파일도 0바이트보다 큽니다.' },
    ],
    patchSummary: 'SHA-256 해시 상수 시간 비교(hmac.compare_digest) 통과 전 실행 차단 적용',
    patchLogs: [
      '$ download_verified("https://mirror.test/tool.sh", EXPECTED_SHA256) (patched)',
      '[HASH] expected=a1b2... != actual=deadbeef... 불일치 감지!',
      '[BLOCK] ValueError("무결성 검증 실패") -> 실행 차단 및 파일 폐기',
    ],
    beforeCell: '변조 스크립트 그대로 실행',
    afterCell: 'SHA-256 불일치 -> 실행 차단',
    tip: 'SECURECODE SPACE도 Monaco Editor를 외부 CDN 대신 프론트 빌드에 직접 포함해 외부 스크립트 변조 위험을 줄였습니다.',
  }),

  buildWeakness({
    id: 'w33-missing-rate-limit',
    order: 33,
    category: CAT,
    cwe: 'CWE-307',
    title: '반복된 인증시도 제한 기능 부재',
    subtitle: '로그인·OTP·비밀번호 재확인 API에 시도 횟수 제한이 없어 무차별 대입이 가능한 약점',
    accent: ACCENT,
    relatedIds: ['a07-authentication-failures', 'a06-insecure-design', 'w26-weak-password'],
    overview: '로그인, 비밀번호 재확인, 이메일 인증코드 검증, 가입 신청 API에 요청 빈도 제한(Rate Limit)이 없으면 자동화 도구가 수천~수만 번의 조합을 시도해 계정을 탈취하거나 메일/AI 비용을 고갈시킵니다.',
    impact: '비밀번호/OTP 무차별 대입 탈취, SMTP/AI API 과금 폭탄, 서비스 자원 고갈(DoS)이 발생합니다.',
    flow: ['자동화 봇의 /api/user/verify-password 초당 30회 요청', 'Rate Limit 미적용으로 모든 요청 처리', '짧은 비밀번호·OTP가 몇 분 내로 해독됨'],
    language: 'python',
    filename: 'verify_pw.py',
    vuln: `@app.post("/api/user/verify-password")
@jwt_required()
def verify_password():
    # 취약: 비밀번호 재확인 시도 횟수 제한 없음
    ok = check_password_hash(current_user.password, request.json["password"])
    return {"verified": ok}`,
    vulnHi: ['시도 횟수 제한 없음'],
    safe: `@app.post("/api/user/verify-password")
@jwt_required()
@limiter.limit("5 per minute")
def verify_password():
    # 안전: IP/계정 기준 분당 5회 제한 + 초과 시 HTTP 429 반환
    ok = check_password_hash(current_user.password, request.json["password"])
    return ({"verified": True}, 200) if ok else ({"verified": False}, 401)`,
    safeHi: ['@limiter.limit("5 per minute")'],
    checklist: ['로그인·비밀번호 변경·재확인·가입·AI 호출 API에 IP와 계정 기준 Rate Limit을 중첩 적용합니다.', '운영 환경에서는 재시작·다중 워커에서도 유지되는 공유 저장소(Redis)를 사용합니다.', '제한 초과 시 일관된 HTTP 429 응답과 보안 감사 로그/알림을 남깁니다.'],
    residualRisk: '계정 잠금만 강하게 걸면 공격자가 타인의 계정을 일부러 잠그는 DoS에 악용할 수 있으므로, 지수 백오프·IP+계정 조합 제한·관리자 알림의 균형이 필요합니다.',
    service: 'Password Re-Auth API',
    endpoint: 'POST /api/user/verify-password',
    inputLabel: '연속 시도 시뮬레이션',
    normalVal: '1~2회 정상 재확인',
    normalResp: '{"verified": true} (200 OK)',
    attackLabel: '분당 50회 연속 비밀번호 대입',
    attackVal: '50 consecutive attempts / 10s',
    attackLogs: [
      '$ POST /api/user/verify-password x 50',
      '[WARN] Rate Limit 부재 -> 50회 모두 해시 검증 통과 처리!',
      '[RISK] 자동화 대입 및 서버 CPU 해시 연산 고갈 발생',
    ],
    attackStatus: '50/50 PROCESSED',
    attackResp: '{"processed": 50, "blocked": 0, "status": "vulnerable"}',
    attackOutcome: '무제한 인증 대입 허용으로 계정 탈취·자원 고갈 위험',
    diagQ: '로그인/인증 API Rate Limit을 운영 서버에 적용할 때 가장 적절한 설계는?',
    diagOpts: [
      { id: 'a', label: 'IP 제한과 계정(아이디/이메일 해시) 제한을 중첩하고 공유 저장소(Redis)에 기록한다', correct: true, feedback: '정답입니다! IP 변경 우회와 공용 NAT 오탐을 함께 줄일 수 있습니다.' },
      { id: 'b', label: '브라우저에 3초 setTimeout 버튼 비활성화만 넣는다', correct: false, feedback: '클라이언트 지연은 API 직접 호출 시 전혀 작동하지 않습니다.' },
      { id: 'c', label: '실패 횟수를 프론트 쿠키에 저장해 5가 되면 막는다', correct: false, feedback: '공격자가 쿠키를 삭제하거나 0으로 바꾸면 즉시 초기화됩니다.' },
    ],
    patchSummary: 'Flask-Limiter + Redis 공유 저장소 기반 분당 5회 제한 및 HTTP 429 차단 적용',
    patchLogs: [
      '$ POST /api/user/verify-password (시도 1~5회 -> 401)',
      '$ POST /api/user/verify-password (6회차) -> [REDIS] 임계치 5/min 초과!',
      '[BLOCK] HTTP 429 Too Many Requests 반환 (이후 대입 차단)',
    ],
    beforeCell: '50회 무제한 처리',
    afterCell: '6회차부터 HTTP 429 차단',
    tip: 'SECURECODE SPACE도 Redis(AOF) 기반 IP+계정 해시 중첩 Rate Limit을 운영 중입니다.',
  }),
];
