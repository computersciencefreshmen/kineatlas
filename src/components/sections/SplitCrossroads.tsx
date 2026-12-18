import { useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { useSectionAmbientPhase } from '../../hooks/useAmbientPhase';
import type { Lang, LayerState, TissueId } from '../../types/anatomy';
import { TissueStageRenderer } from '../animations/TissueStageRenderer';

interface SplitCrossroadsProps {
  lang: Lang;
  phase?: number;
  onOpenStudio: (id?: TissueId) => void;
}

const LEFT_LAYERS: LayerState = {
  originInsertion: true,
  vectors: true,
  onionSkin: false,
  simplifiedForm: false,
  deepLayer: false,
  labels: true,
};

const RIGHT_LAYERS: LayerState = {
  originInsertion: false,
  vectors: false,
  onionSkin: true,
  simplifiedForm: true,
  deepLayer: false,
  labels: true,
};

export function SplitCrossroads({ lang, phase: propPhase, onOpenStudio }: SplitCrossroadsProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const localPhase = useSectionAmbientPhase(sectionRef, 0.24);
  const phase = propPhase ?? localPhase;

  return (
    <section ref={sectionRef} id="crossroads" className="border-b border-[#E7E1DD]">
      <div className="grid grid-cols-1 lg:grid-cols-2">
        {/* Left Pane — Warm Cream: Origin-to-Insertion Atlas */}
        <div className="flex flex-col justify-between border-b border-[#E7E1DD] bg-[#F7F2EF] px-6 py-12 sm:px-10 lg:border-b-0 lg:border-r lg:px-14 lg:py-16">
          <div>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#BB4D4D]">
              {lang === 'zh' ? '肌肉、起点与止点' : 'Muscles, Origins & Insertions'}
            </span>
            <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-[#211D1B] sm:text-3xl">
              {lang === 'zh' ? '起止点与力线图谱' : 'Origin-to-Insertion Atlas'}
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#5E5853] sm:text-[15px]">
              {lang === 'zh'
                ? '用蓝/绿锚点与红色力线标出每一条肌束的拉拽方向——理解扇形肌群（如胸大肌）如何随手臂抬举角度改变合力矢量。'
                : 'Pinpoint blue osteological origins and green insertions along active crimson pull vectors—seeing how multi-head fan muscles like pectoralis major shift their resultant line of pull across angles.'}
            </p>
          </div>

          <div className="my-8 overflow-hidden rounded-2xl border border-[#E7E1DD] bg-white p-3 shadow-sm">
            <TissueStageRenderer
              tissueId="pectoralis-major"
              phase={phase}
              mode="concentric"
              layers={LEFT_LAYERS}
              lang={lang}
              compact
            />
          </div>

          <div>
            <button
              type="button"
              onClick={() => onOpenStudio('pectoralis-major')}
              className="inline-flex items-center gap-2 rounded-full border border-[#211D1B]/25 bg-white px-5 py-2.5 text-xs font-semibold text-[#211D1B] transition-all hover:border-[#BB4D4D] hover:text-[#BB4D4D]"
            >
              <span>{lang === 'zh' ? '查看胸大肌图谱' : 'Inspect Pectoralis'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Right Pane — Cool Slate: Joint Kinematics & Recoil */}
        <div className="relative flex flex-col justify-between bg-[#EFF2F3] px-6 py-12 sm:px-10 lg:px-14 lg:py-16">
          {/* Floating White Badge */}
          <div className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-[#E7E1DD] bg-white px-3.5 py-1.5 shadow-sm lg:absolute lg:right-10 lg:top-10 lg:mb-0">
            <span className="h-2 w-2 rounded-full bg-[#2E66B8]" />
            <span className="text-[11px] font-semibold text-[#211D1B]">
              {lang === 'zh'
                ? '同一套组织力学，贯通全身每个关节'
                : 'Same tissue mechanics, across every joint'}
            </span>
          </div>

          <div>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2E66B8]">
              {lang === 'zh' ? '关节运动学与回弹' : 'Joint Kinematics & Recoil'}
            </span>
            <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-[#211D1B] sm:text-3xl">
              {lang === 'zh' ? '运动中的生物力学' : 'Biomechanics in Motion'}
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#5E5853] sm:text-[15px]">
              {lang === 'zh'
                ? '切换简化几何体块与运动残影，剥离表层遮挡，直观观测桡骨绕尺骨旋转时的轴线变化与关节轨迹。'
                : 'Toggle simplified geometric form and onion-skin motion trails to strip away visual noise and trace exact rotational axes—such as the radius crossing over the ulna during pronation.'}
            </p>
          </div>

          <div className="my-8 overflow-hidden rounded-2xl border border-[#E7E1DD] bg-white p-3 shadow-sm">
            <TissueStageRenderer
              tissueId="forearm-pronation"
              phase={phase}
              mode="concentric"
              layers={RIGHT_LAYERS}
              lang={lang}
              compact
            />
          </div>

          <div>
            <button
              type="button"
              onClick={() => onOpenStudio('forearm-pronation')}
              className="inline-flex items-center gap-2 rounded-full border border-[#211D1B]/25 bg-white px-5 py-2.5 text-xs font-semibold text-[#211D1B] transition-all hover:border-[#2E66B8] hover:text-[#2E66B8]"
            >
              <span>{lang === 'zh' ? '查看前臂旋前力学' : 'Inspect Pronation'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
