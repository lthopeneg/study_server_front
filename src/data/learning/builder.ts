import type { DiagnosticOption, LearningTopic, LearningTrackId, PayloadPreset } from './types';

export type TopicSeed = {
  id: string;
  track: LearningTrackId;
  order: number;
  code: string;
  category: string;
  cwe?: string;
  title: string;
  subtitle: string;
  estimatedMinutes?: number;
  accent: string;
  relatedIds: string[];
  overview: string;
  impact: string;
  flow: { source: string; failure: string; sink: string };
  language: string;
  filename: string;
  vulnerableCode: string;
  vulnerableHighlight: string[];
  secureCode: string;
  secureHighlight: string[];
  checklist: string[];
  residualRisk: string;
  serviceName: string;
  endpoint: string;
  inputLabel: string;
  normalPreset: {
    label: string;
    payload: string;
    command: string;
    logs: string[];
    responseStatus: string;
    responseBody: string;
    outcome: string;
  };
  attackPreset: {
    label: string;
    payload: string;
    command: string;
    logs: string[];
    responseStatus: string;
    responseBody: string;
    outcome: string;
  };
  extraAttackPreset?: {
    label: string;
    payload: string;
    command: string;
    logs: string[];
    responseStatus: string;
    responseBody: string;
    outcome: string;
  };
  step1SummaryRows: [string, string, string][];
  step1Interpretation: string[];
  diagQuestion: string;
  diagOptions: DiagnosticOption[];
  diagInterpretation: string[];
  patchCommand: string;
  patchSummary: string;
  patchLogs: string[];
  comparisonRows: [string, string, string][];
  patchInterpretation: string[];
};

export const buildTopic = (seed: TopicSeed): LearningTopic => {
  const presets: PayloadPreset[] = [
    { id: 'normal', kind: 'normal', ...seed.normalPreset },
    { id: 'attack-1', kind: 'attack', ...seed.attackPreset },
  ];
  if (seed.extraAttackPreset) {
    presets.push({ id: 'attack-2', kind: 'attack', ...seed.extraAttackPreset });
  }

  return {
    id: seed.id,
    track: seed.track,
    order: seed.order,
    code: seed.code,
    category: seed.category,
    cwe: seed.cwe,
    title: seed.title,
    subtitle: seed.subtitle,
    estimatedMinutes: seed.estimatedMinutes ?? 6,
    accent: seed.accent,
    relatedIds: seed.relatedIds,
    theory: {
      overview: seed.overview,
      impact: seed.impact,
      flow: seed.flow,
      vulnerableCode: {
        language: seed.language,
        filename: seed.filename,
        code: seed.vulnerableCode,
        highlight: seed.vulnerableHighlight,
      },
      secureCode: {
        language: seed.language,
        filename: seed.filename.replace(/(\.[^.]+)$/, '_safe$1'),
        code: seed.secureCode,
        highlight: seed.secureHighlight,
      },
      checklist: seed.checklist,
      residualRisk: seed.residualRisk,
    },
    lab: {
      serviceName: seed.serviceName,
      endpoint: seed.endpoint,
      beforeBadge: 'BEFORE · 취약 상태',
      afterBadge: 'AFTER · 패치 적용',
      goal: `${seed.serviceName}(${seed.endpoint})에서 ${seed.title} 위험을 직접 재현하고, 원인을 진단한 뒤 보안 패치로 차단 결과를 확인합니다.`,
      step1: {
        title: 'Step 1. 취약 서비스 동작 확인 및 공격 재현',
        description: `정상 입력과 공격 입력을 비교 실행해 ${seed.title} 발생 시 서버 로그와 응답이 어떻게 달라지는지 확인합니다.`,
        inputLabel: seed.inputLabel,
        buttonLabel: '요청 실행 및 로그 확인',
        presets,
        artifacts: [
          {
            id: 'vuln-src',
            label: `취약 소스 (${seed.filename})`,
            language: seed.language,
            code: seed.vulnerableCode,
            highlight: seed.vulnerableHighlight,
          },
          {
            id: 'safe-preview',
            label: '권장 방어 패턴 참고',
            language: seed.language,
            code: seed.secureCode,
            highlight: seed.secureHighlight,
          },
        ],
        summaryHeaders: ['확인 항목', '취약 상태 결과', '보안 해석'],
        summaryRows: seed.step1SummaryRows,
        interpretation: seed.step1Interpretation,
      },
      step2: {
        title: 'Step 2. 핵심 원인 진단 및 방어 전략 선택',
        description: '실행 로그와 취약 코드를 바탕으로 이 약점을 근본적으로 차단하는 가장 적절한 조치를 선택합니다.',
        question: seed.diagQuestion,
        codeLabel: seed.filename,
        codeLanguage: seed.language,
        code: seed.vulnerableCode,
        highlight: seed.vulnerableHighlight,
        options: seed.diagOptions,
        interpretation: seed.diagInterpretation,
      },
      step3: {
        title: 'Step 3. 보안 패치 적용 및 동일 공격 재검증 (BEFORE → AFTER)',
        description: '패치 코드를 적용한 뒤 Step 1의 공격 입력을 다시 전송해 차단 로그와 상태 변화를 확인합니다.',
        command: seed.patchCommand,
        buttonLabel: '패치 적용 후 동일 공격 재실행',
        patchSummary: seed.patchSummary,
        beforeCode: seed.vulnerableCode,
        afterCode: seed.secureCode,
        codeLanguage: seed.language,
        highlightAfter: seed.secureHighlight,
        logs: seed.patchLogs,
        comparisonHeaders: ['검증 항목', 'BEFORE (취약)', 'AFTER (패치 후)'],
        comparisonRows: seed.comparisonRows,
        interpretation: seed.patchInterpretation,
      },
    },
  };
};
