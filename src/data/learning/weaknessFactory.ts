import { buildTopic } from './builder';
import type { DiagnosticOption, LearningTopic, WeaknessCategoryId } from './types';

export type WeaknessSeed = {
  id: string;
  order: number;
  category: WeaknessCategoryId;
  cwe: string;
  title: string;
  subtitle: string;
  accent: string;
  relatedIds: string[];
  overview: string;
  impact: string;
  flow: [string, string, string];
  language: string;
  filename: string;
  vuln: string;
  vulnHi: string[];
  safe: string;
  safeHi: string[];
  checklist: [string, string, string];
  residualRisk: string;
  service: string;
  endpoint: string;
  inputLabel: string;
  normalVal: string;
  normalResp: string;
  attackLabel: string;
  attackVal: string;
  attackLogs: string[];
  attackStatus: string;
  attackResp: string;
  attackOutcome: string;
  diagQ: string;
  diagOpts: DiagnosticOption[];
  patchSummary: string;
  patchLogs: string[];
  beforeCell: string;
  afterCell: string;
  tip: string;
};

export const buildWeakness = (w: WeaknessSeed): LearningTopic =>
  buildTopic({
    id: w.id,
    track: 'weakness',
    order: w.order,
    code: String(w.order).padStart(2, '0'),
    category: w.category,
    cwe: w.cwe,
    title: w.title,
    subtitle: w.subtitle,
    estimatedMinutes: 5,
    accent: w.accent,
    relatedIds: w.relatedIds,
    overview: w.overview,
    impact: w.impact,
    flow: { source: w.flow[0], failure: w.flow[1], sink: w.flow[2] },
    language: w.language,
    filename: w.filename,
    vulnerableCode: w.vuln,
    vulnerableHighlight: w.vulnHi,
    secureCode: w.safe,
    secureHighlight: w.safeHi,
    checklist: w.checklist,
    residualRisk: w.residualRisk,
    serviceName: w.service,
    endpoint: w.endpoint,
    inputLabel: w.inputLabel,
    normalPreset: {
      label: `정상 입력 (${w.normalVal})`,
      payload: w.normalVal,
      command: `request ${w.endpoint} input="${w.normalVal}"`,
      logs: [
        `$ ${w.endpoint} (input=${w.normalVal})`,
        `[APP] ${w.service} 정상 요청 처리 중...`,
        `[OK] HTTP 200 OK -> 기대한 정상 응답 반환`,
      ],
      responseStatus: '200 OK',
      responseBody: w.normalResp,
      outcome: '정상 입력 기준 기대 동작 확인',
    },
    attackPreset: {
      label: w.attackLabel,
      payload: w.attackVal,
      command: `request ${w.endpoint} input="${w.attackVal}"`,
      logs: w.attackLogs,
      responseStatus: w.attackStatus,
      responseBody: w.attackResp,
      outcome: w.attackOutcome,
    },
    step1SummaryRows: [
      ['공격 입력', w.attackVal, '신뢰 경계 밖에서 유입된 비정상/악성 값'],
      ['취약 상태 동작', w.beforeCell, w.flow[1]],
      ['보안 영향', w.attackOutcome, w.cwe],
    ],
    step1Interpretation: [
      `${w.title}(${w.cwe})은 '${w.flow[0]}'이(가) 검증 없이 '${w.flow[2]}'에 도달할 때 발생합니다.`,
      w.tip,
    ],
    diagQuestion: w.diagQ,
    diagOptions: w.diagOpts,
    diagInterpretation: [w.tip],
    patchCommand: `request ${w.endpoint} input="${w.attackVal}" --mode=patched`,
    patchSummary: w.patchSummary,
    patchLogs: w.patchLogs,
    comparisonRows: [
      ['동일 공격 입력 처리', w.beforeCell, w.afterCell],
      ['적용된 방어 핵심', '방어 로직 부재', w.patchSummary],
      ['정상 입력 처리', '정상 응답 유지', '정상 응답 유지'],
    ],
    patchInterpretation: [
      `패치 후 동일 공격(${w.attackVal})이 차단되면서도 정상 입력(${w.normalVal})은 깨지지 않는지 양쪽을 확인합니다.`,
      w.residualRisk,
    ],
  });
