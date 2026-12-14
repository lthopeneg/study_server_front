export type QuestionType = 'multiple-choice' | 'subjective';

export interface AssessmentQuestion {
  id: number;
  type: QuestionType;
  category: string;
  points: number;
  title: string;
  prompt: string;
  codeSnippet?: {
    language: string;
    code: string;
  };
  options?: { key: string; label: string }[];
  placeholder?: string;
  /** 객관식은 보기 key('1'~'4'), 주관식은 허용 정답 목록 */
  acceptedAnswers: string[];
  answerLabel: string;
  explanation: string;
}

export interface AssessmentExam {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  description: string;
  questions: AssessmentQuestion[];
}

export const ASSESSMENT_EXAMS: AssessmentExam[] = [
  {
    id: 'eipe',
    code: '01',
    title: '정보처리기사',
    subtitle: '필기 객관식 5 · 실기 주관식 5',
    description:
      '한국산업인력공단(큐넷) 정보처리기사 필기 핵심 이론과 실기 코드·SQL·보안 빈출 기출 유형을 모은 10문항 세트입니다.',
    questions: [
      {
        id: 1,
        type: 'multiple-choice',
        category: '소프트웨어 설계 · 디자인 패턴',
        points: 10,
        title: 'GoF 생성(Creational) 디자인 패턴',
        prompt:
          '상위 클래스에서 객체를 생성할 수 있는 인터페이스를 정의하되, 실제로 어떤 클래스의 인스턴스를 생성할지는 하위 클래스에 위임하여 객체 생성 코드를 분리하는 GoF 생성 디자인 패턴은?',
        options: [
          { key: '1', label: 'Singleton Pattern' },
          { key: '2', label: 'Factory Method Pattern' },
          { key: '3', label: 'Observer Pattern' },
          { key: '4', label: 'Decorator Pattern' },
        ],
        acceptedAnswers: ['2'],
        answerLabel: '2번 (Factory Method Pattern)',
        explanation:
          'Factory Method 패턴은 객체 생성 인터페이스를 상위 클래스에 두고 실제 생성 책임을 서브클래스에 위임하는 생성 패턴입니다. Singleton은 단일 인스턴스 보장, Observer는 행위 패턴, Decorator는 구조 패턴입니다.',
      },
      {
        id: 2,
        type: 'multiple-choice',
        category: '운영체제 · 메모리 관리',
        points: 10,
        title: '페이지 교체 알고리즘',
        prompt:
          '운영체제의 가상 메모리 관리에서 페이지 부재(Page Fault)가 발생했을 때, 시간 지역성(Temporal Locality)을 바탕으로 "가장 오랫동안 참조되지 않은 페이지"를 교체 대상으로 선택하는 알고리즘은?',
        options: [
          { key: '1', label: 'FIFO (First-In First-Out)' },
          { key: '2', label: 'LRU (Least Recently Used)' },
          { key: '3', label: 'LFU (Least Frequently Used)' },
          { key: '4', label: 'OPT (Optimal)' },
        ],
        acceptedAnswers: ['2'],
        answerLabel: '2번 (LRU)',
        explanation:
          'LRU(Least Recently Used)는 가장 오랫동안 사용되지 않은 페이지를 교체합니다. FIFO는 가장 먼저 적재된 페이지, LFU는 참조 빈도가 가장 적은 페이지, OPT는 앞으로 가장 오랫동안 사용되지 않을 페이지를 교체합니다.',
      },
      {
        id: 3,
        type: 'multiple-choice',
        category: '데이터베이스 구축 · 정규화',
        points: 10,
        title: '정규화 단계와 이행적 함수 종속',
        prompt:
          '제2정규형(2NF)을 만족하는 릴레이션에서 기본키가 아닌 일반 속성이 다른 일반 속성에 종속되는 "이행적 함수 종속(Transitive Functional Dependency)"을 제거하여 도달하는 정규형은?',
        options: [
          { key: '1', label: '제1정규형 (1NF)' },
          { key: '2', label: '제2정규형 (2NF)' },
          { key: '3', label: '제3정규형 (3NF)' },
          { key: '4', label: 'BCNF (Boyce-Codd Normal Form)' },
        ],
        acceptedAnswers: ['3'],
        answerLabel: '3번 (제3정규형, 3NF)',
        explanation:
          '정규화 핵심 흐름은 1NF(도메인 원자값) → 2NF(부분 함수 종속 제거) → 3NF(이행적 함수 종속 제거) → BCNF(결정자이면서 후보키가 아닌 것 제거) 순입니다.',
      },
      {
        id: 4,
        type: 'multiple-choice',
        category: '정보시스템 구축 관리 · 네트워크 보안',
        points: 10,
        title: 'IP 계층 보안 프로토콜',
        prompt:
          '네트워크 계층(IP 계층)에서 무결성과 인증을 보장하는 인증 헤더(AH)와 기밀성을 보장하는 암호화 페이로드(ESP)를 제공하며, 주로 VPN(가상 사설망) 구현에 사용되는 보안 프로토콜은?',
        options: [
          { key: '1', label: 'SSH' },
          { key: '2', label: 'TLS' },
          { key: '3', label: 'IPsec' },
          { key: '4', label: 'S-HTTP' },
        ],
        acceptedAnswers: ['3'],
        answerLabel: '3번 (IPsec)',
        explanation:
          'IPsec(IP Security)은 OSI 3계층(네트워크 계층)에서 AH(인증·무결성)와 ESP(암호화·기밀성·인증)를 이용해 IP 패킷을 보호하는 대표적인 VPN 보안 프로토콜입니다.',
      },
      {
        id: 5,
        type: 'multiple-choice',
        category: '소프트웨어 개발 · 테스트 기법',
        points: 10,
        title: '블랙박스 테스트 기법',
        prompt:
          '소프트웨어의 내부 소스 코드를 보지 않고 요구사항 명세를 기반으로 입력과 출력의 동작을 검증하는 블랙박스 테스트(Black-box Testing) 기법에 해당하지 않는 것은?',
        options: [
          { key: '1', label: '동치 분할 검사 (Equivalence Partitioning)' },
          { key: '2', label: '경계값 분석 (Boundary Value Analysis)' },
          { key: '3', label: '원인-효과 그래프 검사 (Cause-Effect Graphing)' },
          { key: '4', label: '기초 경로 검사 (Base Path Testing)' },
        ],
        acceptedAnswers: ['4'],
        answerLabel: '4번 (기초 경로 검사)',
        explanation:
          '기초 경로 검사(Base Path Testing)는 제어 흐름 그래프의 순환 복잡도를 이용해 내부 논리 경로를 검증하는 대표적인 화이트박스 테스트 기법입니다.',
      },
      {
        id: 6,
        type: 'subjective',
        category: '실기 · C언어 포인터',
        points: 10,
        title: 'C언어 문자열 포인터 실행 결과',
        prompt: '다음 C언어 코드를 실행했을 때 출력되는 결과를 정확히 쓰시오.',
        codeSnippet: {
          language: 'C',
          code: `#include <stdio.h>

int main() {
    char *p = "REPUBLIC";
    printf("%s\\n", p + 2);
    return 0;
}`,
        },
        placeholder: '출력 결과를 입력하세요 (예: ABC)',
        acceptedAnswers: ['PUBLIC'],
        answerLabel: 'PUBLIC',
        explanation:
          '포인터 p는 문자열 "REPUBLIC"의 첫 문자 \'R\'의 주소를 가리킵니다. p + 2는 2바이트 뒤인 \'P\'의 위치를 가리키므로 %s로 출력하면 \'P\'부터 널 문자 직전까지인 PUBLIC이 출력됩니다.',
      },
      {
        id: 7,
        type: 'subjective',
        category: '실기 · Python 코드 추적',
        points: 10,
        title: 'Python 리스트 컴프리헨션 실행 결과',
        prompt: '다음 Python 코드를 실행했을 때 출력되는 결과를 정확히 쓰시오.',
        codeSnippet: {
          language: 'Python',
          code: `a = [1, 2, 3, 4, 5]
result = [i * 2 for i in a if i % 2 == 0]
print(result)`,
        },
        placeholder: '출력 결과를 입력하세요 (예: [1, 2])',
        acceptedAnswers: ['[4, 8]', '[4,8]'],
        answerLabel: '[4, 8]',
        explanation:
          '리스트 a에서 i % 2 == 0 조건을 만족하는 짝수 원소는 2와 4입니다. 각 원소에 2를 곱한 값으로 새 리스트를 생성하므로 [4, 8]이 출력됩니다.',
      },
      {
        id: 8,
        type: 'subjective',
        category: '실기 · Java 예외 처리',
        points: 10,
        title: 'Java try-catch-finally 실행 흐름',
        prompt: '다음 Java 코드를 실행했을 때 출력되는 문자열을 공백 없이 정확히 쓰시오.',
        codeSnippet: {
          language: 'Java',
          code: `public class Main {
    public static void main(String[] args) {
        try {
            int data = 5 / 0;
            System.out.print("출력1");
        } catch (ArithmeticException e) {
            System.out.print("출력2");
        } finally {
            System.out.print("출력3");
        }
    }
}`,
        },
        placeholder: '출력 결과를 입력하세요',
        acceptedAnswers: ['출력2출력3'],
        answerLabel: '출력2출력3',
        explanation:
          '5 / 0에서 ArithmeticException이 발생해 "출력1"은 건너뛰고 catch 블록에서 "출력2"를 출력합니다. 이어서 예외 여부와 관계없이 항상 실행되는 finally 블록에서 "출력3"이 출력됩니다.',
      },
      {
        id: 9,
        type: 'subjective',
        category: '실기 · SQL 집계 조건',
        points: 10,
        title: 'SQL 그룹화 이후 조건절 키워드',
        prompt:
          '다음 SQL 문에서 부서별 평균 급여가 200 이상인 부서만 조회하기 위해 빈칸 (   )에 들어가야 할 SQL 키워드를 쓰시오.',
        codeSnippet: {
          language: 'SQL',
          code: `SELECT D.DEPTNAME, AVG(E.SAL) AS AVGSAL
FROM EMP E
JOIN DEPT D ON E.DEPTNO = D.DEPTNO
GROUP BY D.DEPTNAME
(      ) AVG(E.SAL) >= 200;`,
        },
        placeholder: 'SQL 키워드를 입력하세요 (영문)',
        acceptedAnswers: ['HAVING'],
        answerLabel: 'HAVING',
        explanation:
          'WHERE 절은 그룹화 이전의 개별 행을 필터링하며, GROUP BY로 묶은 그룹의 집계 결과(AVG, COUNT, SUM 등)에 조건을 적용할 때는 HAVING 절을 사용합니다.',
      },
      {
        id: 10,
        type: 'subjective',
        category: '실기 · 보안 공격 기법',
        points: 10,
        title: 'TCP 세션 탈취 공격 용어',
        prompt:
          'TCP 3-Way Handshake가 완료된 이후 공격자가 시퀀스 번호(Sequence Number)를 예측·조작하여 정상 사용자의 활성 세션을 가로채고 인증 없이 통신을 탈취하는 공격 기법의 명칭을 쓰시오.',
        placeholder: '한글 또는 영문 용어를 입력하세요',
        acceptedAnswers: ['세션 하이재킹', '세션하이재킹', 'Session Hijacking', 'TCP Session Hijacking'],
        answerLabel: '세션 하이재킹 (Session Hijacking)',
        explanation:
          '세션 하이재킹은 이미 인증을 마친 클라이언트와 서버 사이의 연결(세션)을 가로채 권한을 탈취하는 공격 기법입니다.',
      },
    ],
  },
  {
    id: 'sqld',
    code: '02',
    title: 'SQLD',
    subtitle: '1과목 모델링 3 · 2과목 SQL 7 (객관식)',
    description:
      '한국데이터산업진흥원(DATAQ) 최신 개정 SQLD 출제 기준(전 문항 4지선다)에 맞춘 데이터 모델링 및 SQL 핵심 기출 유형 10문항입니다.',
    questions: [
      {
        id: 1,
        type: 'multiple-choice',
        category: '1과목 · 데이터 모델링의 이해',
        points: 10,
        title: '속성의 특성에 따른 분류',
        prompt:
          '데이터 모델링에서 속성(Attribute)을 업무 분석을 통한 생성 특성에 따라 분류할 때, 해당 분류에 속하지 않는 것은?',
        options: [
          { key: '1', label: '기본 속성 (Basic Attribute)' },
          { key: '2', label: '설계 속성 (Designed Attribute)' },
          { key: '3', label: '중심 속성 (Main Attribute)' },
          { key: '4', label: '파생 속성 (Derived Attribute)' },
        ],
        acceptedAnswers: ['3'],
        answerLabel: '3번 (중심 속성)',
        explanation:
          '속성은 특성에 따라 기본 속성, 설계 속성, 파생 속성 3가지로 분류합니다. "중심"은 엔터티를 발생 시점에 따라 분류할 때(기본/중심/행위 엔터티) 사용하는 용어입니다.',
      },
      {
        id: 2,
        type: 'multiple-choice',
        category: '1과목 · 데이터 모델과 SQL',
        points: 10,
        title: '식별자 관계와 비식별자 관계',
        prompt:
          '부모 엔터티의 주식별자를 자식 엔터티의 일반 속성(외래키)으로 상속하는 "비식별자 관계"를 선택하는 것이 적절한 상황으로 가장 옳은 것은?',
        options: [
          { key: '1', label: '자식 엔터티가 부모 없이는 독립적으로 존재할 수 없는 강한 종속 관계일 때' },
          { key: '2', label: '부모 엔터티의 생명주기와 자식 엔터티의 생명주기가 서로 다르고 독립적인 PK 구성이 필요할 때' },
          { key: '3', label: 'SQL 조인 시 항상 복합키 전체를 상속받아 PK 컬럼 수를 늘려야 할 때' },
          { key: '4', label: '부모 엔터티의 값이 반드시 먼저 생성되어야만 자식 인스턴스를 등록할 수 있을 때' },
        ],
        acceptedAnswers: ['2'],
        answerLabel: '2번',
        explanation:
          '비식별자 관계는 부모와 자식의 생명주기가 다르거나(약한 연결), 여러 개의 엔터티가 하나로 통합되어 별도 주식별자를 구성할 때, 또는 상속되는 PK 속성이 지나치게 많아 SQL이 복잡해지는 것을 방지할 때 선택합니다.',
      },
      {
        id: 3,
        type: 'multiple-choice',
        category: '1과목 · 정규화와 성능',
        points: 10,
        title: '반정규화(Denormalization)의 특징',
        prompt: '데이터베이스 설계 시 수행하는 반정규화(비정규화)에 대한 설명으로 옳지 않은 것은?',
        options: [
          { key: '1', label: '조회(SELECT) 성능을 향상시키기 위해 정규화된 데이터 모델을 의도적으로 중복·통합·분리하는 기법이다.' },
          { key: '2', label: '데이터 중복이 발생하므로 입력·수정·삭제 시 데이터 무결성 유지 비용이 증가할 수 있다.' },
          { key: '3', label: '반정규화 적용 전에는 뷰(View), 클러스터링, 인덱스 조정 등 다른 성능 개선 대안을 먼저 검토해야 한다.' },
          { key: '4', label: '정규화를 생략하고 처음부터 모든 테이블을 반정규화 상태로 설계하는 것이 가장 권장된다.' },
        ],
        acceptedAnswers: ['4'],
        answerLabel: '4번',
        explanation:
          '반정규화는 충분한 정규화를 거친 뒤, 실제 성능 병목이 예상되거나 확인될 때 다른 대안(인덱스, 뷰, 파티셔닝 등)을 먼저 검토한 후 제한적으로 적용해야 합니다.',
      },
      {
        id: 4,
        type: 'multiple-choice',
        category: '2과목 · NULL과 집계함수',
        points: 10,
        title: 'NULL 포함 컬럼의 COUNT · AVG 실행 결과',
        prompt:
          'EMP 테이블에 총 5개의 행이 있고 COMM 컬럼 값이 각각 [NULL, 50, NULL, 100, NULL]일 때, 다음 SQL의 실행 결과로 옳은 것은?',
        codeSnippet: {
          language: 'SQL',
          code: `SELECT COUNT(*), COUNT(COMM), AVG(COMM)
FROM EMP;`,
        },
        options: [
          { key: '1', label: '5, 2, 75' },
          { key: '2', label: '5, 5, 30' },
          { key: '3', label: '2, 2, 75' },
          { key: '4', label: '5, 2, 30' },
        ],
        acceptedAnswers: ['1'],
        answerLabel: '1번 (5, 2, 75)',
        explanation:
          'COUNT(*)는 NULL을 포함한 전체 행 수(5)를 반환하고, COUNT(COMM)과 AVG(COMM)는 NULL을 제외하고 계산합니다. 따라서 COUNT(COMM) = 2, AVG(COMM) = (50 + 100) / 2 = 75입니다.',
      },
      {
        id: 5,
        type: 'multiple-choice',
        category: '2과목 · 단일행 함수',
        points: 10,
        title: 'Oracle NVL2 함수 동작 이해',
        prompt:
          '다음 Oracle SQL을 실행했을 때 반환되는 결과값으로 옳은 것은?',
        codeSnippet: {
          language: 'SQL',
          code: `SELECT NVL2(NULL, 'A', 'B') || '-' || NVL2('SQLD', 'C', 'D') AS RES
FROM DUAL;`,
        },
        options: [
          { key: '1', label: 'A-C' },
          { key: '2', label: 'A-D' },
          { key: '3', label: 'B-C' },
          { key: '4', label: 'B-D' },
        ],
        acceptedAnswers: ['3'],
        answerLabel: '3번 (B-C)',
        explanation:
          'NVL2(EXPR1, EXPR2, EXPR3)는 EXPR1이 NULL이 아니면 EXPR2를, NULL이면 EXPR3을 반환합니다. 앞은 NULL이므로 B, 뒤는 NULL이 아니므로 C가 되어 B-C를 반환합니다.',
      },
      {
        id: 6,
        type: 'multiple-choice',
        category: '2과목 · 조인 (JOIN)',
        points: 10,
        title: 'Oracle Outer Join의 ANSI 표준 변환',
        prompt: '다음 Oracle 전용 외부 조인 SQL과 동일한 결과를 반환하는 ANSI 표준 SQL은?',
        codeSnippet: {
          language: 'SQL',
          code: `SELECT E.ENAME, D.DNAME
FROM EMP E, DEPT D
WHERE E.DEPTNO = D.DEPTNO(+);`,
        },
        options: [
          { key: '1', label: 'SELECT E.ENAME, D.DNAME FROM EMP E INNER JOIN DEPT D ON E.DEPTNO = D.DEPTNO;' },
          { key: '2', label: 'SELECT E.ENAME, D.DNAME FROM EMP E LEFT OUTER JOIN DEPT D ON E.DEPTNO = D.DEPTNO;' },
          { key: '3', label: 'SELECT E.ENAME, D.DNAME FROM EMP E RIGHT OUTER JOIN DEPT D ON E.DEPTNO = D.DEPTNO;' },
          { key: '4', label: 'SELECT E.ENAME, D.DNAME FROM EMP E FULL OUTER JOIN DEPT D ON E.DEPTNO = D.DEPTNO;' },
        ],
        acceptedAnswers: ['2'],
        answerLabel: '2번 (LEFT OUTER JOIN)',
        explanation:
          'Oracle에서 (+) 기호는 데이터가 부족해 NULL로 채워질 쪽(DEPT)에 붙습니다. 즉 왼쪽 테이블(EMP)의 모든 행이 기준이 되므로 ANSI 표준에서는 EMP LEFT OUTER JOIN DEPT와 동일합니다.',
      },
      {
        id: 7,
        type: 'multiple-choice',
        category: '2과목 · 윈도우 함수',
        points: 10,
        title: '순위 함수(RANK / DENSE_RANK / ROW_NUMBER) 비교',
        prompt:
          '사원 급여 데이터가 A: 3000, B: 3000, C: 2000일 때 ORDER BY SAL DESC 기준으로 순위를 매겼더니 결과가 [1, 1, 3]으로 출력되었다. 사용된 윈도우 함수는?',
        options: [
          { key: '1', label: 'RANK()' },
          { key: '2', label: 'DENSE_RANK()' },
          { key: '3', label: 'ROW_NUMBER()' },
          { key: '4', label: 'NTILE(3)' },
        ],
        acceptedAnswers: ['1'],
        answerLabel: '1번 (RANK())',
        explanation:
          'RANK()는 동순위가 존재하면 해당 인원만큼 다음 순위를 건너뛰어 1, 1, 3을 반환합니다. DENSE_RANK()는 1, 1, 2를, ROW_NUMBER()는 고유 순번 1, 2, 3을 반환합니다.',
      },
      {
        id: 8,
        type: 'multiple-choice',
        category: '2과목 · 윈도우 프레임 절',
        points: 10,
        title: 'RANGE BETWEEN 프레임 계산',
        prompt:
          'IT 부서에 사원 A(3000), B(4000), C(5000)가 존재할 때, 다음 SQL 실행 시 사원 B의 AVG_SAL 결과값은?',
        codeSnippet: {
          language: 'SQL',
          code: `SELECT DEPT, NAME, SALARY,
       AVG(SALARY) OVER (
           PARTITION BY DEPT
           ORDER BY SALARY
           RANGE BETWEEN 1000 PRECEDING AND 1000 FOLLOWING
       ) AS AVG_SAL
FROM EMPLOYEE;`,
        },
        options: [
          { key: '1', label: '3500' },
          { key: '2', label: '4000' },
          { key: '3', label: '4500' },
          { key: '4', label: '5000' },
        ],
        acceptedAnswers: ['2'],
        answerLabel: '2번 (4000)',
        explanation:
          'RANGE BETWEEN 1000 PRECEDING AND 1000 FOLLOWING은 현재 행의 SALARY 값 기준 ±1000 범위를 의미합니다. B(4000)의 범위는 3000~5000이므로 A(3000), B(4000), C(5000)가 모두 포함되어 평균 4000이 산출됩니다.',
      },
      {
        id: 9,
        type: 'multiple-choice',
        category: '2과목 · 그룹 함수',
        points: 10,
        title: 'ROLLUP과 CUBE의 차이',
        prompt: '다차원 집계를 수행하는 ROLLUP, CUBE, GROUPING SETS에 대한 설명으로 옳지 않은 것은?',
        options: [
          { key: '1', label: 'ROLLUP(A, B)는 (A, B), (A), () 순으로 계층적 소계와 전체 합계를 생성한다.' },
          { key: '2', label: 'ROLLUP은 괄호 안에 나열된 컬럼의 순서가 바뀌면 소계 결과가 달라진다.' },
          { key: '3', label: 'CUBE(A, B)는 (A, B), (A), (B), () 등 결합 가능한 모든 조합의 소계를 생성한다.' },
          { key: '4', label: 'GROUPING(A) 함수는 해당 행이 소계/총계로 집계되어 NULL이 생성된 경우 0을 반환한다.' },
        ],
        acceptedAnswers: ['4'],
        answerLabel: '4번',
        explanation:
          'GROUPING(컬럼) 함수는 ROLLUP/CUBE 등에 의해 소계·총계 행으로 집계된 경우 1을 반환하고, 일반 데이터 행이면 0을 반환합니다.',
      },
      {
        id: 10,
        type: 'multiple-choice',
        category: '2과목 · 계층형 질의',
        points: 10,
        title: 'Oracle 계층형 질의 키워드',
        prompt:
          'Oracle 계층형 질의(Hierarchical Query)에서 계층 구조를 깨뜨리지 않고 동일한 부모를 가진 형제 노드들끼리만 정렬할 때 사용하는 구문은?',
        options: [
          { key: '1', label: 'GROUP BY SIBLINGS' },
          { key: '2', label: 'ORDER SIBLINGS BY' },
          { key: '3', label: 'CONNECT BY ORDER' },
          { key: '4', label: 'START WITH ORDER' },
        ],
        acceptedAnswers: ['2'],
        answerLabel: '2번 (ORDER SIBLINGS BY)',
        explanation:
          '계층형 질의에서 일반 ORDER BY를 사용하면 계층 구조가 무너질 수 있습니다. ORDER SIBLINGS BY를 사용하면 계층 트리를 유지한 채 형제 노드 간 정렬이 수행됩니다.',
      },
    ],
  },
  {
    id: 'adsp',
    code: '03',
    title: 'ADsP',
    subtitle: '객관식 8 · 단답형 2 (실제 비율 반영)',
    description:
      '한국데이터산업진흥원(DATAQ) ADsP 1·2·3과목 기출 핵심 개념과 단답형 빈출 용어를 반영한 10문항 세트입니다.',
    questions: [
      {
        id: 1,
        type: 'multiple-choice',
        category: '1과목 · 데이터의 이해',
        points: 10,
        title: 'DIKW 피라미드 모델',
        prompt: 'DIKW 피라미드 계층 구조에서 가장 하위 단계인 데이터(Data)에 대한 설명으로 옳지 않은 것은?',
        options: [
          { key: '1', label: '가공되지 않은 순수한 원시 자료(Raw Material)이다.' },
          { key: '2', label: '객관적 사실이나 관찰·측정 결과 그 자체를 의미한다.' },
          { key: '3', label: '다른 데이터와의 상관관계가 부여되기 전에는 단독으로 의미를 파악하기 어렵다.' },
          { key: '4', label: '여러 지식을 구조화하여 상황에 맞는 근본 원리를 도출한 창의적 산물이다.' },
        ],
        acceptedAnswers: ['4'],
        answerLabel: '4번',
        explanation:
          'DIKW는 데이터(Data) → 정보(Information) → 지식(Knowledge) → 지혜(Wisdom) 순으로 발전합니다. 4번은 최상위 단계인 지혜(Wisdom)에 대한 설명입니다.',
      },
      {
        id: 2,
        type: 'multiple-choice',
        category: '1과목 · 빅데이터의 이해',
        points: 10,
        title: '빅데이터가 가져온 패러다임 변화',
        prompt: '빅데이터 시대의 도래로 인해 나타난 데이터 활용 패러다임의 변화로 옳지 않은 것은?',
        options: [
          { key: '1', label: '사전처리 → 사후처리' },
          { key: '2', label: '표본조사 → 전수조사' },
          { key: '3', label: '상관관계 → 인과관계' },
          { key: '4', label: '질 중심 → 양 중심 (다양한 데이터 축적 활용)' },
        ],
        acceptedAnswers: ['3'],
        answerLabel: '3번 (상관관계 → 인과관계)',
        explanation:
          '빅데이터 시대에는 방대한 데이터를 빠르게 탐색해 패턴을 포착하는 것이 중요해지면서, 엄밀한 "인과관계" 중심에서 "상관관계" 중심(인과관계 → 상관관계)으로 변화했습니다.',
      },
      {
        id: 3,
        type: 'multiple-choice',
        category: '2과목 · 데이터 분석 기획',
        points: 10,
        title: '상향식(Bottom-up) 과제 발굴 접근법',
        prompt:
          '데이터 분석 과제 발굴 방법 중 상향식(Bottom-up) 접근 방식에 대한 설명으로 가장 옳은 것은?',
        options: [
          { key: '1', label: '해결해야 할 문제가 명확히 정의되어 있을 때 기존 프로세스를 분해해 접근한다.' },
          { key: '2', label: '문제가 명확하지 않을 때 원천 데이터를 먼저 탐색·분석하여 새로운 통찰과 과제를 도출한다.' },
          { key: '3', label: '반드시 KPI 기반의 하향식 전략 목표가 수립된 이후에만 수행할 수 있다.' },
          { key: '4', label: '프로토타이핑이나 비지도 학습 기법은 상향식 접근법에서 사용하지 않는다.' },
        ],
        acceptedAnswers: ['2'],
        answerLabel: '2번',
        explanation:
          '상향식(Bottom-up) 접근법은 문제 정의가 모호하거나 새로운 가치를 발견해야 할 때 데이터를 기반으로 탐색(비지도 학습, 프로토타이핑 등)하며 과제를 발굴하는 방식입니다.',
      },
      {
        id: 4,
        type: 'multiple-choice',
        category: '2과목 · 분석 마스터 플랜',
        points: 10,
        title: '분석 성숙도 모형(CMMI 기반)',
        prompt:
          'CMMI 기반 데이터 분석 성숙도 4단계(도입 → 활용 → 확산 → 최적화) 중 "확산(Diffusion)" 단계의 특징으로 가장 적절한 것은?',
        options: [
          { key: '1', label: '분석을 처음 시작하여 기본 환경과 데이터 웨어하우스를 구축하는 단계이다.' },
          { key: '2', label: '실적 분석과 정기 통계 보고를 개별 부서 단위에서 시범 적용하는 단계이다.' },
          { key: '3', label: '전사 차원에서 분석 자원과 결과를 공유하고, 분석 프로세스가 조직 전반에 내재화되는 단계이다.' },
          { key: '4', label: '분석을 외부 생태계까지 확장하여 실시간 비즈니스 혁신을 달성하는 최종 단계이다.' },
        ],
        acceptedAnswers: ['3'],
        answerLabel: '3번',
        explanation:
          '확산 단계는 전사 차원의 분석 거버넌스와 데이터 공유 체계가 자리 잡고, 분석 프로세스가 조직 내 업무에 내재화되는 단계입니다.',
      },
      {
        id: 5,
        type: 'multiple-choice',
        category: '3과목 · 통계분석 (표본추출)',
        points: 10,
        title: '층화추출(Stratified Sampling)의 특성',
        prompt: '확률적 표본추출 방법 중 층화추출(Stratified Sampling)에 대한 설명으로 옳은 것은?',
        options: [
          { key: '1', label: '모집단에 번호를 부여한 뒤 일정한 간격(K번째)마다 표본을 추출한다.' },
          { key: '2', label: '모집단을 서로 이질적인 층으로 나누고, 각 층 내부는 동질적으로 구성한 뒤 층별로 무작위 추출한다.' },
          { key: '3', label: '군집 내부는 이질적이고 군집 간은 동질적으로 나눈 뒤 일부 군집을 통째로 추출한다.' },
          { key: '4', label: '조사자가 접근하기 쉬운 대상을 임의로 선택하여 표본을 구성한다.' },
        ],
        acceptedAnswers: ['2'],
        answerLabel: '2번',
        explanation:
          '층화추출은 층 내부는 동질적, 층 간은 이질적이도록 나눈 뒤 모든 층에서 표본을 뽑습니다. 1번은 계통추출, 3번은 집락(군집)추출, 4번은 편의추출입니다.',
      },
      {
        id: 6,
        type: 'multiple-choice',
        category: '3과목 · 회귀분석',
        points: 10,
        title: '로지스틱 회귀분석의 이해',
        prompt: '로지스틱 회귀분석(Logistic Regression)에 대한 설명으로 옳지 않은 것은?',
        options: [
          { key: '1', label: '종속변수가 범주형(특히 0 또는 1의 이항형)일 때 주로 사용한다.' },
          { key: '2', label: '오즈(Odds)에 자연로그를 취한 로짓(Logit) 변환을 사용한다.' },
          { key: '3', label: '예측값은 0과 1 사이의 확률값으로 해석할 수 있다.' },
          { key: '4', label: '모형의 적합도는 일반 선형회귀와 동일하게 결정계수(R²)가 1에 가까울수록 무조건 우수하다고 판단한다.' },
        ],
        acceptedAnswers: ['4'],
        answerLabel: '4번',
        explanation:
          '로지스틱 회귀분석은 최대우도추정법(MLE)을 사용하며, 일반 선형회귀의 결정계수(R²) 대신 이탈도(Deviance), AIC, 혼동행렬 및 ROC-AUC 등으로 모형을 평가합니다.',
      },
      {
        id: 7,
        type: 'multiple-choice',
        category: '3과목 · 정형 데이터 마이닝',
        points: 10,
        title: '연관규칙 분석의 향상도(Lift) 해석',
        prompt:
          '장바구니 분석(연관규칙)에서 품목 A와 품목 B 사이의 향상도(Lift)가 1보다 큰 경우(Lift > 1)의 올바른 해석은?',
        options: [
          { key: '1', label: 'A와 B는 서로 통계적으로 완전히 독립적인 관계이다.' },
          { key: '2', label: 'A를 구매했을 때 B를 함께 구매할 확률이 우연(B의 기본 구매 확률)보다 높아 양(+)의 연관성이 있다.' },
          { key: '3', label: 'A를 구매하면 B를 구매하지 않을 가능성이 높아 음(-)의 연관성이 있다.' },
          { key: '4', label: '지지도(Support)와 신뢰도(Confidence)가 항상 100%임을 의미한다.' },
        ],
        acceptedAnswers: ['2'],
        answerLabel: '2번',
        explanation:
          '향상도 Lift = P(B|A) / P(B)입니다. Lift = 1이면 독립, Lift > 1이면 양(+)의 상관관계(A 구매 시 B 구매 증가), Lift < 1이면 음(-)의 상관관계를 의미합니다.',
      },
      {
        id: 8,
        type: 'multiple-choice',
        category: '3과목 · 모형 평가',
        points: 10,
        title: 'ROC 곡선과 AUC 해석',
        prompt: '이진 분류 모형 평가에 쓰이는 ROC 곡선과 AUC에 대한 설명으로 옳은 것은?',
        options: [
          { key: '1', label: 'ROC 곡선의 X축은 민감도(TPR), Y축은 특이도(Specificity)이다.' },
          { key: '2', label: 'ROC 곡선의 X축은 1 - 특이도(FPR), Y축은 민감도(TPR, 재현율)이며 좌측 상단에 가까울수록 우수하다.' },
          { key: '3', label: 'AUC 값이 0.5에 가까울수록 완벽한 분류 성능을 가진 모델이다.' },
          { key: '4', label: 'AUC 값은 음수부터 무한대까지 범위를 가진다.' },
        ],
        acceptedAnswers: ['2'],
        answerLabel: '2번',
        explanation:
          'ROC 곡선은 X축이 FPR(1 - 특이도), Y축이 TPR(민감도/재현율)입니다. 곡선이 좌측 상단에 붙을수록, 즉 아래 면적인 AUC가 1.0에 가까울수록 분류 성능이 우수합니다(0.5는 무작위 추측 수준).',
      },
      {
        id: 9,
        type: 'subjective',
        category: '3과목 · 시계열 분석 (단답형)',
        points: 10,
        title: '비정상 시계열의 평균 정상화 기법',
        prompt:
          '시계열 데이터 분석에서 추세(Trend)가 존재하여 시간에 따라 평균이 일정하지 않은 비정상 시계열을 정상 시계열로 변환하기 위해, 현 시점 자료에서 이전 시점 자료를 빼는 기법의 명칭을 쓰시오.',
        placeholder: '한글 또는 영문 용어를 입력하세요',
        acceptedAnswers: ['차분', 'Differencing', '1차 차분'],
        answerLabel: '차분 (Differencing)',
        explanation:
          '시계열에서 평균이 일정하지 않을 때는 차분(Differencing)을 적용하고, 분산이 일정하지 않을 때는 로그 변환 등 변수 변환을 적용하여 정상성을 확보합니다.',
      },
      {
        id: 10,
        type: 'subjective',
        category: '3과목 · 의사결정나무 (단답형)',
        points: 10,
        title: '의사결정나무 과대적합 방지 기법',
        prompt:
          '의사결정나무(Decision Tree) 모형이 학습 데이터에 지나치게 과대적합(Overfitting)되는 것을 방지하기 위해, 분류 오차를 크게 할 위험이 있거나 불필요한 하위 가지를 제거하여 모형을 단순화·일반화하는 단계의 명칭을 쓰시오.',
        placeholder: '한글 또는 영문 용어를 입력하세요',
        acceptedAnswers: ['가지치기', 'Pruning'],
        answerLabel: '가지치기 (Pruning)',
        explanation:
          '의사결정나무는 가지가 너무 깊어지면 과대적합이 발생하므로, 검증 데이터를 활용해 불필요한 마디를 제거하는 가지치기(Pruning) 과정을 거쳐 일반화 성능을 높입니다.',
      },
    ],
  },
];
