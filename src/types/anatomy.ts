export type Lang = 'en' | 'zh';

export type TissueCategory = 'skeletal' | 'joint' | 'tendon' | 'organ' | 'micro';

export type ContractionMode = 'concentric' | 'eccentric' | 'isometric';

export type StageViewMode = 'primary' | 'coronal';

export interface LayerState {
  originInsertion: boolean;
  vectors: boolean;
  onionSkin: boolean;
  simplifiedForm: boolean;
  deepLayer: boolean;
  labels: boolean;
}

export type JointRegion =
  | 'neck-shoulder'
  | 'elbow-wrist'
  | 'spine-core'
  | 'hip-pelvis'
  | 'knee'
  | 'ankle-foot';

export type TissueId =
  | 'biceps-brachii'
  | 'pectoralis-major'
  | 'forearm-pronation'
  | 'deltoid-shoulder'
  | 'scapulothoracic-complex'
  | 'rotator-cuff'
  | 'hamstrings'
  | 'quadriceps-femoris'
  | 'thigh-adductor-lateral'
  | 'hip-joint-complex'
  | 'core-spine'
  | 'achilles-tendon'
  | 'ankle-joint-complex'
  | 'diaphragm'
  | 'cardiac-myocardium'
  | 'sarcomere';

export interface BilingualText {
  en: string;
  zh: string;
}

export interface FieldCardPrescription {
  title: BilingualText;
  dosage: BilingualText;
  cue: BilingualText;
}

export interface FieldCardSpec {
  palpation: BilingualText;
  painSignals: BilingualText[];
  screeningTest: {
    name: BilingualText;
    procedure: BilingualText;
    positiveSign: BilingualText;
  };
  prescriptions: FieldCardPrescription[];
}

export interface TissueAnimationProps {
  phase: number;
  mode: ContractionMode;
  layers: LayerState;
  lang: Lang;
  compact?: boolean;
  viewMode?: StageViewMode;
}

export interface TissueTelemetry {
  metricLabel: BilingualText;
  metricValue: (phase: number, mode: ContractionMode) => string;
  stateLabel: (phase: number, mode: ContractionMode) => BilingualText;
  strainPercent: (phase: number, mode: ContractionMode) => number;
}

export interface TissueSpec {
  id: TissueId;
  category: TissueCategory;
  chapterId: number;
  regions: JointRegion[];
  searchKeywords: {
    en: string[];
    zh: string[];
  };
  fieldCard: FieldCardSpec;
  name: BilingualText;
  latinName: string;
  tagline: BilingualText;
  tissueTypeLabel: BilingualText;
  supportsContractionModes: boolean;
  viewModes?: {
    primary: BilingualText;
    coronal: BilingualText;
  };
  origin: BilingualText[];
  insertion: BilingualText[];
  actions: BilingualText[];
  innervation: BilingualText;
  bloodSupply: BilingualText;
  synergists: BilingualText;
  antagonists: BilingualText;
  mechanicalAnalogy: BilingualText;
  notes: {
    artist: BilingualText;
    sports: BilingualText;
    medical: BilingualText;
  };
  telemetry: TissueTelemetry;
}

export interface ChapterSpec {
  id: number;
  code: string;
  title: BilingualText;
  subtitle: BilingualText;
  videoCount: number;
  plateCount: number;
  featuredTissueId: TissueId;
  region: BilingualText;
  comingSoon?: boolean;
}

export const DEFAULT_LAYERS: LayerState = {
  originInsertion: true,
  vectors: true,
  onionSkin: true,
  simplifiedForm: false,
  deepLayer: false,
  labels: true,
};
