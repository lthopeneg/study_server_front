import { buildTopic } from './builder';
import type { LearningTopic } from './types';

export const owaspTopics: LearningTopic[] = [
  buildTopic({
    id: 'a01-broken-access-control',
    track: 'owasp',
    order: 1,
    code: 'A01',
    category: 'OWASP Top 10:2025',
    cwe: 'CWE-284 / CWE-639',
    title: 'A01 접근 통제 실패',
    subtitle: 'Broken Access Control · 권한·소유권 검증 누락으로 타인 자원 접근',
    accent: '#dc2626',
    relatedIds: ['w18-missing-authentication', 'w19-improper-authorization', 'w03-path-traversal', 'w11-csrf'],
    overview: '인증된 사용자라도 허용된 역할과 소유 범위를 벗어난 API·데이터에 접근하지 못하도록 서버에서 매 요청마다 권한을 검증해야 합니다. URL 파라미터의 객체 ID만 바꿔 타인의 주문서나 관리자 기능을 호출하는 IDOR(부적절한 객체 참조)가 대표적입니다.',
    impact: '타인의 개인정보·결제 내역 유출, 계정 탈취, 일반 사용자의 관리자 기능 무단 실행으로 이어질 수 있습니다.',
    flow: {
      source: '요청 경로의 order_id=1042 파라미터',
      failure: '로그인 여부만 확인하고 현재 사용자 소유 여부 미검증',
      sink: '타인 소유 주문 레코드를 그대로 JSON 응답',
    },
    language: 'python',
    filename: 'orders_api.py',
    vulnerableCode: `@app.get("/api/orders/<int:order_id>")
@jwt_required()
def get_order(order_id):
    # 로그인만 확인하고 소유자(user_id) 일치 여부를 검사하지 않음
    order = Order.query.filter_by(id=order_id).first_or_404()
    return jsonify(order.to_dict())`,
    vulnerableHighlight: ['filter_by(id=order_id)', '소유자(user_id) 일치 여부를 검사하지 않음'],
    secureCode: `@app.get("/api/orders/<int:order_id>")
@jwt_required()
def get_order(order_id):
    current_user_id = get_jwt_identity()
    # 요청자 ID와 주문 소유자를 쿼리 조건에 함께 강제
    order = Order.query.filter_by(id=order_id, user_id=current_user_id).first()
    if order is None:
        return jsonify({"error": "접근 권한이 없습니다."}), 403
    return jsonify(order.to_dict())`,
    secureHighlight: ['user_id=current_user_id', '403'],
    checklist: [
      '모든 데이터 조회·수정·삭제 API에서 서버 세션/토큰 기준 소유권·역할을 검증합니다.',
      '기본 거부(Deny by Default) 정책을 적용하고 공개 엔드포인트만 명시적으로 허용합니다.',
      '프론트엔드 메뉴 숨김이나 비활성화 버튼은 접근 통제 수단이 아니므로 서버 검증을 필수로 둡니다.',
    ],
    residualRisk: '개별 API에 소유권 검사를 넣더라도 일괄 조회·관리자 위임·파일 다운로드 경로에서 누락될 수 있으므로 권한 매트릭스 기반 자동화 테스트가 함께 필요합니다.',
    serviceName: 'Order Portal API',
    endpoint: 'GET /api/orders/{order_id}',
    inputLabel: '조회할 주문 번호 (현재 로그인: user_101)',
    normalPreset: {
      label: '정상 요청 (내 주문 #1001)',
      payload: '1001',
      command: 'curl -H "Cookie: session=user_101" http://lab.local/api/orders/1001',
      logs: [
        '$ GET /api/orders/1001 (actor=user_101)',
        '[AUTH] JWT 쿠키 검증 성공 -> user_101',
        '[DB] SELECT * FROM orders WHERE id = 1001',
        '[RES] HTTP 200 OK (owner=user_101, 정상 본인 데이터 반환)',
      ],
      responseStatus: '200 OK',
      responseBody: '{"orderId": 1001, "owner": "user_101", "item": "보안 입문서", "amount": 24000}',
      outcome: '본인 주문 정상 조회',
    },
    attackPreset: {
      label: '공격 재현 (타인 주문 #1042 IDOR)',
      payload: '1042',
      command: 'curl -H "Cookie: session=user_101" http://lab.local/api/orders/1042',
      logs: [
        '$ GET /api/orders/1042 (actor=user_101)',
        '[AUTH] JWT 쿠키 검증 성공 -> user_101',
        '[WARN] 소유자 검증 생략! WHERE id = 1042 단독 조회 실행',
        '[LEAK] 타인(user_209)의 주소·결제 정보 포함 200 OK 응답 반환',
      ],
      responseStatus: '200 OK (타인 정보 유출)',
      responseBody: '{"orderId": 1042, "owner": "user_209", "address": "서울시 강남구 ...", "amount": 185000}',
      outcome: '인가 검증 누락으로 타인 주문 정보 노출',
    },
    step1SummaryRows: [
      ['인증 상태', 'user_101 정상 로그인', '인증(Authentication)은 통과함'],
      ['조회 대상', 'order_id=1042 (소유자 user_209)', '숫자 1개만 변경해 타인 리소스 지정'],
      ['취약 결과', 'HTTP 200으로 타인 주문 반환', '인가(Authorization) 검증 부재'],
    ],
    step1Interpretation: [
      '@jwt_required()는 로그인 여부만 확인할 뿐, 해당 주문을 볼 권한이 있는지까지는 검사하지 않습니다.',
      '순차적 정수 ID는 공격자가 1001→1042처럼 쉽게 열거할 수 있어 소유자 조건 누락 시 대량 유출로 이어집니다.',
    ],
    diagQuestion: '위 orders_api.py에서 IDOR 접근 통제 실패를 가장 안전하게 차단하는 방법은 무엇인가요?',
    diagOptions: [
      { id: 'a', label: '주문 번호를 UUID로만 바꾸고 소유자 검사는 생략한다', correct: false, feedback: 'UUID는 추측을 어렵게 할 뿐, 링크나 로그로 ID가 노출되면 여전히 타인이 접근할 수 있습니다.' },
      { id: 'b', label: '서버의 토큰 사용자(get_jwt_identity)와 주문의 user_id 일치 여부를 DB 조회 조건에서 강제한다', correct: true, feedback: '정답입니다! 서버가 신뢰할 수 있는 세션/토큰 주체와 리소스 소유자를 항상 비교해야 합니다.' },
      { id: 'c', label: '클라이언트가 보낸 request.args["user_id"]로 필터링한다', correct: false, feedback: '요청 파라미터의 user_id도 공격자가 임의로 변조할 수 있으므로 신뢰하면 안 됩니다.' },
    ],
    diagInterpretation: [
      '접근 통제 판단의 주체는 반드시 서버가 검증한 세션·JWT 클레임에서 가져와야 합니다.',
    ],
    patchCommand: 'curl -H "Cookie: session=user_101" http://lab.local/api/orders/1042  # AFTER 패치 검증',
    patchSummary: 'DB 조회 시 user_id=get_jwt_identity() 조건을 강제하고 불일치 시 403 반환',
    patchLogs: [
      '$ GET /api/orders/1042 (actor=user_101)',
      '[AUTH] JWT 쿠키 검증 성공 -> user_101',
      '[DB] SELECT * FROM orders WHERE id = 1042 AND user_id = "user_101"',
      '[BLOCK] 소유권 불일치 -> HTTP 403 Forbidden 반환 (타인 데이터 미노출)',
    ],
    comparisonRows: [
      ['타인 주문 #1042 요청', 'HTTP 200 + 개인정보 노출', 'HTTP 403 차단'],
      ['소유권 기준', '없음 (order_id만 조회)', 'JWT 주체 == order.user_id 강제'],
      ['본인 주문 #1001 요청', 'HTTP 200 정상 응답', 'HTTP 200 정상 유지'],
    ],
    patchInterpretation: [
      '타인 리소스 접근을 차단하면서도 본인 정상 조회 기능은 그대로 유지되는지 양쪽을 함께 확인해야 합니다.',
    ],
  }),

  buildTopic({
    id: 'a02-security-misconfiguration',
    track: 'owasp',
    order: 2,
    code: 'A02',
    category: 'OWASP Top 10:2025',
    cwe: 'CWE-16 / CWE-209',
    title: 'A02 보안 설정 오류',
    subtitle: 'Security Misconfiguration · 디버그 모드·과도한 CORS·기본 계정 노출',
    accent: '#ea580c',
    relatedIds: ['w36-error-info-exposure', 'w45-leftover-debug-code', 'w20-incorrect-permission'],
    overview: '애플리케이션 로직이 안전하더라도 운영 환경에 디버그 모드가 켜져 있거나, 와일드카드 CORS + 자격증명 허용, 보안 헤더 누락, 불필요한 관리자 포트 노출이 있으면 공격 표면이 급격히 넓어집니다.',
    impact: '스택 트레이스·환경변수 유출, 교차 출처 인증 탈취, 클릭재킹, 미보호 관리 콘솔 장악으로 이어질 수 있습니다.',
    flow: {
      source: '운영 서버의 오류 유발 요청 또는 외부 출처 XHR 요청',
      failure: 'debug=True 및 CORS("*") + credentials=True 기본 설정 방치',
      sink: '대화형 디버거·내부 경로·인증 응답이 외부에 그대로 노출',
    },
    language: 'python',
    filename: 'app_config.py',
    vulnerableCode: `CORS(app, resources={r"/api/*": {"origins": "*"}}, supports_credentials=True)

if __name__ == "__main__":
    # 운영 컨테이너에서도 debug=True로 실행
    app.run(host="0.0.0.0", port=5000, debug=True)`,
    vulnerableHighlight: ['"origins": "*"', 'supports_credentials=True', 'debug=True'],
    secureCode: `ALLOWED_ORIGINS = ["https://scspace.example.com"]
CORS(app, resources={r"/api/*": {"origins": ALLOWED_ORIGINS}}, supports_credentials=True)

@app.after_request
def add_security_headers(resp):
    resp.headers["X-Content-Type-Options"] = "nosniff"
    resp.headers["X-Frame-Options"] = "DENY"
    return resp
# 운영 실행: gunicorn --workers 1 --threads 2 app:app`,
    secureHighlight: ['ALLOWED_ORIGINS', 'X-Content-Type-Options', 'X-Frame-Options', 'gunicorn'],
    checklist: [
      '운영 환경에서는 Flask debug 서버를 비활성화하고 Gunicorn/WSGI 서버로 실행합니다.',
      'CORS supports_credentials=True 사용 시 와일드카드(*) 대신 공식 도메인 목록만 명시합니다.',
      'CSP, HSTS, X-Frame-Options, X-Content-Type-Options 보안 헤더와 최소 노출 포트를 배포 파이프라인에서 자동 검증합니다.',
    ],
    residualRisk: '앱 설정을 강화해도 클라우드 방화벽(Security Group), 리버스 프록시, 컨테이너 볼륨 권한이 느슨하면 별도 경로로 노출될 수 있으므로 주기적 운영 점검이 필요합니다.',
    serviceName: 'Gateway Config Probe',
    endpoint: 'GET /api/profile (Origin: https://evil.test)',
    inputLabel: '점검 요청 선택',
    normalPreset: {
      label: '공식 출처 정상 요청',
      payload: 'Origin: https://scspace.example.com',
      command: 'curl -i -H "Origin: https://scspace.example.com" http://lab.local/api/profile',
      logs: [
        '$ GET /api/profile (Origin=https://scspace.example.com)',
        '[OK] 공식 출처 요청 처리 완료 -> HTTP 200',
      ],
      responseStatus: '200 OK',
      responseBody: 'Access-Control-Allow-Origin: https://scspace.example.com\n{"user": "admin"}',
      outcome: '공식 프론트엔드 정상 통신',
    },
    attackPreset: {
      label: '공격 재현 (비인가 출처 + 예외 스택 노출)',
      payload: 'Origin: https://evil.test & ?id=invalid',
      command: 'curl -i -H "Origin: https://evil.test" "http://lab.local/api/profile?id=invalid"',
      logs: [
        '$ GET /api/profile?id=invalid (Origin=https://evil.test)',
        '[WARN] CORS origins="*" 허용 -> 비인가 도메인 응답 접근 가능',
        '[LEAK] debug=True 활성화 -> Werkzeug Traceback & 파일 경로 노출',
        '[LEAK] X-Frame-Options / CSP 헤더 누락',
      ],
      responseStatus: '500 Internal Error (스택 트레이스 노출)',
      responseBody: 'Traceback: /app/routes/user.py line 42 ... DB_HOST=10.0.1.15',
      outcome: '내부 코드 구조·환경 정보 및 교차 출처 정책 취약점 노출',
    },
    step1SummaryRows: [
      ['디버그 모드', 'debug=True 활성', '예외 발생 시 내부 경로·변수 정보 노출'],
      ['CORS 정책', 'origins="*" + credentials', '비인가 출처 차단 미흡'],
      ['보안 헤더', 'X-Frame-Options / nosniff 누락', '클릭재킹·MIME 스니핑 완화 부재'],
    ],
    step1Interpretation: [
      '개발 편의용 설정(debug=True, CORS 전체 허용)이 운영 배포에 섞여 들어가면 코드 취약점이 없어도 정보 유출이 발생합니다.',
    ],
    diagQuestion: '운영 환경의 보안 설정 오류를 줄이기 위해 가장 우선 적용해야 할 조합은 무엇인가요?',
    diagOptions: [
      { id: 'a', label: '에러 발생 시 예외 문자열만 JSON으로 그대로 내려준다', correct: false, feedback: '예외 원문에도 DB 테이블명이나 내부 파일 경로가 포함될 수 있어 고정 안내 문구로 분리해야 합니다.' },
      { id: 'b', label: 'debug 비활성화(WSGI 실행) + 명시적 CORS 출처 제한 + 기본 보안 헤더 적용', correct: true, feedback: '정답입니다! 운영 실행 모드, 허용 출처, 보안 헤더를 기본값으로 고정하고 자동 점검하는 것이 핵심입니다.' },
      { id: 'c', label: '서버 포트 번호만 5000에서 8081로 변경한다', correct: false, feedback: '포트 변경은 스캔으로 쉽게 탐지되므로 근본적인 설정 보안 조치가 아닙니다.' },
    ],
    diagInterpretation: [
      '보안 설정은 수동 기억에 의존하지 말고 환경변수 검증 및 배포 후 헬스체크/헤더 점검으로 자동화해야 합니다.',
    ],
    patchCommand: 'curl -i -H "Origin: https://evil.test" "http://lab.local/api/profile?id=invalid"',
    patchSummary: 'Gunicorn 운영 모드 전환, 허용 CORS 출처 고정, 보안 헤더 추가 및 일반화 오류 응답',
    patchLogs: [
      '$ GET /api/profile?id=invalid (Origin=https://evil.test)',
      '[CORS] 비인가 출처(evil.test) -> Access-Control-Allow-Origin 미발급',
      '[HEADER] X-Content-Type-Options: nosniff, X-Frame-Options: DENY 적용',
      '[SAFE] 내부 예외는 서버 로그에만 기록 -> 클라이언트에 고정 오류 JSON 반환',
    ],
    comparisonRows: [
      ['예외 응답', 'Traceback 및 내부 경로 노출', '고정 오류 메시지(500)만 반환'],
      ['외부 출처 CORS', '임의 출처 허용', '허용 목록 외 출처 차단'],
      ['응답 보안 헤더', '누락', 'nosniff·DENY·CSP 헤더 반환'],
    ],
    patchInterpretation: [
      '배포 파이프라인에 헤더·비인가 요청 확인을 포함하면 설정 회귀를 조기에 발견할 수 있습니다.',
    ],
  }),

  buildTopic({
    id: 'a03-supply-chain-failures',
    track: 'owasp',
    order: 3,
    code: 'A03',
    category: 'OWASP Top 10:2025',
    cwe: 'CWE-1104 / CWE-494',
    title: 'A03 소프트웨어 공급망 실패',
    subtitle: 'Software Supply Chain Failures · 취약 의존성·미검증 빌드 파이프라인',
    accent: '#0284c7',
    relatedIds: ['w32-download-without-integrity', 'a08-integrity-failures', 'w49-dangerous-api'],
    overview: '2025 판본에서 격상된 핵심 위험으로, 직접 작성한 코드 외에 오픈소스 라이브러리, 전이 의존성, 베이스 Docker 이미지, CI/CD 액션의 취약점이나 변조가 서비스 전체를 위협합니다.',
    impact: '취약한 패키지 악용, 악성 패키지(타이포스쿼팅) 실행, 빌드 시크릿 탈취 및 변조된 산출물 배포가 발생할 수 있습니다.',
    flow: {
      source: '버전 미고정(>=) requirements.txt 및 미검증 외부 액션',
      failure: 'SBOM·취약점 스캔·해시 핀닝 없이 빌드 및 배포 수행',
      sink: '알려진 CVE 포함 패키지 또는 변조된 빌드 스크립트가 운영 컨테이너에 탑재',
    },
    language: 'yaml',
    filename: 'deploy.yml',
    vulnerableCode: `# 취약한 의존성 및 미고정 GitHub Action 예시
# requirements.txt: requests>=2.20.0 (버전/해시 미고정)
steps:
  - uses: actions/checkout@v4
  - uses: third-party/deploy-tool@main
  - run: pip install -r requirements.txt`,
    vulnerableHighlight: ['requests>=2.20.0', '@main', 'pip install -r requirements.txt'],
    secureCode: `# 버전 고정 + 취약점 검사 + 커밋 SHA 핀닝
# requirements.txt: requests==2.32.5
steps:
  - uses: actions/checkout@11d5960a326750d5838078e36cf38b85af677262
  - run: pip install --require-hashes -r requirements.lock
  - run: pip-audit -r requirements.txt`,
    secureHighlight: ['requests==2.32.5', '11d5960a326750d5838078e36cf38b85af677262', 'pip-audit'],
    checklist: [
      '패키지 버전과 lockfile을 고정하고, 사용하지 않는 구형 의존성은 즉시 제거합니다.',
      'GitHub Actions 등 외부 CI 액션은 변동 가능한 브랜치(@main) 대신 전체 커밋 SHA로 고정합니다.',
      'SBOM 생성과 주간/PR 단위 취약점 스캔(pip-audit, npm audit, Trivy)을 자동화합니다.',
    ],
    residualRisk: '취약점 스캐너는 알려진 CVE DB 범위만 탐지하므로, 신규 제로데이·신규 악성 패키지에 대비해 최소 권한 실행과 아웃바운드 제한을 병행해야 합니다.',
    serviceName: 'Build & Dependency Gate',
    endpoint: 'CI Pipeline · SBOM & Audit Check',
    inputLabel: '빌드 점검 시나리오 선택',
    normalPreset: {
      label: '고정 버전 패키지 검증',
      payload: 'requests==2.32.5 (SHA 고정)',
      command: 'pip-audit -r requirements.lock && syft dir:. -o cyclonedx-json',
      logs: [
        '$ pip-audit -r requirements.lock',
        '[SBOM] CycloneDX 컴포넌트 42개 식별 완료',
        '[AUDIT] Known vulnerabilities: 0 (HIGH/CRITICAL 없음)',
        '[PASS] 공급망 게이트 통과',
      ],
      responseStatus: 'PASS (CVE 0건)',
      responseBody: '{"gate": "ALLOW", "critical": 0, "high": 0, "pinnedActions": true}',
      outcome: '검증된 의존성으로 안전 빌드 통과',
    },
    attackPreset: {
      label: '공격/위험 재현 (구형 취약 패키지 + @main 액션)',
      payload: 'requests==2.31.0 + action@main',
      command: 'grype sbom:before.cdx.json && check-ci-pinning deploy.yml',
      logs: [
        '$ grype sbom:before.cdx.json',
        '[ALERT] requests 2.31.0 -> CVE-2024-35195 (MEDIUM/HIGH) 탐지',
        '[ALERT] deploy.yml: third-party/deploy-tool@main (커밋 SHA 미고정)',
        '[FAIL] 미검증 공급망 아티팩트 배포 위험 확인',
      ],
      responseStatus: 'RISK DETECTED',
      responseBody: '{"cve": "CVE-2024-35195", "unpinnedAction": "third-party/deploy-tool@main"}',
      outcome: '알려진 취약 패키지 및 변조 가능한 CI 참조 탐지',
    },
    step1SummaryRows: [
      ['의존성 상태', 'requests 2.31.0 (범위 지정)', 'CVE-2024-35195 영향 버전 포함'],
      ['CI 액션 참조', '@main 가변 태그 사용', '업스트림 태그 탈취 시 악성 코드 유입 위험'],
      ['검증 게이트', '스캔 단계 없음', '취약 버전이 운영 이미지로 그대로 배포'],
    ],
    step1Interpretation: [
      'SBOM 강의에서 확인했듯, 직접 작성한 코드가 아니어도 전이 의존성과 CI 도구가 공격 경로가 됩니다.',
    ],
    diagQuestion: '소프트웨어 공급망 위험을 실질적으로 낮추기 위한 조치로 가장 적절한 것은?',
    diagOptions: [
      { id: 'a', label: '오픈소스 라이브러리 사용을 전면 금지한다', correct: false, feedback: '현실적이지 않으며 검증된 표준 보안 라이브러리 대신 직접 구현하면 더 큰 취약점이 생길 수 있습니다.' },
      { id: 'b', label: '의존성·CI 액션 버전(SHA) 고정, 불필요 패키지 제거, 자동 취약점 스캔 및 SBOM 관리 적용', correct: true, feedback: '정답입니다! 식별(SBOM) → 고정(Pinning) → 자동 스캔(Gate) 3단계를 조합해야 합니다.' },
      { id: 'c', label: 'requirements.txt에서 버전 번호를 모두 지워 항상 최신 버전이 설치되게 한다', correct: false, feedback: '버전 미고정은 재현성을 깨뜨리고 악성 업데이트가 즉시 유입되는 원인이 됩니다.' },
    ],
    diagInterpretation: [
      '공급망 보안은 1회 패치로 끝나지 않고 Dependabot·주간 스캔처럼 지속적 관리 체계가 필요합니다.',
    ],
    patchCommand: 'pip-audit -r requirements.txt && trivy fs --severity HIGH,CRITICAL .',
    patchSummary: '패키지 버전 고정(requests==2.32.5), CI 액션 커밋 SHA 고정, pip-audit 게이트 활성화',
    patchLogs: [
      '$ pip-audit -r requirements.txt',
      '[OK] requests 2.32.5 확인 -> CVE-2024-35195 해소',
      '[OK] 모든 GitHub Actions 커밋 SHA 핀닝 검증 완료',
      '[PASS] 공급망 검증 게이트 통과 -> 배포 허용',
    ],
    comparisonRows: [
      ['취약 패키지 탐지', '배포 전 검사 없음', 'pip-audit / Trivy 자동 차단'],
      ['CI 액션 고정', '@main 가변 브랜치', '40자리 커밋 SHA 고정'],
      ['의존성 추적성', '전이 패키지 미파악', 'SBOM·lockfile 기준 재현 가능'],
    ],
    patchInterpretation: [
      '패치 후 동일 스캔을 다시 돌려 취약점 해소와 빌드 정상 동작을 함께 검증해야 합니다.',
    ],
  }),

  buildTopic({
    id: 'a04-cryptographic-failures',
    track: 'owasp',
    order: 4,
    code: 'A04',
    category: 'OWASP Top 10:2025',
    cwe: 'CWE-327 / CWE-311',
    title: 'A04 암호화 실패',
    subtitle: 'Cryptographic Failures · 평문 저장·취약 해시(MD5)·HTTP 전송 노출',
    accent: '#7c3aed',
    relatedIds: ['w21-weak-crypto-algorithm', 'w22-cleartext-sensitive-data', 'w31-hash-without-salt', 'w23-hardcoded-credentials'],
    overview: '비밀번호, 개인정보, 세션 토큰 같은 민감 데이터를 평문으로 저장·전송하거나 MD5/SHA-1·ECB 모드처럼 깨진 암호화 방식을 사용하면 탈취 즉시 원문이 복원됩니다.',
    impact: 'DB 덤프 유출 시 전체 회원 비밀번호 즉시 해독(레인보우 테이블), 네트워크 도청으로 자격증명 탈취가 발생합니다.',
    flow: {
      source: '회원가입 시 입력된 사용자 비밀번호',
      failure: '솔트 없는 고속 해시(MD5)로 저장 후 DB 기록',
      sink: 'DB 유출 시 오프라인 GPU 크래킹으로 원문 비밀번호 대량 복원',
    },
    language: 'python',
    filename: 'password_store.py',
    vulnerableCode: `import hashlib

def save_password(raw_password: str) -> str:
    # 솔트 없는 취약한 MD5 해시 사용
    return hashlib.md5(raw_password.encode()).hexdigest()`,
    vulnerableHighlight: ['hashlib.md5', '솔트 없는'],
    secureCode: `from werkzeug.security import generate_password_hash, check_password_hash

def save_password(raw_password: str) -> str:
    # 고유 랜덤 솔트와 키 스트레칭(scrypt/pbkdf2) 적용
    return generate_password_hash(raw_password, method="scrypt")

def verify_password(stored_hash: str, raw_password: str) -> bool:
    return check_password_hash(stored_hash, raw_password)`,
    secureHighlight: ['generate_password_hash', 'method="scrypt"', 'check_password_hash'],
    checklist: [
      '비밀번호는 Argon2id, scrypt, bcrypt, PBKDF2 같은 솔트 포함 느린 단방향 해시로 저장합니다.',
      '전송 구간은 HTTPS(TLS 1.2+)와 HSTS, 쿠키는 Secure·HttpOnly 속성을 적용합니다.',
      '암호화 키와 시크릿은 소스코드에 하드코딩하지 않고 환경 비밀 저장소에서 주입합니다.',
    ],
    residualRisk: '강한 해시를 쓰더라도 사용자가 "123456" 같은 매우 단순한 비밀번호를 쓰면 사전 공격에 노출될 수 있어 비밀번호 정책과 로그인 시도 제한을 함께 적용해야 합니다.',
    serviceName: 'Credential Vault',
    endpoint: 'POST /api/signup (Password Storage)',
    inputLabel: '저장 테스트용 비밀번호',
    normalPreset: {
      label: '강한 비밀번호 입력 확인',
      payload: 'S3cure!Note#2026',
      command: 'python -c "save_password(\'S3cure!Note#2026\')"',
      logs: [
        '$ save_password("S3cure!Note#2026")',
        '[BEFORE] MD5 출력: 9e107d9d372bb6826bd81d3542a419d6 (솔트 없음)',
        '[WARN] 동일 비밀번호 입력 시 항상 같은 해시값 생성됨',
      ],
      responseStatus: 'STORED (취약 포맷)',
      responseBody: '{"hash": "9e107d9d372bb6826bd81d3542a419d6", "salt": null}',
      outcome: '솔트 없는 고속 해시로 저장되어 사전 공격에 취약',
    },
    attackPreset: {
      label: '공격 재현 (유출 해시 레인보우 테이블 역조회)',
      payload: 'password123',
      command: 'hashcat -m 0 leaked_md5.txt rockyou.txt',
      logs: [
        '$ hashcat -m 0 leaked_md5.txt rockyou.txt',
        '[LOOKUP] MD5("password123") = 482c811da5d5b4bc6d497ffa98491e38',
        '[CRACKED] 0.002초 만에 원문 비밀번호 복원 완료!',
        '[LEAK] 동일 비밀번호를 쓰는 다른 계정 14개도 해시 일치로 동시 노출',
      ],
      responseStatus: 'CRACKED IN 2ms',
      responseBody: '{"cracked": "password123", "matchedAccounts": 14, "algorithm": "MD5"}',
      outcome: '솔트 없는 MD5 해시가 순식간에 복원됨',
    },
    step1SummaryRows: [
      ['사용 알고리즘', 'MD5 (솔트 없음)', '초당 수십억 회 연산 가능 + 사전 테이블 존재'],
      ['중복 비밀번호', '동일 해시값 생성', '같은 비밀번호 사용자 일괄 식별 가능'],
      ['공격 소요 시간', '밀리초 단위 복원', 'DB 유출 시 사실상 평문과 유사한 위험'],
    ],
    step1Interpretation: [
      'SHA-256도 솔트와 반복 연산(키 스트레칭)이 없으면 GPU 크래킹에 매우 빠르므로 비밀번호 저장용으로는 적합하지 않습니다.',
    ],
    diagQuestion: '사용자 비밀번호 저장 시 가장 안전한 접근 방식은 무엇인가요?',
    diagOptions: [
      { id: 'a', label: 'MD5 대신 SHA-256으로만 교체한다', correct: false, feedback: '단순 SHA-256은 솔트가 없고 연산이 너무 빨라 레인보우 테이블과 GPU 무차별 대입에 취약합니다.' },
      { id: 'b', label: 'AES로 암호화해 필요할 때 복호화해 비교한다', correct: false, feedback: '비밀번호는 복호화가 필요 없으며, 암호화 키가 유출되면 전체 비밀번호가 복원됩니다.' },
      { id: 'c', label: '사용자별 랜덤 솔트와 비용 계수가 포함된 scrypt/Argon2id/bcrypt 단방향 해시를 사용한다', correct: true, feedback: '정답입니다! 매번 고유 솔트가 생성되어 동일 비밀번호도 전혀 다른 해시로 저장됩니다.' },
    ],
    diagInterpretation: [
      '검증 시에도 타이밍 공격을 줄이는 상수 시간 비교 함수(check_password_hash)를 사용합니다.',
    ],
    patchCommand: 'python -c "verify_scrypt_upgrade(\'password123\')"',
    patchSummary: 'hashlib.md5 제거 및 scrypt(랜덤 16바이트 솔트 + 메모리 하드 연산) 적용',
    patchLogs: [
      '$ generate_password_hash("password123", method="scrypt")',
      '[OK] 계정 A: scrypt:32768:8:1$k8Qx9L...$9f1a...',
      '[OK] 계정 B: scrypt:32768:8:1$mP2z7R...$4c8e... (동일 비밀번호도 다른 해시)',
      '[BLOCK] 사전 레인보우 테이블 매칭 불가 + 크래킹 비용 대폭 증가',
    ],
    comparisonRows: [
      ['동일 비밀번호 해시', '모든 계정 동일 값', '랜덤 솔트로 매번 다른 값'],
      ['레인보우 테이블', '즉시 복원', '무력화'],
      ['연산 비용', '극저비용(취약)', '메모리·CPU 하드 연산(scrypt)'],
    ],
    patchInterpretation: [
      '기존 MD5 사용자가 있다면 다음 로그인 성공 시 scrypt 해시로 자동 업그레이드(점진적 마이그레이션)할 수 있습니다.',
    ],
  }),

  buildTopic({
    id: 'a05-injection',
    track: 'owasp',
    order: 5,
    code: 'A05',
    category: 'OWASP Top 10:2025',
    cwe: 'CWE-89 / CWE-78 / CWE-79',
    title: 'A05 인젝션',
    subtitle: 'Injection · 신뢰되지 않은 입력이 쿼리·명령·스크립트로 해석되는 위험',
    accent: '#2563eb',
    relatedIds: ['w01-sql-injection', 'w04-xss', 'w05-os-command-injection', 'w02-code-injection'],
    overview: '사용자 입력이 데이터로만 다뤄지지 않고 SQL, OS 셸, 템플릿, HTML 같은 해석기(Interpreter)의 명령 구문과 문자열 결합되면 공격자가 실행 로직 자체를 바꿀 수 있습니다.',
    impact: '전체 DB 덤프·변조, 인증 우회, 서버 원격 명령 실행(RCE), 브라우저 세션 탈취까지 이어집니다.',
    flow: {
      source: '검색창 또는 로그인 폼의 keyword 입력값',
      failure: '문자열 f-string으로 SQL 구문에 직접 연결',
      sink: 'DB 엔진이 입력 안의 OR 1=1을 조건문 코드로 실행',
    },
    language: 'python',
    filename: 'search_repo.py',
    vulnerableCode: `def find_user(cursor, login_id: str):
    # 외부 입력을 SQL 문자열에 직접 결합
    sql = f"SELECT id, login_id, role FROM users WHERE login_id = '{login_id}'"
    cursor.execute(sql)
    return cursor.fetchall()`,
    vulnerableHighlight: ["f\"SELECT id, login_id, role FROM users WHERE login_id = '{login_id}'\"", 'cursor.execute(sql)'],
    secureCode: `def find_user(cursor, login_id: str):
    # 매개변수화 쿼리(Prepared Statement)로 코드와 데이터 분리
    sql = "SELECT id, login_id, role FROM users WHERE login_id = %s"
    cursor.execute(sql, (login_id,))
    return cursor.fetchall()`,
    secureHighlight: ['%s', 'cursor.execute(sql, (login_id,))'],
    checklist: [
      'SQL은 문자열 결합 대신 매개변수화 쿼리(Prepared Statement)나 ORM 바인딩을 사용합니다.',
      'OS 명령 호출 시 shell=True 문자열 결합을 피하고 인자 리스트와 허용 목록을 사용합니다.',
      '출력 컨텍스트(HTML, 속성, JS, URL)에 맞는 자동 이스케이프와 입력 형식 검증을 병행합니다.',
    ],
    residualRisk: '정렬 컬럼명(ORDER BY)이나 테이블명처럼 바인딩 파라미터로 전달할 수 없는 식별자는 반드시 고정 허용 목록(Allowlist) 매핑을 거쳐야 합니다.',
    serviceName: 'Member Directory API',
    endpoint: 'GET /api/users/search?login_id=',
    inputLabel: '검색할 login_id 입력값',
    normalPreset: {
      label: '정상 조회 (alice)',
      payload: 'alice',
      command: 'curl "http://lab.local/api/users/search?login_id=alice"',
      logs: [
        '$ GET /api/users/search?login_id=alice',
        "[SQL] SELECT id, login_id, role FROM users WHERE login_id = 'alice'",
        '[RES] HTTP 200 OK -> 1건 반환 (alice)',
      ],
      responseStatus: '200 OK',
      responseBody: '[{"id": 2, "login_id": "alice", "role": "USER"}]',
      outcome: '단일 사용자 정상 조회',
    },
    attackPreset: {
      label: "공격 재현 (' OR '1'='1)",
      payload: "' OR '1'='1",
      command: "curl \"http://lab.local/api/users/search?login_id=' OR '1'='1\"",
      logs: [
        "$ GET /api/users/search?login_id=' OR '1'='1",
        "[SQL] SELECT id, login_id, role FROM users WHERE login_id = '' OR '1'='1'",
        '[WARN] WHERE 조건이 항상 참(TRUE)으로 변조됨!',
        '[LEAK] 관리자 포함 전체 회원 4건이 그대로 노출됨',
      ],
      responseStatus: '200 OK (전체 레코드 유출)',
      responseBody: '[{"id":1,"login_id":"admin","role":"ADMIN"},{"id":2,"login_id":"alice","role":"USER"}, ...]',
      outcome: 'SQL 구문 구조가 변조되어 전체 계정 목록 유출',
    },
    step1SummaryRows: [
      ['입력 페이로드', "' OR '1'='1", '따옴표로 문자열 리터럴을 탈출해 조건 추가'],
      ['실행된 SQL', "WHERE login_id = '' OR '1'='1'", '데이터가 SQL 문법으로 승격됨'],
      ['취약 결과', '관리자 포함 전체 행 반환', '코드와 데이터의 경계 붕괴'],
    ],
    step1Interpretation: [
      '인젝션의 본질은 특정 기호(따옴표) 자체보다 "코드와 데이터가 같은 문자열에 섞이는 구조"에 있습니다.',
    ],
    diagQuestion: 'SQL 인젝션을 근본적으로 방지하는 가장 신뢰할 수 있는 방법은 무엇인가요?',
    diagOptions: [
      { id: 'a', label: '입력 문자열에서 "OR"과 "--" 단어만 replace로 제거한다', correct: false, feedback: '대소문자 변형, 주석 삽입, 인코딩 우회 등 블랙리스트 필터는 쉽게 우회됩니다.' },
      { id: 'b', label: '매개변수화 쿼리(바인딩 변수)를 사용해 SQL 구조와 사용자 입력을 분리한다', correct: true, feedback: '정답입니다! DB 드라이버가 입력을 순수 문자열 값으로만 바인딩하므로 SQL 문법으로 해석되지 않습니다.' },
      { id: 'c', label: '프론트엔드 입력창에서 특수문자 키 입력을 막는다', correct: false, feedback: '공격자는 curl이나 프록시로 프론트엔드를 건너뛰고 API를 직접 호출할 수 있습니다.' },
    ],
    diagInterpretation: [
      '프론트 검증은 UX 보조 수단이며, 모든 인젝션 방어는 백엔드 해석기 호출 경계에서 이뤄져야 합니다.',
    ],
    patchCommand: "curl \"http://lab.local/api/users/search?login_id=' OR '1'='1\"  # AFTER 패치",
    patchSummary: 'f-string 제거 후 %s 바인딩 파라미터 전달로 전환',
    patchLogs: [
      "$ GET /api/users/search?login_id=' OR '1'='1",
      '[SQL-PREP] SELECT id, login_id, role FROM users WHERE login_id = %s',
      "[PARAM] (\"' OR '1'='1\",) -> 순수 리터럴 문자열로 바인딩",
      '[SAFE] 일치 사용자 0건 -> 빈 배열 [] 반환 (구문 변조 차단)',
    ],
    comparisonRows: [
      ['쿼리 생성 방식', 'f-string 문자열 결합', 'Prepared Statement (%s 바인딩)'],
      ["' OR '1'='1 입력 결과", '전체 회원·관리자 노출', '문자열 일치 0건 ([] 반환)'],
      ['정상 입력(alice)', '1건 반환', '1건 정상 반환'],
    ],
    patchInterpretation: [
      '매개변수화 쿼리를 적용하면 입력에 따옴표나 SQL 키워드가 들어가도 단순 검색어로만 처리됩니다.',
    ],
  }),

  buildTopic({
    id: 'a06-insecure-design',
    track: 'owasp',
    order: 6,
    code: 'A06',
    category: 'OWASP Top 10:2025',
    cwe: 'CWE-209 / CWE-799',
    title: 'A06 안전하지 않은 설계',
    subtitle: 'Insecure Design · 비즈니스 로직 결함·위협 모델링 부재',
    accent: '#0d9488',
    relatedIds: ['w33-missing-rate-limit', 'w15-untrusted-security-decision', 'w34-toctou'],
    overview: '구현 버그가 전혀 없더라도 설계 자체가 공격 시나리오를 고려하지 않으면 안전하지 않습니다. 쿠폰 무제한 중복 사용, 클라이언트 전달 가격 신뢰, 비밀번호 초기화 무제한 시도 등이 해당합니다.',
    impact: '금전적 손실(음수 수량/가격 조작), 계정 탈취, 서비스 리소스 고갈 같은 비즈니스 피해가 발생합니다.',
    flow: {
      source: '결제 요청 JSON의 price·quantity 필드',
      failure: '서버가 DB 정가를 조회하지 않고 클라이언트가 보낸 단가·음수 수량을 그대로 신뢰',
      sink: '결제 금액이 0원 또는 음수로 계산되어 주문 승인 완료',
    },
    language: 'python',
    filename: 'checkout_service.py',
    vulnerableCode: `@app.post("/api/checkout")
def checkout():
    data = request.get_json()
    # 클라이언트가 보낸 단가와 수량을 검증 없이 그대로 결제 계산
    total = data["unit_price"] * data["quantity"]
    return jsonify({"status": "paid", "total": total})`,
    vulnerableHighlight: ['data["unit_price"]', 'data["quantity"]'],
    secureCode: `@app.post("/api/checkout")
def checkout():
    data = request.get_json()
    qty = int(data.get("quantity", 0))
    if not (1 <= qty <= 50):
        return jsonify({"error": "수량은 1~50 사이여야 합니다."}), 400
    product = Product.query.get_or_404(data["product_id"])
    # 가격은 반드시 서버 DB 정가 기준으로 계산
    total = product.price * qty
    return jsonify({"status": "paid", "total": total})`,
    secureHighlight: ['1 <= qty <= 50', 'product.price * qty'],
    checklist: [
      '가격, 할인율, 권한, 만료 시각 등 비즈니스 핵심 값은 클라이언트 입력을 신뢰하지 않고 서버에서 계산합니다.',
      '기능 설계 단계에서 남용 사례(Abuse Case: 음수, 중복 요청, 대량 자동화)를 먼저 정의합니다.',
      '결제·쿠폰·인증처럼 악용 가치가 높은 흐름에는 횟수 제한과 멱등성·트랜잭션 잠금을 설계에 포함합니다.',
    ],
    residualRisk: '단일 API의 값 검증을 마쳐도 다단계 워크플로(장바구니→쿠폰→환불) 조합에서 논리적 허점이 생길 수 있어 주기적인 비즈니스 로직 점검이 필요합니다.',
    serviceName: 'Store Checkout API',
    endpoint: 'POST /api/checkout',
    inputLabel: '결제 요청 페이로드',
    normalPreset: {
      label: '정상 결제 (정가 20,000원 × 2개)',
      payload: '{"product_id":10,"unit_price":20000,"quantity":2}',
      command: 'curl -X POST http://lab.local/api/checkout -d \'{"product_id":10,"unit_price":20000,"quantity":2}\'',
      logs: [
        '$ POST /api/checkout',
        '[CALC] total = 20000 * 2 = 40000',
        '[RES] HTTP 200 OK -> 결제 완료 (40,000원)',
      ],
      responseStatus: '200 OK',
      responseBody: '{"status": "paid", "total": 40000}',
      outcome: '정상 금액으로 주문 처리',
    },
    attackPreset: {
      label: '공격 재현 (단가 1원 변조 + 음수 수량)',
      payload: '{"product_id":10,"unit_price":1,"quantity":-5}',
      command: 'curl -X POST http://lab.local/api/checkout -d \'{"product_id":10,"unit_price":1,"quantity":-5}\'',
      logs: [
        '$ POST /api/checkout',
        '[WARN] 클라이언트 전달 unit_price=1, quantity=-5 그대로 수용!',
        '[CALC] total = 1 * (-5) = -5원',
        '[ABUSE] 정가 20,000원 상품 주문이 -5원으로 승인됨',
      ],
      responseStatus: '200 OK (금액 변조 성공)',
      responseBody: '{"status": "paid", "total": -5}',
      outcome: '설계 결함으로 결제 금액 조작 및 부정 승인 발생',
    },
    step1SummaryRows: [
      ['가격 신뢰 주체', '클라이언트 요청 JSON', '브라우저 개발자도구로 즉시 변조 가능'],
      ['수량 경계 검사', '없음', '0 또는 음수 수량 통과'],
      ['결과', '-5원 결제 승인', '문법 오류 없는 치명적 비즈니스 로직 취약점'],
    ],
    step1Interpretation: [
      'SQL 인젝션이나 XSS가 없어도 비즈니스 규칙을 클라이언트에 맡기면 즉시 악용됩니다.',
    ],
    diagQuestion: '결제 금액 변조 같은 안전하지 않은 설계를 근본적으로 해결하는 방법은?',
    diagOptions: [
      { id: 'a', label: '프론트엔드 price 입력 필드를 hidden 또는 readonly로 바꾼다', correct: false, feedback: 'hidden 필드도 HTTP 요청을 가로채거나 curl로 쉽게 바꿀 수 있습니다.' },
      { id: 'b', label: '클라이언트는 상품 ID와 수량만 보내고, 서버가 DB 정가 조회와 수량 범위 검증을 수행한다', correct: true, feedback: '정답입니다! 신뢰 경계 밖에서 온 가격 정보는 무시하고 서버 권위 데이터(DB)로 계산해야 합니다.' },
      { id: 'c', label: 'HTTPS를 적용해 요청 본문을 암호화한다', correct: false, feedback: 'HTTPS는 중간자 도청을 막지만, 공격자 본인이 변조한 요청을 막아주지는 못합니다.' },
    ],
    diagInterpretation: [
      '설계 단계에서 "무엇을 클라이언트에서 받아도 되는가(식별자·의도)"와 "무엇을 서버가 결정해야 하는가(가격·권한)"를 분리하세요.',
    ],
    patchCommand: 'curl -X POST http://lab.local/api/checkout -d \'{"product_id":10,"unit_price":1,"quantity":-5}\'',
    patchSummary: '클라이언트 unit_price 무시, DB 상품 정가 조회 및 수량(1~50) 서버 검증 적용',
    patchLogs: [
      '$ POST /api/checkout (quantity=-5, unit_price=1)',
      '[VALIDATE] quantity=-5 -> 허용 범위(1~50) 위반 감지',
      '[BLOCK] HTTP 400 Bad Request 반환 (unit_price 필드는 참조하지 않음)',
      '[CHECK] quantity=2 정상 요청 시 DB 정가 20,000원 적용 -> 40,000원 계산',
    ],
    comparisonRows: [
      ['단가 결정 방식', '클라이언트 unit_price 신뢰', '서버 DB Product.price 조회'],
      ['음수 수량(-5) 처리', '음수 금액 승인', 'HTTP 400 즉시 거부'],
      ['보안 수준', '요청 변조로 무료 결제 가능', '비즈니스 불변식 서버 강제'],
    ],
    patchInterpretation: [
      '구현을 아무리 깔끔하게 해도 설계가 클라이언트를 신뢰하면 방어할 수 없습니다.',
    ],
  }),

  buildTopic({
    id: 'a07-authentication-failures',
    track: 'owasp',
    order: 7,
    code: 'A07',
    category: 'OWASP Top 10:2025',
    cwe: 'CWE-287 / CWE-307',
    title: 'A07 인증 실패',
    subtitle: 'Authentication Failures · 무차별 대입 허용·세션 미무효화·약한 토큰',
    accent: '#4f46e5',
    relatedIds: ['w33-missing-rate-limit', 'w26-weak-password', 'w18-missing-authentication', 'w44-session-data-exposure'],
    overview: '로그인 시도 횟수 제한이 없거나, 비밀번호 변경·로그아웃 후에도 기존 세션 토큰이 계속 유효하거나, 예측 가능한 세션 ID를 쓰면 공격자가 정상 계정을 탈취할 수 있습니다.',
    impact: '크리덴셜 스터핑으로 계정 대량 탈취, 탈취된 세션 토큰의 장기 악용으로 이어집니다.',
    flow: {
      source: '자동화 스크립트의 초당 수십 회 로그인 시도',
      failure: 'IP·계정별 Rate Limit 부재 및 비밀번호 변경 후 기존 JWT 미무효화',
      sink: '무차별 대입 성공 및 탈취된 기존 세션 지속 접근',
    },
    language: 'python',
    filename: 'auth_login.py',
    vulnerableCode: `@app.post("/api/login")
def login():
    # 요청 횟수 제한 없음, 세션 버전 관리 없음
    user = User.query.filter_by(login_id=request.json["login_id"]).first()
    if user and check_password_hash(user.password, request.json["password"]):
        token = create_access_token(identity=user.login_id)
        return jsonify({"token": token})
    return jsonify({"error": "실패"}), 401`,
    vulnerableHighlight: ['요청 횟수 제한 없음', 'create_access_token(identity=user.login_id)'],
    secureCode: `@app.post("/api/login")
@limiter.limit("5 per minute;20 per hour")
def login():
    user = User.query.filter_by(login_id=request.json["login_id"]).first()
    if user and check_password_hash(user.password, request.json["password"]):
        token = create_access_token(
            identity=user.login_id,
            additional_claims={"sv": user.session_version},
        )
        # HttpOnly·Secure·SameSite=Lax 쿠키로 발급
        return set_auth_cookie(token)
    return jsonify({"error": "아이디 또는 비밀번호가 올바르지 않습니다."}), 401`,
    secureHighlight: ['@limiter.limit("5 per minute;20 per hour")', '"sv": user.session_version', 'set_auth_cookie'],
    checklist: [
      '로그인 API에 IP와 계정 기준 Rate Limit을 중첩 적용합니다.',
      '비밀번호 변경·로그아웃 시 세션 버전(session_version)이나 서버 세션 레코드를 즉시 폐기합니다.',
      '인증 실패 시 아이디 존재 여부를 드러내지 않는 통일된 오류 메시지를 반환합니다.',
    ],
    residualRisk: 'IP 제한만 두면 분산 프록시 공격에 우회될 수 있으므로 계정 단위 제한, 로그인 이상 탐지 알림, 관리자 MFA 도입을 단계적으로 결합하는 것이 안전합니다.',
    serviceName: 'Auth Gateway',
    endpoint: 'POST /api/login',
    inputLabel: '인증 시뮬레이션 선택',
    normalPreset: {
      label: '정상 로그인 (1회 시도)',
      payload: 'alice / (올바른 비밀번호)',
      command: 'curl -X POST http://lab.local/api/login -d \'{"login_id":"alice","password":"***"}\'',
      logs: [
        '$ POST /api/login (actor=alice, attempt=1)',
        '[AUTH] 해시 검증 성공 -> 세션 발급 (sv=1)',
        '[RES] HTTP 200 OK (HttpOnly 쿠키 설정)',
      ],
      responseStatus: '200 OK',
      responseBody: '{"status": "success", "username": "alice"}',
      outcome: '정상 로그인 및 세션 발급',
    },
    attackPreset: {
      label: '공격 재현 (1분 내 120회 크리덴셜 스터핑)',
      payload: 'admin / wordlist[1..120]',
      command: 'python brute_force.py --target http://lab.local/api/login --count 120',
      logs: [
        '$ POST /api/login x 120 (same IP, target=admin)',
        '[WARN] Rate Limit 미적용 -> 120회 요청 모두 DB·해시 검증 수행',
        '[CRACK] 98번째 시도에서 약한 비밀번호 일치 -> 관리자 토큰 탈취!',
        '[WARN] 관리자가 비밀번호를 바꿔도 기존 JWT 만료 전까지 계속 유효',
      ],
      responseStatus: '200 OK (98회차 탈취 성공)',
      responseBody: '{"attempt": 98, "status": "success", "role": "ADMIN"}',
      outcome: '무제한 로그인 시도 허용으로 계정 탈취',
    },
    step1SummaryRows: [
      ['로그인 제한', '없음 (분당 120회 허용)', '자동화 사전 대입 공격 무방비'],
      ['세션 무효화', 'session_version 없음', '비밀번호 변경 후에도 탈취 토큰 재사용 가능'],
      ['토큰 저장', 'JSON 본문 노출', 'XSS 시 localStorage 탈취 위험 증가'],
    ],
    step1Interpretation: [
      'SECURECODE SPACE의 실제 백엔드처럼 IP+계정 중첩 Rate Limit, HttpOnly 쿠키, session_version 검증을 조합해야 인증 수명주기를 통제할 수 있습니다.',
    ],
    diagQuestion: '인증 실패 취약점을 완화하기 위한 가장 균형 잡힌 방어 조합은?',
    diagOptions: [
      { id: 'a', label: '실패 시 "존재하지 않는 아이디"와 "비밀번호 불일치"를 상세히 구분해 알려준다', correct: false, feedback: '오류 메시지가 다르면 공격자가 유효한 아이디 목록을 열거(Account Enumeration)할 수 있습니다.' },
      { id: 'b', label: 'IP·계정별 Rate Limit + session_version 기반 즉시 세션 무효화 + HttpOnly 쿠키', correct: true, feedback: '정답입니다! 시도 속도 제한과 탈취 후 즉시 폐기 메커니즘이 함께 작동해야 합니다.' },
      { id: 'c', label: 'JWT 만료 기간을 30일로 늘려 재로그인 횟수를 줄인다', correct: false, feedback: '토큰 수명이 길어질수록 탈취 시 피해 창구가 커집니다.' },
    ],
    diagInterpretation: [
      '로그인 실패 이력을 감사 로그와 위험 알림으로 연결하면 공격 시도를 조기에 감지할 수 있습니다.',
    ],
    patchCommand: 'python brute_force.py --target http://lab.local/api/login --count 10',
    patchSummary: 'IP/계정 중첩 Rate Limit(분당 5회) 및 session_version 클레임 대조 적용',
    patchLogs: [
      '$ POST /api/login (시도 1~5회) -> 401 통일 오류 응답',
      '$ POST /api/login (6회차 시도) -> [LIMIT] 분당 5회 임계치 초과!',
      '[BLOCK] HTTP 429 Too Many Requests 반환 + 보안 알림 기록',
      '[SESSION] 비밀번호 변경 시 session_version 1→2 증가 -> 기존 토큰 즉시 401 폐기',
    ],
    comparisonRows: [
      ['연속 실패 6회차', '계속 허용 (무제한)', 'HTTP 429 차단'],
      ['비밀번호 변경 후 기존 토큰', '만료 시까지 유효', 'session_version 불일치로 즉시 거부'],
      ['오류 메시지', '계정 존재 여부 힌트 위험', '통일된 실패 안내 반환'],
    ],
    patchInterpretation: [
      '다중 워커 운영 환경에서는 메모리 대신 Redis 같은 공유 저장소를 써야 Rate Limit이 우회되지 않습니다.',
    ],
  }),

  buildTopic({
    id: 'a08-integrity-failures',
    track: 'owasp',
    order: 8,
    code: 'A08',
    category: 'OWASP Top 10:2025',
    cwe: 'CWE-502 / CWE-345',
    title: 'A08 소프트웨어 및 데이터 무결성 실패',
    subtitle: 'Software or Data Integrity Failures · 서명 미검증·안전하지 않은 역직렬화',
    accent: '#0891b2',
    relatedIds: ['w43-unsafe-deserialization', 'w27-improper-signature-check', 'w32-download-without-integrity'],
    overview: '신뢰할 수 없는 외부 데이터를 무결성(서명·해시) 검증 없이 역직렬화하거나 플러그인·업데이트 스크립트를 그대로 실행하면 임의 코드 실행으로 이어집니다.',
    impact: 'Python pickle 역직렬화 RCE, 변조된 웹훅·쿠키 수용, 위조된 업데이트 파일 실행이 발생합니다.',
    flow: {
      source: '외부 요청 쿠키의 Base64 직렬화 세션 데이터',
      failure: '서명 검증 없이 pickle.loads()로 객체 복원',
      sink: '__reduce__ 매직 메서드가 트리거되어 임의 OS 명령 실행',
    },
    language: 'python',
    filename: 'prefs_loader.py',
    vulnerableCode: `import base64, pickle

def load_user_prefs(cookie_val: str):
    # 외부 쿠키를 무결성 검증 없이 pickle 역직렬화
    raw = base64.b64decode(cookie_val)
    return pickle.loads(raw)`,
    vulnerableHighlight: ['pickle.loads(raw)', '무결성 검증 없이'],
    secureCode: `import json
from itsdangerous import URLSafeSerializer

serializer = URLSafeSerializer(APP_SECRET, salt="user-prefs")

def load_user_prefs(signed_token: str) -> dict:
    # HMAC 서명 검증 + 안전한 JSON 데이터 포맷만 역직렬화
    data = serializer.loads(signed_token)
    if not isinstance(data, dict):
        raise ValueError("잘못된 형식")
    return {"theme": data.get("theme", "light")}`,
    secureHighlight: ['URLSafeSerializer', 'serializer.loads', 'isinstance(data, dict)'],
    checklist: [
      '외부 입력에는 pickle, yaml.load(unsafe), Java ObjectInputStream 같은 임의 객체 역직렬화를 금지하고 JSON을 사용합니다.',
      '클라이언트 경유 데이터·웹훅·다운로드 파일은 HMAC 서명 또는 SHA-256 해시를 검증합니다.',
      '외부 CDN 스크립트를 불가피하게 로드할 때는 SRI(Subresource Integrity) 해시를 명시합니다.',
    ],
    residualRisk: 'JSON을 사용하더라도 서명이 없으면 클라이언트가 필드 값(예: role)을 임의로 바꿀 수 있으므로 민감 상태는 서명 검증 또는 서버 저장을 사용해야 합니다.',
    serviceName: 'Preferences Loader',
    endpoint: 'GET /api/prefs (Cookie: prefs=...)',
    inputLabel: '쿠키 페이로드 선택',
    normalPreset: {
      label: '정상 직렬화 설정',
      payload: 'base64({"theme":"light"})',
      command: 'curl -H "Cookie: prefs=gASVFw..." http://lab.local/api/prefs',
      logs: [
        '$ GET /api/prefs',
        '[LOAD] prefs 쿠키 디코딩 -> {"theme": "light"}',
        '[RES] HTTP 200 OK',
      ],
      responseStatus: '200 OK',
      responseBody: '{"theme": "light"}',
      outcome: '정상 설정 객체 로드',
    },
    attackPreset: {
      label: '공격 재현 (악성 pickle __reduce__ 페이로드)',
      payload: 'base64(pickle_rce_payload)',
      command: 'curl -H "Cookie: prefs=gASVIgAAAAAAAACMBXBvc2l4lIwGc3lzdGVtlJOUjAJpZJSFlFKULg==" http://lab.local/api/prefs',
      logs: [
        '$ GET /api/prefs (변조된 prefs 쿠키 수신)',
        '[WARN] 서명 확인 없이 pickle.loads() 실행!',
        '[RCE] __reduce__ -> posix.system("id") 트리거 시뮬레이션 감지!',
        '[ALERT] uid=1000(app) 서버 권한 명령 실행 가능 상태',
      ],
      responseStatus: '500 / RCE TRIGGERED',
      responseBody: '{"warning": "역직렬화 과정에서 임의 코드 실행(__reduce__) 발생"}',
      outcome: '데이터 파싱 단계에서 서버 원격 코드 실행 위험 발생',
    },
    step1SummaryRows: [
      ['역직렬화 엔진', 'pickle.loads()', '임의 Python callable 실행 가능'],
      ['무결성 검증', '없음 (단순 Base64)', 'Base64는 인코딩일 뿐 변조 방지 불가'],
      ['위험도', '원격 코드 실행(RCE)', '쿠키 값 1개 변조로 서버 장악 위험'],
    ],
    step1Interpretation: [
      'Base64는 사람이 읽기 어렵게 보일 뿐 암호화나 서명이 아닙니다. pickle은 절대 신뢰 경계 밖 입력에 써서는 안 됩니다.',
    ],
    diagQuestion: '외부에서 전달받는 사용자 설정 데이터의 무결성을 지키는 올바른 방법은?',
    diagOptions: [
      { id: 'a', label: 'Base64를 두 번 인코딩해 구조를 숨긴다', correct: false, feedback: '다중 Base64는 공격자가 몇 초 만에 디코딩할 수 있어 무결성을 보호하지 못합니다.' },
      { id: 'b', label: 'JSON처럼 코드 실행 기능이 없는 포맷으로 바꾸고 HMAC 서명을 검증한다', correct: true, feedback: '정답입니다! 안전한 데이터 포맷(JSON) + 서명 검증(HMAC)으로 RCE와 변조를 함께 차단합니다.' },
      { id: 'c', label: 'pickle.loads()를 try-except로만 감싼다', correct: false, feedback: '예외 처리와 무관하게 loads()가 호출되는 순간 악성 __reduce__ 코드가 이미 실행됩니다.' },
    ],
    diagInterpretation: [
      '데이터 포맷 선택(JSON)과 무결성 검증(서명/해시)을 함께 적용해야 완전한 방어가 됩니다.',
    ],
    patchCommand: 'curl -H "Cookie: prefs=tampered_pickle_payload" http://lab.local/api/prefs',
    patchSummary: 'pickle 제거, URLSafeSerializer(HMAC 서명 + JSON) 및 허용 필드 화이트리스트 적용',
    patchLogs: [
      '$ GET /api/prefs (변조된 쿠키 수신)',
      '[VERIFY] HMAC 서명 검증 실행 -> BadSignature 예외 감지',
      '[BLOCK] HTTP 400 Bad Request 반환 (역직렬화 단계 진입 차단)',
      '[SAFE] 임의 객체 생성 및 코드 실행 경로 제거 완료',
    ],
    comparisonRows: [
      ['파서 포맷', 'Python pickle (코드 실행 가능)', 'JSON (순수 데이터)'],
      ['변조 탐지', '없음', 'HMAC 서명 불일치 시 즉시 거부'],
      ['악성 쿠키 결과', 'RCE 트리거', 'HTTP 400 차단'],
    ],
    patchInterpretation: [
      '서명 키(APP_SECRET)가 소스코드에 노출되면 공격자가 서명을 위조할 수 있으므로 비밀정보 관리가 함께 따라야 합니다.',
    ],
  }),

  buildTopic({
    id: 'a09-logging-alerting-failures',
    track: 'owasp',
    order: 9,
    code: 'A09',
    category: 'OWASP Top 10:2025',
    cwe: 'CWE-778 / CWE-532',
    title: 'A09 보안 로깅 및 알림 실패',
    subtitle: 'Security Logging & Alerting Failures · 감사 로그 누락 또는 민감정보 로깅',
    accent: '#b45309',
    relatedIds: ['w36-error-info-exposure', 'w33-missing-rate-limit', 'a07-authentication-failures'],
    overview: '로그인 실패, 관리자 권한 변경, 대량 조회 같은 핵심 보안 이벤트를 남기지 않거나 알림 기준이 없으면 침해를 뒤늦게 알게 됩니다. 반대로 비밀번호·토큰 원문을 로그에 남기는 것도 2차 유출 위험입니다.',
    impact: '공격 탐지 지연(평균 수주~수개월), 침해 사고 원인 추적 불가, 로그 파일 유출 시 자격증명 노출이 발생합니다.',
    flow: {
      source: '관리자 계정 로그인 반복 실패 및 권한 변경 요청',
      failure: '감사 로그 미기록 + 디버그 로그에 비밀번호·토큰 원문 출력',
      sink: '공격자 침입 흔적 소실 및 로그 저장소에 민감정보 잔존',
    },
    language: 'python',
    filename: 'admin_audit.py',
    vulnerableCode: `def handle_admin_login(login_id, password, client_ip):
    # 취약: 비밀번호 원문을 일반 로그에 남기고, 보안 실패 알림은 기록하지 않음
    print(f"login try: id={login_id} pw={password} ip={client_ip}")
    if not verify(login_id, password):
        return False
    return True`,
    vulnerableHighlight: ['pw={password}', 'print(', '보안 실패 알림은 기록하지 않음'],
    secureCode: `def handle_admin_login(login_id, password, client_ip):
    ok = verify(login_id, password)
    # 비밀번호·토큰은 제외하고 요청 ID·해시된 IP·결과만 구조화 감사 로그에 기록
    record_audit_log(
        event_type="admin.login",
        actor_login_id=login_id,
        outcome="success" if ok else "failure",
        ip_hash=hmac_hash(client_ip),
    )
    if not ok:
        trigger_security_alert("admin_login_failed", login_id)
    return ok`,
    secureHighlight: ['record_audit_log', 'ip_hash=hmac_hash(client_ip)', 'trigger_security_alert'],
    checklist: [
      '로그인 성공·실패, 비밀번호 변경, 가입 승인, 관리자 삭제 작업은 구조화된 감사 로그로 기록합니다.',
      '비밀번호, JWT, CSRF 토큰, API 키, 주민번호 등 민감정보는 로그에서 마스킹하거나 제외합니다.',
      '관리자 로그인 실패나 다중 계정 시도 같은 이상 패턴에는 임계값 기반 알림을 연동합니다.',
    ],
    residualRisk: '임계값 기반 탐지는 오탐과 미탐이 남을 수 있으므로, 로그 보관 주기 관리와 정기적인 감사 로그 검토가 함께 필요합니다.',
    serviceName: 'Audit & Alert Pipeline',
    endpoint: 'POST /api/login (Admin Event)',
    inputLabel: '보안 이벤트 시뮬레이션',
    normalPreset: {
      label: '정상 관리자 로그인',
      payload: 'admin / valid_pw',
      command: 'emit_event("admin.login", outcome="success")',
      logs: [
        '$ admin login attempt (actor=admin)',
        '[BEFORE-LOG] stdout: login try: id=admin pw=SuperSecret123! ip=203.0.113.5',
        '[WARN] 비밀번호 원문이 컨테이너 stdout 로그에 평문 기록됨!',
      ],
      responseStatus: 'LOG LEAKED',
      responseBody: '{"auditStored": false, "passwordLogged": true}',
      outcome: '정상 로그인에서도 민감정보가 로그에 노출',
    },
    attackPreset: {
      label: '공격 재현 (관리자 계정 5회 연속 실패)',
      payload: 'admin / wrong_pw x 5',
      command: 'simulate_failed_admin_logins(count=5)',
      logs: [
        '$ admin login failed x 5 (actor=admin)',
        '[WARN] audit_logs 테이블 기록: 0건',
        '[WARN] security_alerts 알림 발송: 0건',
        '[BLIND] 관리자는 공격 시도가 있었다는 사실 자체를 인지 못함',
      ],
      responseStatus: 'UNDETECTED',
      responseBody: '{"auditCount": 0, "alertTriggered": false}',
      outcome: '공격 흔적과 알림이 모두 누락되어 침해 탐지 실패',
    },
    step1SummaryRows: [
      ['감사 이력', '미기록 (단순 print)', '누가 언제 무엇을 했는지 추적 불가'],
      ['민감정보 보호', 'pw={password} 평문 출력', '로그 수집기·백업에 비밀번호 유출'],
      ['이상 탐지 알림', '없음', '관리자 계정 공격을 실시간 인지 불가'],
    ],
    step1Interpretation: [
      '로깅 실패는 "안 남기는 문제"와 "남기면 안 되는 비밀을 남기는 문제" 두 가지가 동시에 발생합니다.',
    ],
    diagQuestion: '보안 로깅을 설계할 때 가장 올바른 원칙은 무엇인가요?',
    diagOptions: [
      { id: 'a', label: '추적을 위해 요청 헤더(Cookie/Authorization)와 본문 전체를 그대로 DB에 저장한다', correct: false, feedback: '인증 쿠키와 비밀번호 원문이 로그 저장소에 쌓여 대규모 2차 유출 원인이 됩니다.' },
      { id: 'b', label: '주요 보안 이벤트를 구조화해 남기되 비밀정보는 제외하고, 이상 패턴에 알림을 연결한다', correct: true, feedback: '정답입니다! 필요한 메타데이터(주체·행위·결과·요청 ID·요약 IP)만 안전하게 기록해야 합니다.' },
      { id: 'c', label: '보안을 위해 실패 로그는 아예 남기지 않는다', correct: false, feedback: '실패 로그가 없으면 무차별 대입이나 침입 시도를 탐지할 수 없습니다.' },
    ],
    diagInterpretation: [
      '로그 인젝션(줄바꿈 삽입)을 막기 위해 개행 문자 제거 또는 JSON 구조화 로깅을 사용하는 것이 좋습니다.',
    ],
    patchCommand: 'simulate_failed_admin_logins(count=5, mode="patched")',
    patchSummary: '비밀번호 출력 제거, 구조화 감사 로그(HMAC IP 요약) 및 고위험 관리자 알림 적용',
    patchLogs: [
      '$ admin login failed (request_id=req-94f2)',
      '[AUDIT] event=admin.login actor=admin outcome=failure ip_hash=a91c... (비밀번호 제외)',
      '[ALERT] severity=HIGH "관리자 로그인 실패 탐지" -> security_alerts 등록 및 메일 1회 발송',
      '[SAFE] 추적 가능성 확보 + 민감정보 로그 노출 제거',
    ],
    comparisonRows: [
      ['비밀번호 로그 노출', '평문 출력됨', '완전 제외'],
      ['감사 로그 저장', '0건', '요청 ID·HMAC IP·결과 구조화 저장'],
      ['공격 알림', '미탐지', 'HIGH 위험 알림 자동 생성'],
    ],
    patchInterpretation: [
      '감사 로그는 변조를 줄이기 위해 추가 전용(Append-only)으로 운영하고 보관 기간을 정책으로 정해 둡니다.',
    ],
  }),

  buildTopic({
    id: 'a10-exceptional-conditions',
    track: 'owasp',
    order: 10,
    code: 'A10',
    category: 'OWASP Top 10:2025',
    cwe: 'CWE-755 / CWE-636',
    title: 'A10 예외 상황 처리 실패',
    subtitle: 'Mishandling of Exceptional Conditions · Fail-Open 인증 우회 및 자원 누수',
    accent: '#be123c',
    relatedIds: ['w38-improper-exception', 'w37-ignored-error', 'w36-error-info-exposure', 'w40-improper-resource-release'],
    overview: '2025 판본에 신설된 범주로, 네트워크 타임아웃·DB 오류·파싱 실패 같은 예외 상황에서 안전하게 차단(Fail-Closed)하지 않고 요청을 통과시키거나(Fail-Open) 자원을 미해제하는 위험입니다.',
    impact: '외부 인증/결제 서버 장애 시 무단 통과, 트랜잭션 부분 커밋으로 데이터 불일치, 커넥션 고갈 DoS가 발생합니다.',
    flow: {
      source: '외부 권한 검증 서비스 타임아웃 또는 잘못된 형식의 입력',
      failure: 'except Exception: pass 후 기본 허용(Fail-Open) 분기로 진입',
      sink: '권한 검증이 실패했는데도 보호된 리소스 작업이 실행됨',
    },
    language: 'python',
    filename: 'policy_guard.py',
    vulnerableCode: `def check_policy(user_id: str) -> bool:
    try:
        return policy_client.is_allowed(user_id, timeout=3)
    except Exception:
        # 취약: 오류 발생 시 서비스 편의를 이유로 통과(Fail-Open)
        return True`,
    vulnerableHighlight: ['except Exception:', 'return True'],
    secureCode: `def check_policy(user_id: str) -> bool:
    try:
        return bool(policy_client.is_allowed(user_id, timeout=3))
    except (TimeoutError, ConnectionError) as err:
        logger.warning("Policy check failed for %s: %s", user_id, type(err).__name__)
        # 보안 경계 오류 시 기본 거부(Fail-Closed)
        return False`,
    secureHighlight: ['(TimeoutError, ConnectionError)', 'return False'],
    checklist: [
      '인증·인가·결제·유효성 검증 예외 시 반드시 거부(Fail-Closed)로 동작하도록 설계합니다.',
      '광범위한 except Exception: pass를 피하고 구체적 예외 처리와 트랜잭션 롤백·자원 해제를 보장합니다.',
      '외부 호출에는 타임아웃과 재시도 상한을 두어 연쇄 장애(Cascading Failure)를 막습니다.',
    ],
    residualRisk: 'Fail-Closed는 보안 우회를 막지만 의존 서비스 장애 시 정상 사용자도 일시 차단될 수 있으므로, 타임아웃 분리·헬스 모니터링·장애 복구 절차를 함께 준비해야 합니다.',
    serviceName: 'Policy Guard Middleware',
    endpoint: 'POST /api/transfer (Policy Timeout)',
    inputLabel: '예외 상황 시뮬레이션',
    normalPreset: {
      label: '정상 응답 (정책 서버 정상)',
      payload: 'policy_server=HEALTHY (allowed=false)',
      command: 'simulate_transfer(user="guest", policy_state="HEALTHY")',
      logs: [
        '$ POST /api/transfer (user=guest)',
        '[POLICY] 정책 서버 응답 -> allowed=false',
        '[RES] HTTP 403 Forbidden (정상 거부)',
      ],
      responseStatus: '403 Forbidden',
      responseBody: '{"allowed": false, "reason": "권한 없음"}',
      outcome: '정상 상태에서는 권한 없는 요청 차단',
    },
    attackPreset: {
      label: '공격/장애 재현 (정책 서버 타임아웃 유발 → Fail-Open)',
      payload: 'policy_server=TIMEOUT (3000ms 초과)',
      command: 'simulate_transfer(user="guest", policy_state="TIMEOUT")',
      logs: [
        '$ POST /api/transfer (user=guest)',
        '[ERR] TimeoutError: policy_client 응답 시간 초과 (3s)',
        '[WARN] except Exception 블록에서 return True(Fail-Open) 반환!',
        '[BYPASS] 권한 없는 guest 계정의 이체 요청이 승인됨!',
      ],
      responseStatus: '200 OK (Fail-Open 우회)',
      responseBody: '{"status": "transferred", "bypassedBy": "TimeoutError -> return True"}',
      outcome: '예외 처리 실수로 보안 검사가 통째로 무력화됨',
    },
    step1SummaryRows: [
      ['장애 상황', '정책 서버 TimeoutError', '네트워크 지연·과부하로 언제든 발생 가능'],
      ['예외 분기', 'except Exception: return True', '실패를 허용으로 해석하는 Fail-Open 패턴'],
      ['보안 결과', '비인가 요청 무단 승인', '공격자가 장애를 유발해 인증 우회 가능'],
    ],
    step1Interpretation: [
      '정상 흐름 테스트만 통과해서는 발견되지 않으며, 반드시 오류·타임아웃 주입 테스트로 예외 분기를 확인해야 합니다.',
    ],
    diagQuestion: '보안 권한 검사 중 예외(타임아웃·연결 오류)가 발생했을 때 올바른 처리 원칙은?',
    diagOptions: [
      { id: 'a', label: '사용자 불편을 줄이기 위해 일단 통과(Fail-Open)시키고 나중에 확인한다', correct: false, feedback: '공격자가 의도적으로 타임아웃을 유도해 보안 검사를 우회할 수 있습니다.' },
      { id: 'b', label: '구체적 예외를 로그로 남기고 즉시 거부(Fail-Closed: return False)한다', correct: true, feedback: '정답입니다! 보안 결정 지점은 불확실할 때 항상 거부(Deny)하는 것이 기본 원칙입니다.' },
      { id: 'c', label: '예외가 나면 무한 루프로 성공할 때까지 재시도한다', correct: false, feedback: '상한 없는 재시도는 워커 스레드를 모두 점유해 서비스 전체 마비(DoS)를 일으킵니다.' },
    ],
    diagInterpretation: [
      'A10은 "예외가 났을 때도 보안 불변식이 유지되는가"를 묻는 핵심 영역입니다.',
    ],
    patchCommand: 'simulate_transfer(user="guest", policy_state="TIMEOUT", patched=True)',
    patchSummary: '구체적 예외 로깅 + Fail-Closed(return False) 전환 및 안전 오류 응답 반환',
    patchLogs: [
      '$ POST /api/transfer (user=guest, policy_state=TIMEOUT)',
      '[WARN] Policy check failed for guest: TimeoutError (서버 로그 기록)',
      '[SAFE] Fail-Closed 정책 작동 -> check_policy() = False',
      '[BLOCK] HTTP 503 Service Unavailable 반환 (무단 이체 차단)',
    ],
    comparisonRows: [
      ['타임아웃 시 반환값', 'True (Fail-Open 통과)', 'False (Fail-Closed 차단)'],
      ['비인가 이체 실행', '승인됨(우회)', '차단됨(HTTP 503)'],
      ['장애 추적성', '예외 무시', '예외 유형 서버 경고 로그 기록'],
    ],
    patchInterpretation: [
      '보안 경계에서 예외가 나면 "일단 통과"가 아니라 "안전하게 중단 + 명확한 로깅"이 기본값이어야 합니다.',
    ],
  }),
];
