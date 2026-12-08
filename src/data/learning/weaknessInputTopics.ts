import { buildWeakness } from './weaknessFactory';
import type { LearningTopic } from './types';

const CAT = '입력데이터 검증 및 표현' as const;
const ACCENT = '#0284c7';

export const weaknessInputTopics: LearningTopic[] = [
  buildWeakness({
    id: 'w01-sql-injection',
    order: 1,
    category: CAT,
    cwe: 'CWE-89',
    title: 'SQL 삽입',
    subtitle: '외부 입력이 SQL 구문에 결합되어 DB 쿼리 구조를 변조하는 약점',
    accent: ACCENT,
    relatedIds: ['a05-injection', 'w09-xml-injection', 'w10-ldap-injection'],
    overview: '사용자 입력값을 문자열 포맷팅으로 SQL 문장에 직접 붙이면 공격자가 따옴표와 조건절을 삽입해 인증을 우회하거나 DB 전체를 조회·삭제할 수 있습니다.',
    impact: '전체 테이블 유출, 관리자 인증 우회, 데이터 변조·삭제 위험이 있습니다.',
    flow: ['요청 파라미터 username', 'f-string으로 SQL 문장에 직접 결합', 'cursor.execute()가 변조된 WHERE 절 실행'],
    language: 'python',
    filename: 'user_query.py',
    vuln: `def get_user(cur, username):
    sql = f"SELECT id, role FROM users WHERE username = '{username}'"
    cur.execute(sql)
    return cur.fetchall()`,
    vulnHi: ["f\"SELECT id, role FROM users WHERE username = '{username}'\""],
    safe: `def get_user(cur, username):
    sql = "SELECT id, role FROM users WHERE username = %s"
    cur.execute(sql, (username,))
    return cur.fetchall()`,
    safeHi: ['%s', '(username,)'],
    checklist: ['모든 값 바인딩에 Prepared Statement(%s, ?)를 사용합니다.', 'ORDER BY 등 동적 식별자는 허용 목록 dict로 매핑합니다.', 'DB 계정에 최소 권한(DDL/FILE 권한 제거)을 부여합니다.'],
    residualRisk: 'ORM을 써도 raw()나 text()에 문자열 포맷팅을 섞으면 동일하게 취약해집니다.',
    service: 'Account Search API',
    endpoint: 'GET /api/accounts?username=',
    inputLabel: 'username 파라미터',
    normalVal: 'kim',
    normalResp: '[{"id": 3, "role": "USER"}]',
    attackLabel: "SQLi 공격 (' OR '1'='1)",
    attackVal: "' OR '1'='1",
    attackLogs: [
      "$ GET /api/accounts?username=' OR '1'='1",
      "[SQL] SELECT id, role FROM users WHERE username = '' OR '1'='1'",
      '[LEAK] 조건이 항상 참으로 평가되어 전체 사용자 5건 반환!',
    ],
    attackStatus: '200 OK (전체 유출)',
    attackResp: '[{"id":1,"role":"ADMIN"},{"id":2,"role":"USER"}, ...]',
    attackOutcome: '인증·조회 조건 우회로 전체 계정 노출',
    diagQ: 'SQL 삽입을 근본적으로 막는 가장 안전한 수정은?',
    diagOpts: [
      { id: 'a', label: "입력에서 작은따옴표(')만 빈 문자열로 치환한다", correct: false, feedback: '숫자형 컨텍스트나 인코딩 변형에서 쉽게 우회됩니다.' },
      { id: 'b', label: '매개변수화 쿼리(%s)로 SQL 구조와 입력 데이터를 분리한다', correct: true, feedback: '정답입니다! DB 엔진이 입력을 순수 값으로만 바인딩합니다.' },
      { id: 'c', label: '프론트엔드에서 최대 길이를 20자로 제한한다', correct: false, feedback: "' OR 1=1-- 는 10자 미만이며 프론트 제한은 쉽게 우회됩니다." },
    ],
    patchSummary: 'Prepared Statement(%s 파라미터 바인딩) 적용',
    patchLogs: [
      "$ GET /api/accounts?username=' OR '1'='1 (patched)",
      '[SQL-PREP] WHERE username = %s  | param=("\' OR \'1\'=\'1",)',
      '[SAFE] 구문 변조 불가 -> 일치 결과 0건([]) 반환',
    ],
    beforeCell: '전체 레코드 5건 노출',
    afterCell: '리터럴 비교 -> 0건 안전 반환',
    tip: 'SQL 문자열 조립 자체를 없애고 드라이버 파라미터 바인딩을 표준으로 삼아야 합니다.',
  }),

  buildWeakness({
    id: 'w02-code-injection',
    order: 2,
    category: CAT,
    cwe: 'CWE-94',
    title: '코드 삽입',
    subtitle: '외부 입력이 eval/exec 등 동적 코드 실행 함수에 전달되는 약점',
    accent: ACCENT,
    relatedIds: ['a05-injection', 'w05-os-command-injection'],
    overview: '수식 계산이나 동적 필터를 구현하려고 사용자 입력을 eval()·exec()에 그대로 넘기면 공격자가 임의의 언어 코드를 서버에서 실행할 수 있습니다.',
    impact: '서버 프로세스 권한으로 파일 열람, 환경변수 탈취, 원격 코드 실행(RCE)이 가능합니다.',
    flow: ['계산기 요청 expr 파라미터', 'eval()에 문자열 그대로 전달', '내장 __import__("os") 호출로 임의 코드 실행'],
    language: 'python',
    filename: 'calc_api.py',
    vuln: `def evaluate_formula(expr: str):
    # 외부 입력을 eval로 직접 실행
    return eval(expr)`,
    vulnHi: ['eval(expr)'],
    safe: `import ast, operator
OPS = {ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul}

def evaluate_formula(expr: str):
    node = ast.parse(expr, mode="eval").body
    if isinstance(node, ast.BinOp) and type(node.op) in OPS:
        if isinstance(node.left, ast.Constant) and isinstance(node.right, ast.Constant):
            return OPS[type(node.op)](node.left.value, node.right.value)
    raise ValueError("허용된 사칙연산 수식만 입력할 수 있습니다.")`,
    safeHi: ['ast.parse(expr, mode="eval")', 'type(node.op) in OPS'],
    checklist: ['외부 입력에 eval, exec, compile, Function() 호출을 금지합니다.', '수식·데이터 파싱은 ast.literal_eval 또는 제한된 AST 화이트리스트 파서를 사용합니다.', '템플릿 엔진에서도 사용자 입력을 템플릿 소스 자체로 렌더링하지 않습니다(SSTI 방지).'],
    residualRisk: '안전한 AST 파서라도 중첩 깊이나 지수 연산(**) 상한이 없으면 CPU 고갈(DoS)을 유발할 수 있습니다.',
    service: 'Formula Calculator API',
    endpoint: 'POST /api/calc?expr=',
    inputLabel: '계산 수식 expr',
    normalVal: '12 + 30',
    normalResp: '{"result": 42}',
    attackLabel: '코드 삽입 (__import__ 호출)',
    attackVal: "__import__('os').popen('whoami').read()",
    attackLogs: [
      "$ POST /api/calc expr=__import__('os').popen('whoami').read()",
      '[WARN] eval()이 임의 Python 표현식을 그대로 실행!',
      '[RCE] 프로세스 계정(appuser) 및 환경변수 접근 가능 상태 확인',
    ],
    attackStatus: '200 OK (RCE 발생)',
    attackResp: '{"result": "appuser\\n"}',
    attackOutcome: '수식 계산 API에서 서버 임의 코드 실행',
    diagQ: '동적 수식 계산 기능에서 코드 삽입을 차단하는 올바른 방법은?',
    diagOpts: [
      { id: 'a', label: 'eval(expr, {"__builtins__": {}})로 globals만 비운다', correct: false, feedback: 'Python 객체 서브클래스 체인(__subclasses__)으로 builtins 없이도 우회할 수 있습니다.' },
      { id: 'b', label: 'eval을 제거하고 허용된 숫자·연산자 노드만 처리하는 AST 파서로 교체한다', correct: true, feedback: '정답입니다! 코드 실행 기능을 아예 없애고 데이터/연산만 허용해야 합니다.' },
      { id: 'c', label: '"import" 문자열만 금지한다', correct: false, feedback: 'getattr, builtins, 인코딩 조합 등으로 키워드 필터는 우회됩니다.' },
    ],
    patchSummary: 'eval() 제거 및 허용 연산자 AST 화이트리스트 평가기 적용',
    patchLogs: [
      "$ POST /api/calc expr=__import__('os').popen('whoami').read() (patched)",
      '[AST] ast.Call 노드 감지 -> 허용 노드(BinOp+Constant) 외 차단',
      '[BLOCK] HTTP 400 Bad Request (허용된 사칙연산 수식만 입력 가능)',
    ],
    beforeCell: '임의 Python 코드 실행(RCE)',
    afterCell: 'AST 검증 실패 -> HTTP 400 차단',
    tip: 'Python에서 eval 샌드박싱은 우회 경로가 많으므로 외부 입력에는 eval 자체를 쓰지 않는 것이 원칙입니다.',
  }),

  buildWeakness({
    id: 'w03-path-traversal',
    order: 3,
    category: CAT,
    cwe: 'CWE-22',
    title: '경로 조작 및 자원 삽입',
    subtitle: '../ 등 경로 순회 문자로 허용 디렉터리 밖의 파일을 읽거나 덮어쓰는 약점',
    accent: ACCENT,
    relatedIds: ['a01-broken-access-control', 'w06-unrestricted-file-upload'],
    overview: '외부에서 받은 파일명을 그대로 경로에 결합하면 ../../etc/passwd 같은 상대 경로로 기준 폴더를 벗어나 시스템 파일이나 설정(.env)에 접근할 수 있습니다.',
    impact: '비밀키(.env)·소스코드 유출, 임의 파일 덮어쓰기로 이어집니다.',
    flow: ['파일 다운로드 filename 쿼리', 'os.path.join(BASE, filename)에 ../ 필터 없이 전달', '허용 폴더 외부의 /etc/passwd 또는 .env 파일 읽기'],
    language: 'python',
    filename: 'file_download.py',
    vuln: `def read_report(filename: str):
    # ../ 경로 조작과 심볼릭 링크를 검증하지 않음
    target = os.path.join("/srv/reports", filename)
    return open(target, "r", encoding="utf-8").read()`,
    vulnHi: ['os.path.join("/srv/reports", filename)', 'open(target'],
    safe: `from pathlib import Path
import re

BASE = Path("/srv/reports").resolve()
SAFE_NAME = re.compile(r"^[A-Za-z0-9_.-]+$")

def read_report(filename: str):
    if not SAFE_NAME.fullmatch(filename):
        raise ValueError("허용되지 않는 파일명")
    target = (BASE / filename).resolve(strict=True)
    if target.is_symlink() or target.parent != BASE:
        raise PermissionError("허용 경로 이탈")
    return target.read_text(encoding="utf-8")`,
    safeHi: ['SAFE_NAME.fullmatch', '.resolve(strict=True)', 'target.parent != BASE'],
    checklist: ['정규화(resolve) 후 기준 디렉터리 하위인지 Path.is_relative_to() 또는 parent 비교로 검증합니다.', 'startswith() 문자열 비교는 /srv/reports_secret 같은 접두사 우회가 가능하므로 피합니다.', '파일명 대신 DB의 파일 ID로 매핑하거나 단일 파일명 정규식 + 심볼릭 링크 거부를 적용합니다.'],
    residualRisk: '경로 검증을 통과해도 파일 크기 제한이 없으면 대용량 파일 읽기로 메모리가 고갈될 수 있습니다.',
    service: 'Report Download API',
    endpoint: 'GET /api/reports?name=',
    inputLabel: '다운로드할 파일명 name',
    normalVal: 'q4_summary.txt',
    normalResp: '{"file": "q4_summary.txt", "content": "4분기 보안 요약..."}',
    attackLabel: '경로 조작 (../../.env)',
    attackVal: '../../.env',
    attackLogs: [
      '$ GET /api/reports?name=../../.env',
      '[PATH] /srv/reports/../../.env -> /app/.env 로 해석됨!',
      '[LEAK] DB_PASSWORD, JWT_SECRET_KEY가 포함된 환경 파일 노출!',
    ],
    attackStatus: '200 OK (기준 폴더 이탈)',
    attackResp: '{"content": "JWT_SECRET_KEY=***REDACTED***\\nDB_HOST=10.0.0.5"}',
    attackOutcome: '상위 디렉터리 순회로 비밀 설정 파일 유출',
    diagQ: '경로 조작(Path Traversal)을 안전하게 차단하는 검증 방식은?',
    diagOpts: [
      { id: 'a', label: 'filename.replace("../", "") 한 번만 실행한다', correct: false, feedback: '....// 처럼 중첩 입력하면 replace 후 다시 ../가 만들어집니다.' },
      { id: 'b', label: '단일 파일명 패턴 검증 후 resolve()된 실제 경로가 기준 디렉터리 내부인지 확인한다', correct: true, feedback: '정답입니다! SECURECODE SPACE의 notes_reader.py도 이 방식(정규식 + resolve + symlink 거부)을 사용합니다.' },
      { id: 'c', label: 'os.path.abspath(target).startswith("/srv/reports")로만 검사한다', correct: false, feedback: '끝 구분자 없는 startswith는 /srv/reports_backup 같은 형제 폴더 접근을 막지 못합니다.' },
    ],
    patchSummary: '단일 파일명 정규식 + resolve() 기준 디렉터리 일치 및 심볼릭 링크 거부 적용',
    patchLogs: [
      '$ GET /api/reports?name=../../.env (patched)',
      '[CHECK] SAFE_NAME 정규식 불일치(슬래시 포함) 감지',
      '[BLOCK] HTTP 400 / 404 차단 -> 기준 디렉터리 외부 접근 불가',
    ],
    beforeCell: '../../.env 파일 내용 노출',
    afterCell: '파일명·경로 검증으로 즉시 차단',
    tip: '문자열 치환 대신 "정규화(resolve) 후 기준 경로 포함 여부 확인"이 정석입니다.',
  }),

  buildWeakness({
    id: 'w04-xss',
    order: 4,
    category: CAT,
    cwe: 'CWE-79',
    title: '크로스사이트 스크립트(XSS)',
    subtitle: '검증·인코딩 없는 입력이 브라우저 HTML/JS로 실행되는 약점',
    accent: ACCENT,
    relatedIds: ['a05-injection', 'w11-csrf', 'w13-http-response-splitting'],
    overview: '게시글·검색어·댓글 같은 사용자 입력을 HTML 이스케이프 없이 DOM(innerHTML, dangerouslySetInnerHTML)에 삽입하면 피해자 브라우저에서 공격자의 자바스크립트가 실행됩니다.',
    impact: '세션 탈취(HttpOnly 미적용 시), 사용자 권한 대리 요청, 피싱 폼 변조가 발생합니다.',
    flow: ['댓글 입력 comment 파라미터', '이스케이프 없이 innerHTML에 삽입', '피해자 브라우저가 <img onerror=...> 스크립트 실행'],
    language: 'tsx',
    filename: 'CommentBox.tsx',
    vuln: `export function CommentBox({ html }: { html: string }) {
  // 사용자 입력을 정제 없이 DOM에 직접 주입
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}`,
    vulnHi: ['dangerouslySetInnerHTML={{ __html: html }}'],
    safe: `export function CommentBox({ text }: { text: string }) {
  // React 기본 텍스트 노드로 렌더링해 HTML 태그를 자동 이스케이프
  return <div className="comment-text">{text}</div>;
}`,
    safeHi: ['{text}'],
    checklist: ['React/템플릿 엔진의 자동 텍스트 이스케이프를 사용하고 dangerouslySetInnerHTML·innerHTML을 피합니다.', '링크(href) 입력 시 javascript: 스킴을 차단하고 http(s)만 허용합니다.', 'CSP(script-src \'self\')와 HttpOnly 쿠키로 XSS 발생 시 피해 범위를 줄입니다.'],
    residualRisk: '리치 텍스트(HTML) 허용이 불가피하면 DOMPurify 같은 검증된 Sanitizer와 엄격한 CSP를 함께 적용해야 합니다.',
    service: 'Community Comment UI',
    endpoint: 'POST /api/comments (Rendered in Browser)',
    inputLabel: '댓글 본문 입력',
    normalVal: '좋은 보안 글 감사합니다!',
    normalResp: '<div class="comment">좋은 보안 글 감사합니다!</div>',
    attackLabel: 'Stored XSS (<img onerror>)',
    attackVal: '<img src=x onerror="alert(document.domain)">',
    attackLogs: [
      '$ Render comment via dangerouslySetInnerHTML',
      '[DOM] <img src=x onerror="alert(document.domain)"> 그대로 삽입됨!',
      '[EXEC] 이미지 로드 실패 -> onerror 자바스크립트 핸들러 즉시 실행!',
    ],
    attackStatus: 'XSS EXECUTED',
    attackResp: '[Browser Alert] 스크립트가 현재 사이트 출처 권한으로 실행됨',
    attackOutcome: '타 사용자 브라우저에서 임의 자바스크립트 실행',
    diagQ: 'React 화면에서 사용자 입력 텍스트를 표시할 때 XSS를 막는 가장 기본적인 방법은?',
    diagOpts: [
      { id: 'a', label: '"<script>" 문자열만 지우고 dangerouslySetInnerHTML을 유지한다', correct: false, feedback: '<img onerror=...>, <svg onload=...> 등 script 태그 없이도 XSS가 실행됩니다.' },
      { id: 'b', label: 'dangerouslySetInnerHTML을 제거하고 JSX 텍스트 노드({text})로 출력하며 CSP를 적용한다', correct: true, feedback: '정답입니다! 텍스트 노드로 렌더링하면 <, > 문자가 엔티티로 안전하게 출력됩니다.' },
      { id: 'c', label: '입력 길이를 100자로 제한한다', correct: false, feedback: '30자 이내로도 충분히 동작하는 XSS 페이로드가 많습니다.' },
    ],
    patchSummary: 'dangerouslySetInnerHTML 제거, JSX 텍스트 자동 이스케이프 및 CSP(script-src \'self\') 적용',
    patchLogs: [
      '$ Render comment via React text node (patched)',
      '[DOM] &lt;img src=x onerror="alert(document.domain)"&gt; 일반 문자로 출력',
      '[CSP] script-src \'self\' 정책 활성 -> 인라인 이벤트 실행 이중 차단',
    ],
    beforeCell: 'onerror 자바스크립트 실행',
    afterCell: '문자열 그대로 출력(실행 불가)',
    tip: 'XSS 방어는 출력 위치(HTML 본문·속성·URL·JS)에 맞는 인코딩과 CSP 심층 방어가 핵심입니다.',
  }),

  buildWeakness({
    id: 'w05-os-command-injection',
    order: 5,
    category: CAT,
    cwe: 'CWE-78',
    title: '운영체제 명령어 삽입',
    subtitle: '외부 입력이 셸 명령 문자열에 결합되어 임의 OS 명령이 실행되는 약점',
    accent: ACCENT,
    relatedIds: ['a05-injection', 'w02-code-injection'],
    overview: 'ping, nslookup, 파일 변환 도구 등을 subprocess(..., shell=True)나 os.system()으로 호출하면서 외부 입력을 붙이면 ;, &&, | 같은 셸 메타문자로 추가 명령이 실행됩니다.',
    impact: '서버 OS 셸 장악, 민감 파일 유출, 내부망 침투 발판으로 악용됩니다.',
    flow: ['진단 도구의 host 파라미터', 'os.system(f"ping -c 1 {host}") 호출', '세미콜론(;) 뒤 id / cat /etc/passwd 명령 추가 실행'],
    language: 'python',
    filename: 'net_diag.py',
    vuln: `import subprocess

def ping_host(host: str):
    # shell=True와 문자열 결합으로 셸 메타문자 주입 가능
    return subprocess.check_output(f"ping -c 1 {host}", shell=True, text=True)`,
    vulnHi: ['f"ping -c 1 {host}"', 'shell=True'],
    safe: `import ipaddress, subprocess

def ping_host(host: str):
    # 유효한 IP 주소 형식만 허용하고 shell=False 인자 리스트 사용
    ip = str(ipaddress.ip_address(host))
    return subprocess.check_output(["ping", "-c", "1", "--", ip], shell=False, text=True, timeout=5)`,
    safeHi: ['ipaddress.ip_address(host)', '["ping", "-c", "1", "--", ip]', 'shell=False'],
    checklist: ['os.system, os.popen, subprocess(..., shell=True) 사용을 피합니다.', '명령 인자는 배열(["cmd", arg])로 넘기고 shell=False와 옵션 구분자(--)를 사용합니다.', '가능하면 외부 OS 명령 대신 언어 표준 라이브러리(socket, pathlib, shutil)를 사용합니다.'],
    residualRisk: 'shell=False라도 실행 대상 바이너리가 위험한 옵션(-exec 등)을 해석할 수 있으므로 인자 형식(IP/허용목록)을 함께 검증해야 합니다.',
    service: 'Network Ping Tool',
    endpoint: 'GET /api/diag/ping?host=',
    inputLabel: '대상 host 입력값',
    normalVal: '8.8.8.8',
    normalResp: '{"output": "64 bytes from 8.8.8.8: ttl=118 time=12.4 ms"}',
    attackLabel: '명령어 삽입 (8.8.8.8; id)',
    attackVal: '8.8.8.8; id',
    attackLogs: [
      '$ sh -c "ping -c 1 8.8.8.8; id"',
      '[PING] 64 bytes from 8.8.8.8: time=12.4 ms',
      '[RCE] 세미콜론(;) 이후 두 번째 명령 실행: uid=1000(www) gid=1000(www)',
    ],
    attackStatus: '200 OK (OS 명령 실행)',
    attackResp: '{"output": "...\\nuid=1000(www) gid=1000(www)"}',
    attackOutcome: '셸 메타문자 주입으로 임의 OS 명령 실행',
    diagQ: 'OS 명령어 삽입을 막기 위한 가장 효과적인 코드 수정은?',
    diagOpts: [
      { id: 'a', label: '입력에서 세미콜론(;)만 제거한다', correct: false, feedback: '&&, ||, |, $(), 백틱(`) 등 다른 셸 메타문자로 쉽게 우회됩니다.' },
      { id: 'b', label: 'IP 형식을 엄격히 검증하고 shell=False와 인자 리스트(["ping", "-c", "1", "--", ip])로 실행한다', correct: true, feedback: '정답입니다! 셸 해석기를 거치지 않으므로 메타문자가 명령 구분자로 동작하지 않습니다.' },
      { id: 'c', label: 'ping 대신 traceroute 명령을 shell=True로 호출한다', correct: false, feedback: '명령어가 달라도 shell=True 문자열 결합이면 동일하게 취약합니다.' },
    ],
    patchSummary: 'ipaddress 검증 + shell=False 인자 리스트 및 timeout 적용',
    patchLogs: [
      '$ ping_host("8.8.8.8; id") (patched)',
      '[VALIDATE] ipaddress.ip_address("8.8.8.8; id") -> ValueError 발생',
      '[BLOCK] HTTP 400 Bad Request (프로세스 생성 자체 차단)',
    ],
    beforeCell: 'ping + id 두 명령 모두 실행',
    afterCell: 'IP 형식 오류로 즉시 400 차단',
    tip: '외부 OS 바이너리 호출 자체가 정말 필요한지 먼저 검토하고, 필요 시 반드시 shell=False + 엄격한 인자 검증을 적용하세요.',
  }),

  buildWeakness({
    id: 'w06-unrestricted-file-upload',
    order: 6,
    category: CAT,
    cwe: 'CWE-434',
    title: '위험한 형식 파일 업로드',
    subtitle: '실행 가능한 웹셸·스크립트 업로드를 허용해 원격 실행을 유발하는 약점',
    accent: ACCENT,
    relatedIds: ['w03-path-traversal', 'a05-injection'],
    overview: '업로드 파일의 확장자·실제 시그니처(매직 바이트)·저장 위치를 검증하지 않고 웹 루트 아래 원본 파일명으로 저장하면 웹셸(.php, .jsp, .aspx)이나 악성 HTML/SVG가 실행됩니다.',
    impact: '웹셸 업로드를 통한 서버 장악, 저장형 XSS(악성 SVG/HTML), 디스크 고갈이 발생합니다.',
    flow: ['프로필 이미지 업로드 multipart 파일', '클라이언트 Content-Type만 믿고 웹 루트에 원본명으로 저장', '공격자가 /uploads/shell.aspx 요청으로 서버 코드 실행'],
    language: 'python',
    filename: 'upload_api.py',
    vuln: `@app.post("/api/upload")
def upload_avatar():
    f = request.files["file"]
    # 확장자·내용 검증 없이 웹 공개 폴더에 원본명으로 저장
    f.save(f"/var/www/html/uploads/{f.filename}")
    return {"url": f"/uploads/{f.filename}"}`,
    vulnHi: ['f.filename', '/var/www/html/uploads/'],
    safe: `ALLOWED_EXT = {".png", ".jpg", ".webp"}
MAGIC = {b"\\x89PNG": ".png", b"\\xff\\xd8\\xff": ".jpg"}

@app.post("/api/upload")
def upload_avatar():
    f = request.files["file"]
    ext = Path(f.filename or "").suffix.lower()
    head = f.stream.read(8); f.stream.seek(0)
    if ext not in ALLOWED_EXT or not any(head.startswith(m) for m in MAGIC):
        return {"error": "허용된 이미지 형식만 업로드 가능합니다."}, 400
    safe_name = f"{uuid.uuid4().hex}{ext}"
    f.save(STORAGE_OUTSIDE_WEBROOT / safe_name)
    return {"fileId": safe_name}`,
    safeHi: ['ALLOWED_EXT', 'MAGIC', 'uuid.uuid4().hex', 'STORAGE_OUTSIDE_WEBROOT'],
    checklist: ['확장자 허용 목록(Allowlist) + 실제 파일 매직 바이트(또는 이미지 재인코딩)를 함께 검사합니다.', '원본 파일명을 버리고 UUID로 저장하며 웹 루트 밖(실행 권한 제거)에 보관합니다.', '최대 파일 크기 제한과 다운로드 시 Content-Disposition: attachment + nosniff 헤더를 적용합니다.'],
    residualRisk: '확장자와 매직 바이트를 통과한 이미지 파일이라도 파서 취약점(ImageMagick 등)이 있을 수 있어 라이브러리 최신 유지가 필요합니다.',
    service: 'Avatar Upload API',
    endpoint: 'POST /api/upload',
    inputLabel: '업로드 파일 선택',
    normalVal: 'profile.png (89 50 4E 47)',
    normalResp: '{"fileId": "9c2e8a...png", "status": "uploaded"}',
    attackLabel: '웹셸 업로드 (shell.php / Content-Type 위조)',
    attackVal: 'shell.php (Content-Type: image/png)',
    attackLogs: [
      '$ POST /api/upload filename="shell.php" Content-Type="image/png"',
      '[WARN] 확장자·매직 바이트 미검사 -> /var/www/html/uploads/shell.php 저장',
      '[RCE] GET /uploads/shell.php?cmd=id -> 서버 웹셸 실행 가능 상태!',
    ],
    attackStatus: '200 OK (웹셸 배치)',
    attackResp: '{"url": "/uploads/shell.php", "warning": "웹 루트 내 실행 파일 생성됨"}',
    attackOutcome: '서버 측 실행 파일 업로드 및 경로 예측 가능',
    diagQ: '파일 업로드 취약점을 방어할 때 가장 신뢰도가 높은 조합은?',
    diagOpts: [
      { id: 'a', label: '브라우저가 보낸 Content-Type 헤더가 image/로 시작하는지만 확인한다', correct: false, feedback: 'Content-Type 헤더는 공격자가 프록시로 손쉽게 image/png로 위조할 수 있습니다.' },
      { id: 'b', label: '허용 확장자 + 실제 파일 시그니처 검사 + UUID 파일명 + 웹 루트 외부 저장을 함께 적용한다', correct: true, feedback: '정답입니다! 다중 검증과 실행 불가 격리 저장이 함께 있어야 안전합니다.' },
      { id: 'c', label: '.php 확장자만 블랙리스트로 차단한다', correct: false, feedback: '.phtml, .php5, .jsp, .svg 등 우회 확장자가 많습니다.' },
    ],
    patchSummary: '허용 확장자·매직 바이트 검증 + UUID 파일명 + 웹 루트 외부 저장 적용',
    patchLogs: [
      '$ POST /api/upload filename="shell.php" (patched)',
      '[CHECK] 확장자(.php) 허용 목록 불일치 + PNG/JPG 매직 바이트 불일치',
      '[BLOCK] HTTP 400 Bad Request -> 파일 저장 차단',
    ],
    beforeCell: '웹 루트에 shell.php 저장',
    afterCell: '확장자·시그니처 불일치로 400 차단',
    tip: '업로드 파일은 실행 권한 없는 객체 스토리지나 웹 루트 밖 디렉터리에 UUID로 격리 저장하세요.',
  }),

  buildWeakness({
    id: 'w07-open-redirect',
    order: 7,
    category: CAT,
    cwe: 'CWE-601',
    title: '신뢰되지 않은 URL 주소로 자동접속 연결',
    subtitle: '검증 없는 next/redirect 파라미터로 사용자를 피싱 사이트로 이동시키는 약점',
    accent: ACCENT,
    relatedIds: ['a01-broken-access-control', 'w12-ssrf'],
    overview: '로그인 후 돌아갈 주소(next 파라미터)를 검증하지 않고 그대로 302 리다이렉트하면, 공격자가 신뢰할 수 있는 서비스 도메인 링크로 위장해 피싱 페이지로 유도할 수 있습니다.',
    impact: '공식 도메인 신뢰도를 악용한 피싱 계정 탈취, OAuth 토큰 유출에 악용됩니다.',
    flow: ['로그인 링크의 ?next=https://phish.test', '검증 없이 redirect(next_url) 호출', '로그인 직후 사용자가 외부 피싱 사이트로 자동 이동'],
    language: 'python',
    filename: 'login_redirect.py',
    vuln: `@app.get("/after-login")
def after_login():
    next_url = request.args.get("next", "/")
    # 외부 도메인 여부를 검사하지 않고 그대로 리다이렉트
    return redirect(next_url)`,
    vulnHi: ['redirect(next_url)'],
    safe: `from urllib.parse import urlparse

def is_safe_internal_path(target: str) -> bool:
    parsed = urlparse(target)
    # 스킴·호스트가 없고 '/'로 시작하는 내부 상대경로만 허용 ('//' 제외)
    return not parsed.scheme and not parsed.netloc and target.startswith("/") and not target.startswith("//")

@app.get("/after-login")
def after_login():
    next_url = request.args.get("next", "/")
    return redirect(next_url if is_safe_internal_path(next_url) else "/")`,
    safeHi: ['not parsed.scheme and not parsed.netloc', 'not target.startswith("//")'],
    checklist: ['내부 경로만 허용(scheme·netloc 없음, 단일 "/" 시작, "//"·백슬래시 차단)합니다.', '외부 도메인 이동이 필요하면 고정 허용 도메인 목록(Allowlist)이나 ID 매핑을 사용합니다.', 'OAuth redirect_uri는 접두사 매칭이 아닌 완전 일치로 검증합니다.'],
    residualRisk: '브라우저는 백슬래시(\\)를 슬래시로 보정하는 경우가 있어 //evil.com뿐 아니라 /\\evil.com 형태도 함께 거부해야 합니다.',
    service: 'Login Redirector',
    endpoint: 'GET /after-login?next=',
    inputLabel: '리다이렉트 대상 next URL',
    normalVal: '/mypage',
    normalResp: '302 Found -> Location: /mypage',
    attackLabel: 'Open Redirect (//phish.test/login)',
    attackVal: '//phish.test/login',
    attackLogs: [
      '$ GET /after-login?next=//phish.test/login',
      '[WARN] 프로토콜 상대 URL(//phish.test) 검증 누락!',
      '[REDIRECT] 302 Location: //phish.test/login -> 외부 피싱 사이트로 이동!',
    ],
    attackStatus: '302 Found (외부 피싱 유도)',
    attackResp: 'Location: //phish.test/login',
    attackOutcome: '신뢰 도메인을 경유한 외부 피싱 페이지 리다이렉트',
    diagQ: 'Open Redirect를 막을 때 startswith("/") 검사만으로는 부족한 이유는?',
    diagOpts: [
      { id: 'a', label: '"//evil.com"도 "/"로 시작하지만 브라우저는 외부 도메인으로 해석한다', correct: true, feedback: '정답입니다! urlparse()로 scheme과 netloc이 모두 비어 있고 "//"로 시작하지 않는지 확인해야 합니다.' },
      { id: 'b', label: '"/"로 시작하는 주소는 HTTP 302에서 동작하지 않는다', correct: false, feedback: '상대 경로 리다이렉트는 정상 동작합니다.' },
      { id: 'c', label: 'HTTPS에서는 Open Redirect가 발생하지 않는다', correct: false, feedback: 'HTTPS와 무관하게 Location 헤더가 외부 도메인이면 그대로 이동합니다.' },
    ],
    patchSummary: 'urlparse 기반 scheme/netloc 공백 확인 + 단일 "/" 시작 검증 적용',
    patchLogs: [
      '$ GET /after-login?next=//phish.test/login (patched)',
      '[CHECK] netloc="phish.test" 감지 -> 내부 경로 정책 위반',
      '[SAFE] 안전 기본값 "/"로 대체 -> Location: /',
    ],
    beforeCell: 'Location: //phish.test/login',
    afterCell: '차단 후 기본 경로(/)로 이동',
    tip: '문자열 prefix 대신 urlparse()로 파싱해 scheme과 netloc이 비어 있는지 확인하세요.',
  }),

  buildWeakness({
    id: 'w08-xxe',
    order: 8,
    category: CAT,
    cwe: 'CWE-611',
    title: '부적절한 XML 외부 개체 참조',
    subtitle: 'XML 파서의 외부 엔티티(DTD) 해석을 허용해 로컬 파일 읽기·SSRF를 유발하는 약점',
    accent: ACCENT,
    relatedIds: ['a05-injection', 'w12-ssrf', 'w09-xml-injection'],
    overview: 'XML 문서의 DOCTYPE과 외부 엔티티(ENTITY SYSTEM "file:///...") 해석이 켜져 있으면, 공격자가 XML 업로드만으로 서버 로컬 파일이나 내부 메타데이터 URL을 읽어낼 수 있습니다.',
    impact: '서버 파일(/etc/passwd, 설정 파일) 유출, 내부망 SSRF, Billion Laughs DoS가 발생합니다.',
    flow: ['외부 XML 문서 업로드', 'resolve_entities=True XML 파서로 파싱', 'ENTITY file:///etc/hostname 내용이 응답 필드에 치환 노출'],
    language: 'python',
    filename: 'xml_importer.py',
    vuln: `from lxml import etree

def parse_invoice(xml_bytes: bytes):
    # 외부 엔티티(DTD) 해석을 허용한 취약한 파서 설정
    parser = etree.XMLParser(resolve_entities=True)
    return etree.fromstring(xml_bytes, parser=parser)`,
    vulnHi: ['resolve_entities=True'],
    safe: `from defusedxml import ElementTree as SafeET

def parse_invoice(xml_bytes: bytes):
    # DTD 및 외부 엔티티 해석을 기본 차단하는 안전 XML 파서 사용
    return SafeET.fromstring(xml_bytes)`,
    safeHi: ['defusedxml', 'SafeET.fromstring'],
    checklist: ['XML 파서에서 DTD와 외부 엔티티(resolve_entities=False, no_network=True)를 비활성화합니다.', 'Python에서는 defusedxml, C#에서는 XmlReaderSettings.DtdProcessing = Prohibit를 사용합니다.', 'XML이 필수가 아니면 JSON 같은 단순 데이터 포맷을 우선 채택합니다.'],
    residualRisk: 'SVG·DOCX·XLSX 같은 포맷도 내부적으로 XML을 사용하므로 문서 변환 라이브러리 설정도 함께 점검해야 합니다.',
    service: 'Invoice XML Importer',
    endpoint: 'POST /api/invoices/xml',
    inputLabel: 'XML 본문 선택',
    normalVal: '<invoice><id>INV-10</id></invoice>',
    normalResp: '{"invoiceId": "INV-10"}',
    attackLabel: 'XXE 공격 (file:///etc/hostname)',
    attackVal: '<!DOCTYPE x [<!ENTITY f SYSTEM "file:///etc/hostname">]><invoice><id>&f;</id></invoice>',
    attackLogs: [
      '$ POST /api/invoices/xml (DOCTYPE + ENTITY SYSTEM 포함)',
      '[WARN] resolve_entities=True -> file:///etc/hostname 읽기 수행!',
      '[LEAK] 서버 호스트명/내부 파일 내용이 <id> 필드로 치환 반환됨',
    ],
    attackStatus: '200 OK (로컬 파일 노출)',
    attackResp: '{"invoiceId": "prod-study-server-01"}',
    attackOutcome: 'XML 외부 엔티티 해석으로 서버 내부 파일 유출',
    diagQ: 'XXE 취약점을 방지하기 위한 가장 확실한 설정은?',
    diagOpts: [
      { id: 'a', label: 'XML 파서에서 DTD 및 외부 엔티티 해석을 비활성화한다(defusedxml 등)', correct: true, feedback: '정답입니다! DTD 자체를 금지하면 XXE와 엔티티 확장 DoS를 함께 막을 수 있습니다.' },
      { id: 'b', label: 'XML 응답을 JSON으로 변환해서 돌려준다', correct: false, feedback: '파싱 단계에서 이미 엔티티가 서버 파일을 읽었기 때문에 JSON 변환과 무관하게 유출됩니다.' },
      { id: 'c', label: '파일 확장자가 .xml인지만 확인한다', correct: false, feedback: '정상 .xml 파일 내부에 악성 DOCTYPE을 넣는 공격입니다.' },
    ],
    patchSummary: 'defusedxml 적용(DTD·외부 엔티티·네트워크 참조 전면 차단)',
    patchLogs: [
      '$ POST /api/invoices/xml (patched)',
      '[DEFUSEDXML] DTDForbidden 예외 감지 -> 외부 엔티티 읽기 차단',
      '[BLOCK] HTTP 400 Bad Request 반환',
    ],
    beforeCell: 'file:///etc/hostname 내용 반환',
    afterCell: 'DTDForbidden -> 400 차단',
    tip: 'XML을 다룰 때는 언어별 기본 파서의 DTD 기본값을 맹신하지 말고 명시적으로 차단하세요.',
  }),

  buildWeakness({
    id: 'w09-xml-injection',
    order: 9,
    category: CAT,
    cwe: 'CWE-91',
    title: 'XML 삽입',
    subtitle: '외부 입력이 XPath 쿼리나 XML 문자열에 결합되어 구조를 변조하는 약점',
    accent: ACCENT,
    relatedIds: ['a05-injection', 'w01-sql-injection', 'w08-xxe'],
    overview: '사용자 입력을 XML 문서 문자열이나 XPath 식에 직접 이어 붙이면, 태그 닫기(</item><role>admin</role>)나 XPath 조건 변조(\' or \'1\'=\'1)가 발생합니다.',
    impact: 'XML 설정/주문 데이터 위조, XPath 인증 우회 및 비공개 노드 조회가 가능합니다.',
    flow: ['사용자 입력 name/role', 'f-string으로 XML 태그 문자열 생성', '추가 태그 삽입으로 권한·가격 노드 변조'],
    language: 'python',
    filename: 'xml_builder.py',
    vuln: `def build_order_xml(item: str, qty: int) -> str:
    # 문자열 결합으로 XML 조립 -> 태그 삽입 가능
    return f"<order><item>{item}</item><price>10000</price><qty>{qty}</qty></order>"`,
    vulnHi: ['f"<order><item>{item}</item>'],
    safe: `import xml.etree.ElementTree as ET

def build_order_xml(item: str, qty: int) -> str:
    root = ET.Element("order")
    # DOM API를 통해 텍스트를 자동 XML 이스케이프 처리
    ET.SubElement(root, "item").text = str(item)
    ET.SubElement(root, "price").text = "10000"
    ET.SubElement(root, "qty").text = str(int(qty))
    return ET.tostring(root, encoding="unicode")`,
    safeHi: ['ET.SubElement(root, "item").text', 'ET.tostring'],
    checklist: ['XML 문자열을 f-string으로 직접 조립하지 않고 DOM/ElementTree API로 생성합니다.', 'XPath 조회 시 문자열 결합 대신 변수 바인딩(Parameterized XPath)을 사용합니다.', '입력값의 허용 문자·길이를 스키마(XSD) 또는 타입 검증으로 제한합니다.'],
    residualRisk: 'XML 생성을 안전하게 하더라도 소비 측 파서의 XXE 설정이 취약하면 별도 위험이 남습니다.',
    service: 'Order XML Serializer',
    endpoint: 'POST /api/orders/xml-draft',
    inputLabel: '상품명 item 입력',
    normalVal: 'Security Book',
    normalResp: '<order><item>Security Book</item><price>10000</price><qty>1</qty></order>',
    attackLabel: 'XML 태그 삽입 (가격 노드 덮어쓰기)',
    attackVal: 'Book</item><price>1</price><item>x',
    attackLogs: [
      '$ build_order_xml("Book</item><price>1</price><item>x", 1)',
      '[WARN] 문자열 결합으로 <price>1</price> 노드가 앞에 삽입됨!',
      '[TAMPER] 다운스트림 파서가 첫 번째 <price>=1원으로 결제 인식',
    ],
    attackStatus: '200 OK (XML 구조 변조)',
    attackResp: '<order><item>Book</item><price>1</price><item>x</item><price>10000</price>...</order>',
    attackOutcome: '태그 삽입으로 주문 가격 노드 위조',
    diagQ: 'XML 삽입을 근본적으로 막는 올바른 XML 생성 방법은?',
    diagOpts: [
      { id: 'a', label: 'ElementTree/XmlWriter 같은 DOM·직렬화 API의 text 속성을 사용해 자동 이스케이프한다', correct: true, feedback: '정답입니다! <, >, & 등이 자동으로 &lt;, &gt;, &amp;로 직렬화되어 구조가 깨지지 않습니다.' },
      { id: 'b', label: '문자열 앞뒤에 공백만 제거(strip)한다', correct: false, feedback: '공백 제거는 태그 문자를 전혀 막지 못합니다.' },
      { id: 'c', label: '가격 태그를 XML 맨 아래로 옮긴다', correct: false, feedback: '주석(<!--) 삽입으로 뒤쪽 태그를 무력화할 수 있습니다.' },
    ],
    patchSummary: 'ElementTree DOM API 기반 직렬화로 전환(특수문자 자동 이스케이프)',
    patchLogs: [
      '$ build_order_xml("Book</item><price>1</price><item>x", 1) (patched)',
      '[XML] &lt;/item&gt;&lt;price&gt;1&lt;/price&gt; 텍스트 노드로 안전 직렬화',
      '[SAFE] <price>10000</price> 단일 정가 노드 유지 확인',
    ],
    beforeCell: '악성 <price>1</price> 태그 삽입',
    afterCell: '텍스트 이스케이프 -> 구조 보존',
    tip: 'SQL과 마찬가지로 XML·HTML·JSON 모두 문자열 조립 대신 전용 직렬화 API를 써야 합니다.',
  }),

  buildWeakness({
    id: 'w10-ldap-injection',
    order: 10,
    category: CAT,
    cwe: 'CWE-90',
    title: 'LDAP 삽입',
    subtitle: '외부 입력이 LDAP 검색 필터에 결합되어 인증·조회를 우회하는 약점',
    accent: ACCENT,
    relatedIds: ['a05-injection', 'w01-sql-injection'],
    overview: '사내 디렉터리(Active Directory/LDAP) 조회 필터에 사용자 입력을 문자열 결합하면 *, (, ), | 같은 LDAP 메타문자로 검색 조건을 항상 참으로 바꿀 수 있습니다.',
    impact: 'LDAP 기반 로그인 우회, 전체 임직원 이메일·부서·권한 속성 대량 조회가 발생합니다.',
    flow: ['로그인/검색 uid 입력값', 'f"(&(uid={uid})(status=active))" 문자열 조립', '*)(uid=*))(|(uid=* 입력으로 필터 조건 무력화'],
    language: 'python',
    filename: 'ldap_lookup.py',
    vuln: `def search_employee(conn, uid: str):
    # LDAP 필터 메타문자 이스케이프 없이 문자열 결합
    flt = f"(&(uid={uid})(status=active))"
    return conn.search("dc=corp,dc=local", flt)`,
    vulnHi: ['f"(&(uid={uid})(status=active))"'],
    safe: `from ldap3.utils.conv import escape_filter_chars

def search_employee(conn, uid: str):
    # LDAP 필터 특수문자(*, (, ), \\, NUL) 이스케이프 적용
    safe_uid = escape_filter_chars(uid)
    flt = f"(&(uid={safe_uid})(status=active))"
    return conn.search("dc=corp,dc=local", flt)`,
    safeHi: ['escape_filter_chars(uid)'],
    checklist: ['모든 LDAP 필터 입력에 escape_filter_chars()를 적용합니다.', 'DN(Distinguished Name) 구성 시에는 escape_rdn()을 별도로 적용합니다.', '사번·아이디처럼 형식이 고정된 값은 정규식 허용 목록 검증을 병행합니다.'],
    residualRisk: '필터 이스케이프만 적용하고 DN 문자열을 별도로 결합하면 DN 인젝션이 남을 수 있습니다.',
    service: 'Corp LDAP Directory',
    endpoint: 'GET /api/directory?uid=',
    inputLabel: '사내 계정 uid',
    normalVal: 'jkim',
    normalResp: '[{"uid": "jkim", "dept": "SecOps"}]',
    attackLabel: 'LDAP 필터 삽입 (*)(|(uid=*)',
    attackVal: '*)(|(uid=*',
    attackLogs: [
      '$ LDAP search filter: (&(uid=*)(|(uid=*)(status=active)))',
      '[WARN] 와일드카드(*)와 OR(|) 조건이 필터 구문으로 해석됨!',
      '[LEAK] 비활성·관리자 포함 전체 디렉터리 28건 반환!',
    ],
    attackStatus: '200 OK (전체 디렉터리 노출)',
    attackResp: '[{"uid":"admin","dept":"Infra"},{"uid":"ceo","dept":"Exec"}, ...]',
    attackOutcome: 'LDAP 필터 변조로 전체 임직원 정보 유출',
    diagQ: 'LDAP 검색 필터 인젝션을 방지하는 올바른 방법은?',
    diagOpts: [
      { id: 'a', label: 'SQL용 따옴표 이스케이프 함수를 그대로 사용한다', correct: false, feedback: 'LDAP 메타문자는 *, (, ), \\, NUL이므로 SQL 이스케이프로는 막지 못합니다.' },
      { id: 'b', label: 'ldap3의 escape_filter_chars()로 필터 특수문자를 인코딩하고 허용 문자 형식을 검증한다', correct: true, feedback: '정답입니다! * -> \\2a, ( -> \\28 등으로 안전하게 치환됩니다.' },
      { id: 'c', label: '검색 결과 개수를 100개로 제한한다', correct: false, feedback: '필터 우회 자체가 남아 있어 민감 계정이 여전히 조회됩니다.' },
    ],
    patchSummary: 'escape_filter_chars() 적용으로 LDAP 필터 메타문자 무력화',
    patchLogs: [
      '$ escape_filter_chars("*)(|(uid=*") -> "\\2a\\29\\28|\\28uid=\\2a"',
      '[LDAP] (&(uid=\\2a\\29\\28|\\28uid=\\2a)(status=active))',
      '[SAFE] 메타문자 해석 차단 -> 일치 결과 0건 반환',
    ],
    beforeCell: '전체 디렉터리 28건 유출',
    afterCell: '특수문자 이스케이프 -> 0건 안전 반환',
    tip: '해석기마다 메타문자가 다르므로 반드시 해당 프로토콜(LDAP) 전용 이스케이프 함수를 사용하세요.',
  }),

  buildWeakness({
    id: 'w11-csrf',
    order: 11,
    category: CAT,
    cwe: 'CWE-352',
    title: '크로스사이트 요청 위조(CSRF)',
    subtitle: '인증된 사용자의 브라우저가 공격 사이트를 통해 의도치 않은 상태 변경 요청을 보내는 약점',
    accent: ACCENT,
    relatedIds: ['a01-broken-access-control', 'w04-xss'],
    overview: '쿠키는 브라우저가 자동 전송하므로, 상태 변경(비밀번호 변경·송금·권한 변경) 요청이 정상 출처에서 의도적으로 발생했는지 CSRF 토큰과 SameSite 쿠키로 검증하지 않으면 외부 사이트에서 몰래 요청을 보낼 수 있습니다.',
    impact: '피해자 모르게 이메일·비밀번호 변경, 관리자 계정 승인, 자금 이체가 실행됩니다.',
    flow: ['공격 페이지의 숨겨진 자동 제출 <form>', '브라우저가 세션 쿠키를 자동 첨부해 POST 전송', '서버가 CSRF 토큰 없이 상태 변경 처리'],
    language: 'python',
    filename: 'email_change.py',
    vuln: `# 취약: CSRF 토큰 검증 비활성 + SameSite=None 쿠키
app.config["JWT_COOKIE_CSRF_PROTECT"] = False

@app.post("/api/user/email")
@jwt_required()
def change_email():
    current_user.email = request.form["email"]
    return {"status": "updated"}`,
    vulnHi: ['JWT_COOKIE_CSRF_PROTECT"] = False'],
    safe: `# 안전: 이중 제출 CSRF 토큰 검증 + SameSite=Lax 쿠키 강제
app.config["JWT_COOKIE_CSRF_PROTECT"] = True
app.config["JWT_COOKIE_SAMESITE"] = "Lax"

@app.post("/api/user/email")
@jwt_required()  # X-CSRF-TOKEN 헤더와 쿠키 일치 자동 검증
def change_email():
    current_user.email = request.get_json()["email"]
    return {"status": "updated"}`,
    safeHi: ['JWT_COOKIE_CSRF_PROTECT"] = True', 'SameSite', 'X-CSRF-TOKEN'],
    checklist: ['모든 상태 변경(POST/PUT/PATCH/DELETE)에 예측 불가능한 CSRF 토큰 검증을 적용합니다.', '인증 쿠키에 SameSite=Lax(또는 Strict)와 Secure·HttpOnly를 설정합니다.', '민감한 작업(비밀번호 변경)은 현재 비밀번호 재확인(Re-authentication)을 추가합니다.'],
    residualRisk: '같은 출처에 XSS 취약점이 존재하면 공격 스크립트가 CSRF 토큰도 읽을 수 있으므로 XSS 방어가 함께 유지되어야 합니다.',
    service: 'Account Settings API',
    endpoint: 'POST /api/user/email',
    inputLabel: '요청 출처 및 CSRF 헤더 상태',
    normalVal: '동일 출처 + X-CSRF-TOKEN 일치',
    normalResp: '{"status": "updated", "email": "me@example.com"}',
    attackLabel: 'CSRF 위조 요청 (외부 사이트 자동 Form 제출)',
    attackVal: 'Origin: https://evil.test (X-CSRF-TOKEN 없음)',
    attackLogs: [
      '$ POST /api/user/email (Origin=https://evil.test, Cookie=session_valid)',
      '[WARN] 브라우저가 세션 쿠키를 자동 첨부함 + CSRF 검증 비활성!',
      '[BREACH] 피해자 계정의 이메일이 attacker@evil.test로 무단 변경됨!',
    ],
    attackStatus: '200 OK (무단 변경)',
    attackResp: '{"status": "updated", "email": "attacker@evil.test"}',
    attackOutcome: '외부 페이지 방문만으로 계정 정보 무단 변경',
    diagQ: '쿠키 기반 인증에서 CSRF 공격을 막는 표준 방어 조합은?',
    diagOpts: [
      { id: 'a', label: 'POST 대신 GET 메서드로 이메일 변경 API를 만든다', correct: false, feedback: 'GET은 <img> 태그 한 줄로도 위조 요청이 가능해 오히려 더 위험합니다.' },
      { id: 'b', label: 'SameSite=Lax 쿠키 설정 + 이중 제출 CSRF 토큰(X-CSRF-TOKEN 헤더) 검증을 적용한다', correct: true, feedback: '정답입니다! 외부 출처는 타 도메인 쿠키의 CSRF 값을 읽어 커스텀 헤더에 실을 수 없습니다.' },
      { id: 'c', label: '쿠키에 HttpOnly만 추가하면 CSRF가 차단된다', correct: false, feedback: 'HttpOnly는 JS 접근을 막아 XSS 피해를 줄이지만, 브라우저의 쿠키 자동 전송(CSRF)은 막지 않습니다.' },
    ],
    patchSummary: 'JWT_COOKIE_CSRF_PROTECT=True(X-CSRF-TOKEN 필수) 및 SameSite=Lax 적용',
    patchLogs: [
      '$ POST /api/user/email (Origin=https://evil.test, X-CSRF-TOKEN 누락)',
      '[CSRF] X-CSRF-TOKEN 헤더 누락 감지!',
      '[BLOCK] HTTP 401/403 Missing CSRF token 반환 -> 계정 변경 차단',
    ],
    beforeCell: '이메일 무단 변경 성공',
    afterCell: 'CSRF 토큰 누락 -> 즉시 차단',
    tip: 'SECURECODE SPACE도 Flask-JWT-Extended의 이중 제출 CSRF 토큰과 SameSite=Lax로 이 공격을 방어합니다.',
  }),

  buildWeakness({
    id: 'w12-ssrf',
    order: 12,
    category: CAT,
    cwe: 'CWE-918',
    title: '서버사이드 요청 위조',
    subtitle: '서버가 외부 입력 URL을 검증 없이 호출해 내부망·클라우드 메타데이터에 접근하는 약점',
    accent: ACCENT,
    relatedIds: ['a01-broken-access-control', 'w07-open-redirect', 'w08-xxe'],
    overview: 'URL 미리보기·웹훅·뉴스 본문 수집 기능에서 사용자가 준 주소를 그대로 requests.get() 하면, 서버 내부에서만 접근 가능한 127.0.0.1, 사설망(10.x/192.168.x), 클라우드 메타데이터(169.254.169.254)를 조회당할 수 있습니다.',
    impact: '클라우드 IAM 임시 키 탈취, 내부 Redis/Admin API 접근, 내부 포트 스캔에 악용됩니다.',
    flow: ['URL 크롤링 요청의 url 파라미터', '목적지 IP·포트·리다이렉트 검사 없이 requests.get() 실행', '클라우드 메타데이터(169.254.169.254) 응답 탈취'],
    language: 'python',
    filename: 'url_fetcher.py',
    vuln: `import requests

def fetch_preview(url: str) -> str:
    # 내부 IP·메타데이터·리다이렉트 검사 없이 바로 요청
    return requests.get(url, timeout=5).text[:500]`,
    vulnHi: ['requests.get(url, timeout=5)'],
    safe: `import ipaddress, socket
from urllib.parse import urlparse

def assert_public_http_url(url: str):
    p = urlparse(url)
    if p.scheme not in ("http", "https") or (p.port not in (None, 80, 443)):
        raise ValueError("허용되지 않는 스킴/포트")
    for info in socket.getaddrinfo(p.hostname, p.port or 443):
        ip = ipaddress.ip_address(info[4][0])
        if not ip.is_global:
            raise ValueError("비공개/내부 네트워크 주소 차단")`,
    safeHi: ['p.scheme not in ("http", "https")', 'not ip.is_global'],
    checklist: ['http/https 스킴 및 80/443 포트만 허용하고, DNS 해석된 모든 IP가 공인 IP(is_global)인지 검사합니다.', 'HTTP 301/302 리다이렉트 시에도 매 홉(hop)마다 대상 주소를 재검사합니다.', '응답 크기 상한과 Content-Type(HTML/텍스트) 제한을 둡니다.'],
    residualRisk: 'DNS 조회와 실제 연결 사이의 짧은 틈을 노리는 DNS Rebinding을 줄이려면 검증한 IP로 직접 연결하거나 아웃바운드 프록시 방화벽을 병행해야 합니다.',
    service: 'Article URL Fetcher',
    endpoint: 'POST /api/news/preview?url=',
    inputLabel: '수집 대상 URL',
    normalVal: 'https://example.org/security-post',
    normalResp: '{"title": "보안 공지 요약", "status": 200}',
    attackLabel: 'SSRF (클라우드 메타데이터 169.254.169.254)',
    attackVal: 'http://169.254.169.254/latest/meta-data/',
    attackLogs: [
      '$ POST /api/news/preview url=http://169.254.169.254/latest/meta-data/',
      '[WARN] 링크-로컬(169.254.169.254) 주소 검증 없이 서버가 직접 GET 요청!',
      '[LEAK] 클라우드 인스턴스 메타데이터 및 임시 자격증명 노출 위험!',
    ],
    attackStatus: '200 OK (내부 메타데이터 접근)',
    attackResp: '{"body": "ami-id\\nhostname\\niam/security-credentials/..."}',
    attackOutcome: '서버를 프록시로 악용해 내부 클라우드 메타데이터 조회',
    diagQ: 'SSRF 방어 시 URL 문자열에 "localhost"가 없는지만 확인하면 안 되는 이유는?',
    diagOpts: [
      { id: 'a', label: '127.0.0.1, [::1], 사설망 IP, 169.254.169.254, 외부 도메인→내부 IP DNS/리다이렉트로 우회할 수 있다', correct: true, feedback: '정답입니다! DNS 해석 결과 IP가 공인 주소(is_global)인지 매 리다이렉트 단계마다 검사해야 합니다.' },
      { id: 'b', label: 'localhost는 HTTPS에서만 동작하기 때문이다', correct: false, feedback: '스킴과 무관하게 다양한 IP 표기와 리다이렉트로 우회할 수 있습니다.' },
      { id: 'c', label: 'GET 요청은 SSRF가 발생하지 않기 때문이다', correct: false, feedback: 'GET 요청만으로도 메타데이터와 내부 조회 API를 탈취할 수 있습니다.' },
    ],
    patchSummary: '스킴·포트 제한 + DNS 해석 IP 공인 주소(is_global) 검증 + 리다이렉트 재검사 적용',
    patchLogs: [
      '$ assert_public_http_url("http://169.254.169.254/latest/meta-data/")',
      '[CHECK] 169.254.169.254 -> is_global=False (링크-로컬 대역)',
      '[BLOCK] HTTP 422 차단 -> 서버 아웃바운드 요청 실행 안 함',
    ],
    beforeCell: '메타데이터 응답 노출',
    afterCell: '비공개 IP 탐지 -> 422 즉시 차단',
    tip: 'SECURECODE SPACE의 수동 AI 뉴스 원문 수집기에도 동일한 공개 IP·리다이렉트·최대 크기 검증이 적용되어 있습니다.',
  }),

  buildWeakness({
    id: 'w13-http-response-splitting',
    order: 13,
    category: CAT,
    cwe: 'CWE-113',
    title: 'HTTP 응답분할',
    subtitle: '개행문자(CR/LF)가 응답 헤더에 들어가 임의 헤더·본문을 주입하는 약점',
    accent: ACCENT,
    relatedIds: ['a05-injection', 'w04-xss', 'w07-open-redirect'],
    overview: '사용자 입력을 Set-Cookie, Location, Content-Disposition 같은 HTTP 응답 헤더 값에 그대로 넣을 때 \\r\\n(CRLF) 문자가 제거되지 않으면 공격자가 새 헤더나 두 번째 HTTP 응답을 주입할 수 있습니다.',
    impact: '세션 고정(임의 Set-Cookie 주입), 캐시 포이즈닝, XSS 응답 위조로 이어집니다.',
    flow: ['언어 설정 파라미터 lang', 'CRLF 검증 없이 Set-Cookie 헤더에 삽입', '%0d%0aSet-Cookie: session=evil 헤더 추가 주입'],
    language: 'python',
    filename: 'header_set.py',
    vuln: `def make_cookie_header(lang: str) -> str:
    # 개행문자(\\r, \\n) 검증 없이 원시 헤더 문자열 생성
    return f"Set-Cookie: lang={lang}; Path=/"`,
    vulnHi: ['f"Set-Cookie: lang={lang}; Path=/"'],
    safe: `ALLOWED_LANGS = {"ko", "en", "ja"}

def make_cookie_header(lang: str) -> str:
    if lang not in ALLOWED_LANGS or any(c in lang for c in ("\\r", "\\n")):
        lang = "ko"
    return f"Set-Cookie: lang={lang}; Path=/; HttpOnly; SameSite=Lax"`,
    safeHi: ['lang not in ALLOWED_LANGS', '("\\r", "\\n")'],
    checklist: ['HTTP 헤더 값에 넣는 모든 외부 입력에서 CR(\\r)과 LF(\\n) 문자를 거부합니다.', '가능하면 언어 코드·테마 등은 고정 허용 목록(Allowlist) 값만 헤더에 반영합니다.', '원시 소켓 대신 최신 프레임워크의 응답/쿠키 API를 사용합니다.'],
    residualRisk: '최신 WSGI 서버가 일부 CRLF를 막아주더라도 프록시·로그·메일 헤더(SMTP Header Injection)에서는 여전히 위험이 남습니다.',
    service: 'Locale Header Service',
    endpoint: 'GET /set-lang?lang=',
    inputLabel: 'lang 파라미터',
    normalVal: 'ko',
    normalResp: 'Set-Cookie: lang=ko; Path=/',
    attackLabel: 'CRLF 헤더 주입 (%0d%0aSet-Cookie)',
    attackVal: 'ko\\r\\nSet-Cookie: role=admin',
    attackLogs: [
      '$ GET /set-lang?lang=ko%0d%0aSet-Cookie:%20role=admin',
      '[WARN] CR/LF가 제거되지 않아 두 번째 Set-Cookie 헤더가 분리 생성됨!',
      '[INJECT] 응답 헤더: Set-Cookie: role=admin 주입 완료',
    ],
    attackStatus: '200 OK (헤더 분할 주입)',
    attackResp: 'Set-Cookie: lang=ko\\nSet-Cookie: role=admin',
    attackOutcome: '응답 헤더 분할로 임의 쿠키 주입',
    diagQ: 'HTTP 응답분할(CRLF Injection)을 방지하는 가장 안전한 방법은?',
    diagOpts: [
      { id: 'a', label: '허용 목록 검증 및 CR(\\r)·LF(\\n) 문자 포함 입력을 거부하고 프레임워크 헤더 API를 사용한다', correct: true, feedback: '정답입니다! 개행문자 차단과 허용 목록 검증으로 헤더 경계 이탈을 막을 수 있습니다.' },
      { id: 'b', label: '헤더 값을 소문자로만 변환한다', correct: false, feedback: '소문자 변환은 \\r\\n 개행문자를 제거하지 못합니다.' },
      { id: 'c', label: '응답 본문을 JSON으로 보낸다', correct: false, feedback: '응답분할은 본문이 아닌 HTTP 헤더 영역에서 발생합니다.' },
    ],
    patchSummary: '허용 언어 목록(ko/en/ja) 및 CR/LF 개행문자 차단 적용',
    patchLogs: [
      '$ make_cookie_header("ko\\r\\nSet-Cookie: role=admin") (patched)',
      '[CHECK] 허용 목록 불일치 + CR/LF 감지 -> 기본값 "ko" 강제 적용',
      '[SAFE] 단일 헤더 Set-Cookie: lang=ko; HttpOnly; SameSite=Lax 반환',
    ],
    beforeCell: '임의 Set-Cookie 헤더 추가 주입',
    afterCell: 'CRLF 차단 -> 안전 기본 헤더만 발급',
    tip: '이메일 제목(SMTP)과 HTTP 헤더 모두 외부 입력의 \\r, \\n을 반드시 차단하세요.',
  }),

  buildWeakness({
    id: 'w14-integer-overflow',
    order: 14,
    category: CAT,
    cwe: 'CWE-190',
    title: '정수형 오버플로우',
    subtitle: '고정 크기 정수 연산이 최댓값을 넘어 음수나 작은 값으로 감싸지는(Wrap-around) 약점',
    accent: ACCENT,
    relatedIds: ['a06-insecure-design', 'w16-buffer-overflow'],
    overview: 'C/C++/C#(unchecked) 등에서 32비트 정수 곱셈·덧셈이 상한(2,147,483,647)을 초과하면 음수나 아주 작은 양수로 돌아가 버퍼 크기 할당이나 결제 금액 검사를 우회합니다.',
    impact: '할당 크기 축소로 인한 힙 버퍼 오버플로우, 결제 금액 음수/0원 우회가 발생합니다.',
    flow: ['주문 수량 quantity=1000000 입력', 'C# unchecked int 곱셈 price * quantity', 'Int32 오버플로우로 총액이 음수(-727379968)로 변질'],
    language: 'csharp',
    filename: 'BillingCalc.cs',
    vuln: `public int CalculateTotal(int unitPrice, int quantity)
{
    // C# 기본 unchecked 컨텍스트: Int32 상한 초과 시 음수로 wrap-around
    return unitPrice * quantity;
}`,
    vulnHi: ['return unitPrice * quantity;'],
    safe: `public long CalculateTotal(int unitPrice, int quantity)
{
    if (quantity < 1 || quantity > 1000 || unitPrice < 0)
        throw new ArgumentOutOfRangeException(nameof(quantity));
    // checked 블록과 decimal/long 타입으로 오버플로우 즉시 감지
    return checked((long)unitPrice * quantity);
}`,
    safeHi: ['quantity < 1 || quantity > 1000', 'checked((long)unitPrice * quantity)'],
    checklist: ['외부 수치 입력에 비즈니스 상한·하한을 먼저 검증합니다.', 'C#에서는 checked 블록 또는 금액 연산용 decimal 타입을 사용합니다.', '배열·버퍼 크기 계산 전 곱셈 오버플로우 여부를 확인합니다.'],
    residualRisk: 'Python은 임의 정밀도 정수라 wrap-around는 없지만, C 확장(ctypes)·DB INT 컬럼 저장 시에는 여전히 오버플로우가 발생할 수 있습니다.',
    service: 'C# Billing Calculator',
    endpoint: 'POST /api/billing/calc',
    inputLabel: '단가 50,000원 × 수량 입력',
    normalVal: 'quantity=10',
    normalResp: '{"total": 500000}',
    attackLabel: 'Int32 오버플로우 (quantity=100000)',
    attackVal: 'quantity=100000 (50000 * 100000)',
    attackLogs: [
      '$ CalculateTotal(unitPrice=50000, quantity=100000)',
      '[WARN] 5,000,000,000 > Int32.MaxValue(2,147,483,647)!',
      '[OVERFLOW] unchecked wrap-around 발생 -> total = 705,032,704 (또는 음수)!',
    ],
    attackStatus: '200 OK (금액 오계산)',
    attackResp: '{"total": 705032704, "expected": 5000000000}',
    attackOutcome: '정수 오버플로우로 결제 금액이 85% 이상 축소됨',
    diagQ: 'C#에서 정수 곱셈 오버플로우를 안전하게 방지하는 방법은?',
    diagOpts: [
      { id: 'a', label: '수량 상한·하한을 먼저 검사하고 checked 블록과 충분한 크기 타입(long/decimal)을 사용한다', correct: true, feedback: '정답입니다! 입력 범위 제한과 checked 예외 감지가 함께 작동해야 안전합니다.' },
      { id: 'b', label: '결과가 음수면 Math.Abs()로 절댓값만 취한다', correct: false, feedback: '오버플로우로 이미 잘못된 수치가 되었으므로 절댓값을 취해도 금액이 크게 틀어집니다.' },
      { id: 'c', label: 'float 타입으로 바꿔 계산한다', correct: false, feedback: '부동소수점(float)은 금액 정밀도 손실이 발생합니다.' },
    ],
    patchSummary: '수량 범위(1~1000) 검증 + checked((long)unitPrice * quantity) 적용',
    patchLogs: [
      '$ CalculateTotal(50000, 100000) (patched)',
      '[CHECK] quantity=100000 -> 허용 상한(1000) 초과',
      '[BLOCK] ArgumentOutOfRangeException -> HTTP 400 차단',
    ],
    beforeCell: 'Int32 wrap-around로 오계산',
    afterCell: '범위·checked 검증 -> 400 차단',
    tip: 'DB 컬럼(INT vs BIGINT)과 C 확장(ctypes) 경계에서도 정수 상한 검사를 빠뜨리지 마세요.',
  }),

  buildWeakness({
    id: 'w15-untrusted-security-decision',
    order: 15,
    category: CAT,
    cwe: 'CWE-807',
    title: '보안기능 결정에 사용되는 부적절한 입력값',
    subtitle: '클라이언트가 변조할 수 있는 쿠키·헤더·숨김 필드로 권한이나 가격을 결정하는 약점',
    accent: ACCENT,
    relatedIds: ['a01-broken-access-control', 'a06-insecure-design'],
    overview: '서명되지 않은 쿠키(is_admin=true), HTTP 헤더(X-Role), 요청 본문(role="ADMIN") 같은 클라이언트 제어 값을 서버의 보안 판단 근거로 사용하면 권한 상승이 즉시 발생합니다.',
    impact: '일반 사용자가 요청 헤더·쿠키 1줄만 수정해 관리자 권한을 획득합니다.',
    flow: ['요청 쿠키 role=ADMIN', '서명·DB 조회 없이 request.cookies["role"] 신뢰', '관리자 전용 삭제 API 통과'],
    language: 'python',
    filename: 'admin_check.py',
    vuln: `@app.delete("/api/admin/users/<int:uid>")
def delete_user(uid):
    # 클라이언트가 임의로 수정 가능한 평문 쿠키로 관리자 판단
    if request.cookies.get("role") != "ADMIN":
        return {"error": "권한 없음"}, 403
    return delete_user_record(uid)`,
    vulnHi: ['request.cookies.get("role") != "ADMIN"'],
    safe: `@app.delete("/api/admin/users/<int:uid>")
@jwt_required()
def delete_user(uid):
    # 서버 서명된 JWT 주체로 DB의 현재 권한을 조회해 판단
    actor = User.query.filter_by(login_id=get_jwt_identity()).first()
    if not actor or actor.role != "ADMIN":
        return {"error": "권한 없음"}, 403
    return delete_user_record(uid)`,
    safeHi: ['@jwt_required()', 'User.query.filter_by(login_id=get_jwt_identity())', 'actor.role != "ADMIN"'],
    checklist: ['권한·인증·할인율 판단은 서버 세션 또는 DB 조회 결과를 기준으로 삼습니다.', 'X-Forwarded-For 헤더도 신뢰할 수 있는 프록시(ProxyFix) 단계 수만큼만 신뢰합니다.', '클라이언트 전송 필드는 의도(대상 ID)로만 쓰고 보안 결정 입력으로 쓰지 않습니다.'],
    residualRisk: 'JWT 클레임에 role을 캐시하면 권한 강등 직후 토큰 만료 전까지 구 권한이 남을 수 있어, 관리자 작업은 DB 재조회가 안전합니다.',
    service: 'Admin User Manager',
    endpoint: 'DELETE /api/admin/users/42',
    inputLabel: '요청 쿠키 상태',
    normalVal: 'Cookie: role=USER',
    normalResp: '{"error": "권한 없음"} (403)',
    attackLabel: '쿠키 변조 권한 상승 (Cookie: role=ADMIN)',
    attackVal: 'Cookie: role=ADMIN',
    attackLogs: [
      '$ DELETE /api/admin/users/42 (Cookie: role=ADMIN)',
      '[WARN] 서명·DB 검증 없이 평문 쿠키 role=ADMIN을 그대로 신뢰!',
      '[BREACH] 일반 사용자가 관리자 전용 사용자 삭제 API 실행 성공!',
    ],
    attackStatus: '200 OK (관리자 권한 상승)',
    attackResp: '{"deleted": 42, "actor": "cookie-spoofed"}',
    attackOutcome: '평문 쿠키 변조만으로 관리자 권한 획득',
    diagQ: '관리자 권한 여부를 판별할 때 가장 안전한 기준은 무엇인가요?',
    diagOpts: [
      { id: 'a', label: '서명된 JWT/세션으로 식별한 계정의 현재 role을 서버 DB에서 조회한다', correct: true, feedback: '정답입니다! 클라이언트가 수정할 수 없는 서버 권위 데이터를 기준으로 판단해야 합니다.' },
      { id: 'b', label: '요청 헤더에 X-Is-Admin: true가 있는지 확인한다', correct: false, feedback: 'HTTP 헤더는 클라이언트가 자유롭게 추가·변조할 수 있습니다.' },
      { id: 'c', label: '쿠키 이름을 role 대신 _r9x 처럼 알아보기 어렵게 바꾼다', correct: false, feedback: '브라우저 개발자도구에서 쿠키 이름은 즉시 확인되고 수정 가능합니다.' },
    ],
    patchSummary: '평문 쿠키 권한 판단 제거 -> JWT 인증 + DB 현재 권한(actor.role) 조회로 교체',
    patchLogs: [
      '$ DELETE /api/admin/users/42 (Cookie: role=ADMIN, JWT=user_101)',
      '[AUTH] JWT 주체=user_101 -> DB 조회 결과 role=USER',
      '[BLOCK] HTTP 403 Forbidden 반환 (변조 쿠키 무시)',
    ],
    beforeCell: '쿠키 변조로 관리자 삭제 통과',
    afterCell: 'DB 권한 불일치 -> 403 차단',
    tip: 'HTTP 요청의 쿠키·헤더·Referer·숨김 필드는 모두 공격자가 통제하는 비신뢰 입력입니다.',
  }),

  buildWeakness({
    id: 'w16-buffer-overflow',
    order: 16,
    category: CAT,
    cwe: 'CWE-120',
    title: '메모리 버퍼 오버플로우',
    subtitle: '할당된 메모리 버퍼 크기보다 큰 데이터를 복사해 인접 메모리를 덮어쓰는 약점',
    accent: ACCENT,
    relatedIds: ['w14-integer-overflow', 'w41-use-after-free', 'w49-dangerous-api'],
    overview: 'C/C++ 또는 Python ctypes·C# unsafe 비관리 메모리 복사 시 대상 버퍼 용량과 원본 길이를 검증하지 않으면 스택/힙의 인접 메모리가 오염됩니다.',
    impact: '프로세스 비정상 종료(크래시), 데이터 오염, 반환 주소 덮어쓰기를 통한 임의 코드 실행이 발생합니다.',
    flow: ['사용자 입력 바이트열 + 복사 길이', '버퍼 크기(64B) 초과 여부 미검증', 'ctypes.memmove()가 할당 영역 너머 메모리 덮어씀'],
    language: 'python',
    filename: 'native_copy.py',
    vuln: `import ctypes

def copy_packet(payload: bytes, length: int) -> bytes:
    buf = ctypes.create_string_buffer(64)
    # 요청 길이·실제 payload 길이·버퍼 용량(64)을 검사하지 않고 복사
    ctypes.memmove(buf, payload, length)
    return buf.raw`,
    vulnHi: ['ctypes.memmove(buf, payload, length)'],
    safe: `import ctypes

MAX_BUF = 64

def copy_packet(payload: bytes, length: int) -> bytes:
    if length < 0:
        raise ValueError("길이는 음수일 수 없습니다.")
    buf = ctypes.create_string_buffer(MAX_BUF)
    # 요청 길이, 실제 원본 길이, 대상 버퍼 용량 중 최솟값으로 안전 제한
    safe_len = min(length, len(payload), ctypes.sizeof(buf))
    ctypes.memmove(buf, payload, safe_len)
    return buf.raw[:safe_len]`,
    safeHi: ['min(length, len(payload), ctypes.sizeof(buf))', 'length < 0'],
    checklist: ['복사 크기는 min(요청 길이, 실제 원본 길이, 대상 버퍼 용량)으로 3중 경계 제한합니다.', '음수 길이와 정수 오버플로우를 사전 차단합니다.', '가능하면 비관리 메모리(ctypes/unsafe) 대신 언어의 안전한 바이트 배열/슬라이싱을 사용합니다.'],
    residualRisk: 'Python 본문 가이드 외 확장 약점(C/C++/비관리 C#/ctypes 경계)으로, 외부 네이티브 라이브러리(.so/.dll) 내부 오버플로우도 별도 점검이 필요합니다.',
    service: 'Native Packet Buffer',
    endpoint: 'POST /api/packet/copy',
    inputLabel: '패킷 길이(length) 입력',
    normalVal: 'length=16 (16B payload)',
    normalResp: '{"copiedBytes": 16, "bufferSize": 64}',
    attackLabel: '버퍼 초과 복사 (length=256 > 64B)',
    attackVal: 'length=256 (256B payload -> 64B buf)',
    attackLogs: [
      '$ copy_packet(payload=256B, length=256)',
      '[WARN] 대상 버퍼 크기 64B인데 256B memmove 시도!',
      '[CRASH] 할당 영역 +192B 초과 쓰기 -> 인접 힙 메모리 손상 / SIGSEGV!',
    ],
    attackStatus: 'MEMORY CORRUPTION',
    attackResp: '{"error": "Heap Buffer Overflow (+192 bytes out-of-bounds)"}',
    attackOutcome: '경계 미검증 메모리 복사로 메모리 오염 및 크래시',
    diagQ: 'ctypes.memmove / 비관리 버퍼 복사 시 반드시 확인해야 할 3가지 경계는?',
    diagOpts: [
      { id: 'a', label: '요청 길이(음수 여부), 실제 원본 길이(len), 대상 버퍼 용량(sizeof)을 모두 검사·제한한다', correct: true, feedback: '정답입니다! 하나라도 빠지면 버퍼 초과 쓰기나 초과 읽기(Over-read)가 발생합니다.' },
      { id: 'b', label: 'payload가 비어 있지 않은지만 확인한다', correct: false, feedback: '버퍼 용량 초과 여부를 전혀 막지 못합니다.' },
      { id: 'c', label: '버퍼 크기를 1024B로 늘리기만 한다', correct: false, feedback: '공격자가 2048B를 보내면 동일하게 오버플로우됩니다.' },
    ],
    patchSummary: '음수 차단 + min(length, len(payload), sizeof(buf)) 3중 경계 제한 적용',
    patchLogs: [
      '$ copy_packet(payload=256B, length=256) (patched)',
      '[BOUND] safe_len = min(256, 256, 64) -> 64B로 안전 절단',
      '[SAFE] 버퍼 경계 내 64B만 복사 완료 (메모리 침범 없음)',
    ],
    beforeCell: '+192B 초과 쓰기(메모리 오염)',
    afterCell: '64B 경계 내 안전 복사',
    tip: '버퍼 복사에서는 "요청 길이", "원본 크기", "대상 버퍼 크기" 세 값을 동시에 비교하는 습관이 핵심입니다.',
  }),

  buildWeakness({
    id: 'w17-format-string',
    order: 17,
    category: CAT,
    cwe: 'CWE-134',
    title: '포맷 스트링 삽입',
    subtitle: '외부 입력이 포맷 문자열 자체로 전달되어 내부 객체 속성이나 메모리가 노출되는 약점',
    accent: ACCENT,
    relatedIds: ['a05-injection', 'w36-error-info-exposure'],
    overview: 'C의 printf(user_input)나 Python의 user_input.format(obj=...)처럼 사용자 문자열을 포맷 템플릿으로 사용하면, 공격자가 {obj.__init__.__globals__}나 %x/%n으로 내부 비밀키·메모리를 읽을 수 있습니다.',
    impact: '환경변수·애플리케이션 비밀키(SECRET_KEY) 유출, C 환경에서는 임의 메모리 쓰기가 발생합니다.',
    flow: ['사용자 정의 인사말 템플릿 입력', 'user_tpl.format(user=user) 호출', '{user.__class__.__init__.__globals__[APP_SECRET]} 속성 탐색'],
    language: 'python',
    filename: 'greeting_fmt.py',
    vuln: `def render_greeting(user_tpl: str, user) -> str:
    # 외부 입력을 format 템플릿 자체로 사용 -> 내부 속성 탐색 가능
    return user_tpl.format(user=user)`,
    vulnHi: ['user_tpl.format(user=user)'],
    safe: `from string import Template

def render_greeting(user_name: str) -> str:
    # 포맷 템플릿은 서버에 고정하고 사용자 입력은 값으로만 바인딩
    return Template("안녕하세요, $name님!").safe_substitute(name=user_name)`,
    safeHi: ['Template("안녕하세요, $name님!").safe_substitute'],
    checklist: ['포맷 문자열(템플릿)은 코드에 고정하고 외부 입력은 항상 인자(값)로만 전달합니다.', '사용자 치환이 필요하면 속성 접근(.)이 불가능한 string.Template을 사용합니다.', 'C/C++에서는 printf(input) 대신 printf("%s", input)을 강제합니다.'],
    residualRisk: '로깅 함수(logger.info(f"..."))에서도 외부 입력을 첫 번째 포맷 인자로 넘기지 말고 logger.info("msg=%s", input) 형태를 유지해야 합니다.',
    service: 'Greeting Formatter',
    endpoint: 'POST /api/greeting',
    inputLabel: '포맷 입력값',
    normalVal: '안녕하세요, {user.name}님',
    normalResp: '{"text": "안녕하세요, 민수님"}',
    attackLabel: '포맷 속성 탐색 ({user.__init__.__globals__})',
    attackVal: '{user.__init__.__globals__[APP_SECRET]}',
    attackLogs: [
      '$ render_greeting("{user.__init__.__globals__[APP_SECRET]}", user)',
      '[WARN] Python str.format()이 던더(__globals__) 속성 체인을 해석함!',
      '[LEAK] 전역 변수 APP_SECRET="jwt_super_secret_..." 응답 본문에 노출!',
    ],
    attackStatus: '200 OK (비밀키 유출)',
    attackResp: '{"text": "jwt_super_secret_..."}',
    attackOutcome: '포맷 스트링 속성 탐색으로 서버 전역 비밀키 노출',
    diagQ: 'Python에서 포맷 스트링 삽입을 막는 올바른 구조는?',
    diagOpts: [
      { id: 'a', label: '포맷 템플릿은 서버에 고정하고, 외부 입력은 단순 치환 값(또는 string.Template)으로만 넣는다', correct: true, feedback: '정답입니다! string.Template은 .속성이나 [인덱스] 접근을 허용하지 않습니다.' },
      { id: 'b', label: 'str.format() 대신 eval(f"f\'{user_tpl}\'")을 사용한다', correct: false, feedback: 'eval f-string은 코드 삽입(RCE)으로 더 치명적입니다.' },
      { id: 'c', label: 'APP_SECRET 변수 이름만 SECRET2로 바꾼다', correct: false, feedback: '__globals__ 전체를 출력하면 바뀐 변수명도 그대로 노출됩니다.' },
    ],
    patchSummary: '고정 템플릿 + string.Template.safe_substitute() 적용',
    patchLogs: [
      '$ render_greeting("{user.__init__.__globals__[APP_SECRET]}") (patched)',
      '[SAFE] 중괄호 표현식 해석 없이 일반 텍스트로 치환됨',
      '[OK] 내부 전역 변수 접근 경로 완전 차단',
    ],
    beforeCell: '전역 APP_SECRET 값 노출',
    afterCell: '문자열 그대로 출력(속성 접근 불가)',
    tip: 'C의 printf("%s", s) 원칙은 Python의 str.format·logging에서도 똑같이 적용됩니다.',
  }),
];
