export type LearningTrackId = 'owasp' | 'weakness';

export type LearningPageMode = 'theory' | 'lab';

export type CodeArtifact = {
  id: string;
  label: string;
  language: string;
  code: string;
  highlight: string[];
};

export type PayloadPreset = {
  id: string;
  label: string;
  kind: 'normal' | 'attack';
  payload: string;
  command: string;
  logs: string[];
  responseStatus: string;
  responseBody: string;
  outcome: string;
};

export type DiagnosticOption = {
  id: string;
  label: string;
  correct: boolean;
  feedback: string;
};

export type LearningTheory = {
  overview: string;
  impact: string;
  flow: {
    source: string;
    failure: string;
    sink: string;
  };
  vulnerableCode: {
    language: string;
    filename: string;
    code: string;
    highlight: string[];
  };
  secureCode: {
    language: string;
    filename: string;
    code: string;
    highlight: string[];
  };
  checklist: string[];
  residualRisk: string;
};

export type LearningLab = {
  serviceName: string;
  endpoint: string;
  beforeBadge: string;
  afterBadge: string;
  goal: string;
  step1: {
    title: string;
    description: string;
    inputLabel: string;
    buttonLabel: string;
    presets: PayloadPreset[];
    artifacts: CodeArtifact[];
    summaryHeaders: [string, string, string];
    summaryRows: [string, string, string][];
    interpretation: string[];
  };
  step2: {
    title: string;
    description: string;
    question: string;
    codeLabel: string;
    codeLanguage: string;
    code: string;
    highlight: string[];
    options: DiagnosticOption[];
    interpretation: string[];
  };
  step3: {
    title: string;
    description: string;
    command: string;
    buttonLabel: string;
    patchSummary: string;
    beforeCode: string;
    afterCode: string;
    codeLanguage: string;
    highlightAfter: string[];
    logs: string[];
    comparisonHeaders: [string, string, string];
    comparisonRows: [string, string, string][];
    interpretation: string[];
  };
};

export type LearningTopic = {
  id: string;
  track: LearningTrackId;
  order: number;
  code: string;
  category: string;
  cwe?: string;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  accent: string;
  relatedIds: string[];
  theory: LearningTheory;
  lab: LearningLab;
};

export type WeaknessCategoryId =
  | '입력데이터 검증 및 표현'
  | '보안기능'
  | '시간 및 상태'
  | '에러처리'
  | '코드오류'
  | '캡슐화'
  | 'API 오용';

export const WEAKNESS_CATEGORIES: WeaknessCategoryId[] = [
  '입력데이터 검증 및 표현',
  '보안기능',
  '시간 및 상태',
  '에러처리',
  '코드오류',
  '캡슐화',
  'API 오용',
];
