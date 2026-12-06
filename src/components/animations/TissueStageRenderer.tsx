import React from 'react';
import type { ContractionMode, Lang, LayerState, TissueAnimationProps, TissueId } from '../../types/anatomy';
import { AchillesTendonAnimation } from './AchillesTendonAnimation';
import { AnkleJointComplexAnimation } from './AnkleJointComplexAnimation';
import { BicepsAnimation } from './BicepsAnimation';
import { CardiacMyocardiumAnimation } from './CardiacMyocardiumAnimation';
import { CoreSpineAnimation } from './CoreSpineAnimation';
import { DeltoidShoulderAnimation } from './DeltoidShoulderAnimation';
import { DiaphragmAnimation } from './DiaphragmAnimation';
import { ForearmPronationAnimation } from './ForearmPronationAnimation';
import { HamstringAnimation } from './HamstringAnimation';
import { HipJointComplexAnimation } from './HipJointComplexAnimation';
import { PectoralisAnimation } from './PectoralisAnimation';
import { RotatorCuffAnimation } from './RotatorCuffAnimation';
import { SarcomereAnimation } from './SarcomereAnimation';
import { ScapulothoracicAnimation } from './ScapulothoracicAnimation';

export interface TissueStageRendererProps {
  tissueId: TissueId;
  phase: number;
  mode: ContractionMode;
  layers: LayerState;
  lang: Lang;
  compact?: boolean;
  svgRef?: React.Ref<SVGSVGElement>;
}

const ANIMATION_MAP: Record<
  TissueId,
  React.ForwardRefExoticComponent<TissueAnimationProps & React.RefAttributes<SVGSVGElement>>
> = {
  'biceps-brachii': BicepsAnimation,
  'pectoralis-major': PectoralisAnimation,
  'forearm-pronation': ForearmPronationAnimation,
  'deltoid-shoulder': DeltoidShoulderAnimation,
  'scapulothoracic-complex': ScapulothoracicAnimation,
  'rotator-cuff': RotatorCuffAnimation,
  hamstrings: HamstringAnimation,
  'hip-joint-complex': HipJointComplexAnimation,
  'core-spine': CoreSpineAnimation,
  'achilles-tendon': AchillesTendonAnimation,
  'ankle-joint-complex': AnkleJointComplexAnimation,
  diaphragm: DiaphragmAnimation,
  'cardiac-myocardium': CardiacMyocardiumAnimation,
  sarcomere: SarcomereAnimation,
};

export const TissueStageRenderer: React.FC<TissueStageRendererProps> = ({
  tissueId,
  phase,
  mode,
  layers,
  lang,
  compact = false,
  svgRef,
}) => {
  const Component = ANIMATION_MAP[tissueId];
  return (
    <Component
      ref={svgRef}
      phase={phase}
      mode={mode}
      layers={layers}
      lang={lang}
      compact={compact}
    />
  );
};

export default TissueStageRenderer;
