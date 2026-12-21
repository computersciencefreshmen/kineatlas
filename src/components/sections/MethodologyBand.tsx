import type { Lang } from '../../types/anatomy';

interface MethodologyBandProps {
  lang: Lang;
}

const PILLARS = [
  {
    code: '01',
    titleEn: 'Osteological Anchors',
    titleZh: '骨性锚点优先',
    descEn:
      'Every muscle rig starts from exact bony landmarks—tubercles, ridges, and joint axes—so attachments never float in space.',
    descZh:
      '每组模型都从精确的骨性突起、骨嵴与关节旋转中心出发，确保起止点牢牢锚定于真实骨骼位置。',
  },
  {
    code: '02',
    titleEn: 'Vector Mechanics',
    titleZh: '实时矢量力学',
    descEn:
      'Line-of-pull arrows recalculate dynamically as joint angles change, clarifying lever arms and rotational vs. stabilizing components.',
    descZh:
      '牵拉力线随关节角度实时重算，直观区分旋转分力与关节稳定分力的此消彼长。',
  },
  {
    code: '03',
    titleEn: 'Multi-Tissue Systems',
    titleZh: '跨系统多组织',
    descEn:
      'Moves seamlessly beyond skeletal muscles into rotational joints, viscoelastic tendons, respiratory/cardiac organs, and sarcomeres.',
    descZh:
      '不止步于骨骼肌——统一涵盖旋转关节、粘弹性肌腱、呼吸/心肌器官与微观肌节滑行机制。',
  },
  {
    code: '04',
    titleEn: 'Cross-Disciplinary Notes',
    titleZh: '三重视角注释',
    descEn:
      'Each specimen ships with dedicated commentary for figure artists, sports/rehab clinicians, and medical/kinesiology learners.',
    descZh:
      '每个标本均内置艺用造型、运动康复与医学解剖三重视角注释，满足不同专业的深度学习需求。',
  },
];

const METRICS = [
  {
    value: '16',
    labelEn: 'Live Tissue & Joint Rigs',
    labelZh: '组实时生物力学与关节模型',
  },
  {
    value: '60 FPS',
    labelEn: 'Real-Time Scrub',
    labelZh: '帧实时相位推演',
  },
  {
    value: '6',
    labelEn: 'Dissection Layers',
    labelZh: '层可叠加解剖视图',
  },
  {
    value: '11 / 15',
    labelEn: 'Chapters Live (15-Ch Roadmap)',
    labelZh: '章大纲已上线（16 组模型持续更新）',
  },
];

export function MethodologyBand({ lang }: MethodologyBandProps) {
  return (
    <section
      id="methodology"
      className="border-b border-[#38312C] bg-[#1F1B18] py-12 text-[#F8F7F6] sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C99A49]">
            {lang === 'zh' ? '图谱工程方法论' : 'ANATOMICAL ENGINEERING'}
          </span>
          <h2 className="mt-3 text-3xl font-extrabold leading-[1.16] tracking-tight text-[#F8F7F6] sm:text-4xl">
            {lang === 'zh' ? (
              <>
                如古典解剖专著般严谨，
                <em className="font-serif font-medium italic text-[#E07A7A]">
                  如运动学实验室般精准。
                </em>
              </>
            ) : (
              <>
                Built like an anatomical monograph,{' '}
                <em className="font-serif font-medium italic text-[#E07A7A]">
                  engineered like a kinematics lab.
                </em>
              </>
            )}
          </h2>
        </div>

        {/* 4 Methodology Pillars */}
        <div className="mt-10 grid grid-cols-1 gap-5 sm:mt-12 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
          {PILLARS.map((pillar) => (
            <div
              key={pillar.code}
              className="rounded-2xl border border-[#38312C] bg-[#28231F] p-5 transition-colors hover:border-[#4D443D]"
            >
              <span className="font-mono text-xs font-semibold text-[#C99A49]">
                {pillar.code}
              </span>
              <h3 className="mt-2.5 text-base font-bold text-[#F8F7F6]">
                {lang === 'zh' ? pillar.titleZh : pillar.titleEn}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#C9C1BB] sm:text-[13px]">
                {lang === 'zh' ? pillar.descZh : pillar.descEn}
              </p>
            </div>
          ))}
        </div>

        {/* Quantitative Proof Strip */}
        <div className="mt-10 grid grid-cols-2 gap-6 border-t border-[#38312C] pt-8 sm:mt-12 sm:pt-10 lg:grid-cols-4">
          {METRICS.map((m) => (
            <div key={m.value}>
              <div className="font-mono text-3xl font-bold tabular-nums tracking-tight text-[#F8F7F6] sm:text-4xl">
                {m.value}
              </div>
              <div className="mt-1 text-xs font-medium text-[#C9C1BB] sm:text-sm">
                {lang === 'zh' ? m.labelZh : m.labelEn}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
