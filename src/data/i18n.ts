import type { ContractionMode, JointRegion, LayerState, TissueCategory } from '../types/anatomy';

const en = {
  brand: {
    name: 'AnatoFlow',
    subtitle: 'Living Anatomy & Tissue Motion Atlas',
    badge: 'Bilingual EN / 简中',
  },
  nav: {
    studio: 'Motion Studio',
    curriculum: '15-Chapter Atlas',
    methodology: 'Methodology',
    useCases: 'Use Cases',
    plans: 'Plans',
    launchStudio: 'Open Studio',
  },
  hero: {
    eyebrow: 'Real-Time Interactive Anatomical Atlas',
    titleLine1: 'See where muscles start,',
    titleLine2: 'where they attach, and how living tissues move.',
    subtitle:
      'Anatomical plates that breathe, flex, twist, and recoil in real time. Built so artists, strength coaches, physical therapists, and medical learners grasp functional mechanics at a glance.',
    primaryCta: 'Launch Motion Studio',
    secondaryCta: 'Explore 15 Chapters',
    liveBadge: 'Interactive SVG Kinematics · 60 fps',
    stats: [
      { value: '16', label: 'Live Tissue Engines' },
      { value: '15', label: 'Regional Chapters' },
      { value: '6', label: 'Diagnostic Layers' },
      { value: '3', label: 'Contraction Modes' },
    ],
  },
  crossroads: {
    eyebrow: 'Choose Your Lens',
    title: 'One unified anatomical engine, three focused viewpoints',
    subtitle:
      'Switch your learning lens anytime inside the Motion Studio to surface sculpting landmarks, training cues, or clinical pathology.',
    tracks: {
      artist: {
        badge: 'Art & Form',
        title: 'Figure Artists & 3D Sculptors',
        description:
          'Toggle simplified geometric volumes, trace surface silhouettes across joint angles, and see how tendons pinch into bone.',
        cta: 'Inspect Surface Form',
      },
      sports: {
        badge: 'Performance & Rehab',
        title: 'Coaches & Physical Therapists',
        description:
          'Compare concentric drive against eccentric deceleration and isometric bracing with live strain and force-vector telemetry.',
        cta: 'Analyze Force Vectors',
      },
      medical: {
        badge: 'Clinical & Academic',
        title: 'Medical & Anatomy Students',
        description:
          'Master exact Latin nomenclature, proximal/distal attachments, peripheral innervation, arterial supply, and deep visceral mechanics.',
        cta: 'Study Attachments',
      },
    },
  },
  studio: {
    eyebrow: 'Interactive Motion Studio',
    title: 'Dissect motion layer by layer',
    subtitle:
      'Select any tissue plate, scrub its motion phase, switch contraction physics, and peel anatomical layers in real time.',
    libraryTitle: 'Tissue & Joint Library',
    searchPlaceholder: 'Search muscle, joint, nerve, or symptom (e.g. impingement, squat)...',
    emptySearch: 'No tissues match your current filter.',
    allCategories: 'All',
    chapterPrefix: 'Ch.',
    play: 'Play',
    pause: 'Pause',
    reset: 'Reset',
    speedLabel: 'Speed',
    phaseLabel: 'Cycle Phase',
    contractionModeLabel: 'Contraction Mode',
    autonomicNotice:
      'Autonomic Rhythm: Involuntary organ tissue cycles continuously without voluntary eccentric/isometric modes.',
    layersTitle: 'Visual Layers',
    telemetryTitle: 'Live Biomechanical Telemetry',
    strainLabel: 'Contractile Tension',
    attachmentsOrigin: 'Origin (Proximal Anchor)',
    attachmentsInsertion: 'Insertion (Distal Pull)',
    actionsTitle: 'Primary Actions',
    nerveLabel: 'Innervation',
    bloodLabel: 'Blood Supply',
    synergistsLabel: 'Synergists',
    antagonistsLabel: 'Antagonists',
    analogyLabel: 'Mechanical Analogy',
    notesTitle: 'Perspective Notes',
  },
  categories: {
    skeletal: 'Skeletal Muscle',
    joint: 'Joint Mechanics',
    tendon: 'Tendon & Recoil',
    organ: 'Vital Organ',
    micro: 'Micro-Mechanics',
  } satisfies Record<TissueCategory, string>,
  regions: {
    all: 'All (16)',
    'neck-shoulder': 'Neck & Shoulder',
    'elbow-wrist': 'Elbow & Wrist',
    'spine-core': 'Spine & Core',
    'hip-pelvis': 'Hip & Pelvis',
    knee: 'Knee',
    'ankle-foot': 'Ankle & Foot',
  } satisfies Record<'all' | JointRegion, string>,
  fieldManual: {
    eyebrow: 'Training & Rehab Field Manual · 16 Rigs',
    title: 'Quick Symptom Search & Joint Region Directory',
    searchPlaceholder:
      'Search muscles, joints, or pain scenarios (impingement, ankle sprain, squat, winged scapula, anterior pelvic tilt, tennis elbow)...',
    clearFilters: 'Reset Filters',
    quickTagLabel: 'Quick Clinical Scenarios',
    quickChips: [
      { label: 'Impingement', query: 'impingement' },
      { label: 'Winged Scapula', query: 'winged scapula' },
      { label: 'Pelvic Tilt', query: 'anterior pelvic tilt' },
      { label: 'Squat', query: 'squat' },
      { label: 'Tennis Elbow', query: 'tennis elbow' },
      { label: 'Ankle Sprain', query: 'ankle sprain' },
    ],
    matchesCount: 'matching rigs',
    emptyResults: 'No rigs match this symptom or region filter. Try resetting filters.',
    openInStudio: 'Open in Studio',
    freeBadge: 'Free',
    proBadge: 'Pro',
  },
  fieldCard: {
    badge: 'Field Card',
    title: 'Training & Rehab Field Card',
    subtitle: 'Courtside & bedside palpation, red flags, 1-min screen, and rehab drills',
    mobileJumpLabel: 'Field Card',
    palpationTitle: 'Surface Palpation',
    painSignalsTitle: 'Common Compensation & Pain Signals',
    screeningTitle: '1-Minute Screening Test',
    screeningProcedureLabel: 'Protocol',
    screeningPositiveLabel: 'Positive Sign',
    prescriptionsTitle: 'Activation / Strengthening / Release Prescription',
    dosageLabel: 'Dosage',
    cueLabel: 'Execution Cue',
  },
  contractionModes: {
    concentric: {
      label: 'Concentric',
      short: 'Shortening under load',
      description: 'Origin and insertion draw closer as active cross-bridges overcome resistance.',
    },
    eccentric: {
      label: 'Eccentric',
      short: 'Controlled lengthening',
      description: 'Cross-bridges brake while external load stretches the muscle-tendon unit.',
    },
    isometric: {
      label: 'Isometric',
      short: 'Static high tension',
      description: 'Joint angle holds steady while neural drive and internal tension peak.',
    },
  } satisfies Record<
    ContractionMode,
    { label: string; short: string; description: string }
  >,
  layers: {
    originInsertion: {
      label: 'Origin & Insertion',
      description: 'Color-coded proximal origin (blue) and distal insertion (green) anchors',
    },
    vectors: {
      label: 'Force Vectors',
      description: 'Directional line-of-pull arrows showing resultant mechanical torque',
    },
    onionSkin: {
      label: 'Onion Skin',
      description: 'Ghost trail comparing starting posture against current displacement',
    },
    simplifiedForm: {
      label: 'Simplified Form',
      description: 'Clean geometric planes & volumes for figure drawing and sculpting',
    },
    deepLayer: {
      label: 'Deep Layer',
      description: 'Underlying skeletal landmarks, deep synergists, and neurovascular paths',
    },
    labels: {
      label: 'Labels',
      description: 'Live bilingual callouts pinned directly onto anatomical landmarks',
    },
  } satisfies Record<keyof LayerState, { label: string; description: string }>,
  inspectorTabs: {
    attachments: 'Attachments',
    mechanics: 'Mechanics',
    notes: 'Field Notes',
  },
  stepsPath: {
    eyebrow: 'Four-Step Visual Method',
    title: 'Understand any structure in under 60 seconds',
    subtitle:
      'Instead of memorizing isolated tables, read every muscle and organ through a repeatable visual sequence.',
    steps: [
      {
        step: '01',
        title: 'Pin Origin & Insertion',
        description:
          'Anchor where the tissue begins and ends on bone or fascia. Moving the insertion toward the origin reveals its primary action immediately.',
      },
      {
        step: '02',
        title: 'Read the Force Vector',
        description:
          'Follow the resultant pull vector across the joint axis—including pulley twists in the chest and diagonal crossovers in the forearm.',
      },
      {
        step: '03',
        title: 'Switch Contraction Modes',
        description:
          'Compare concentric bulging, eccentric braking, and isometric stiffening to see why tension and joint angle are not the same thing.',
      },
      {
        step: '04',
        title: 'Peel Layers & Simplify',
        description:
          'Toggle simplified sculpting planes or deep neurovascular layers to translate complex anatomy into clean memory.',
      },
    ],
  },
  curriculum: {
    eyebrow: 'Structured Curriculum',
    title: '15 Regional Chapters from Sarcomere to Cranium',
    subtitle:
      'Click any chapter card to jump straight into its featured interactive tissue inside the Motion Studio.',
    videosLabel: 'Motion Plates',
    platesLabel: 'Diagrams',
    openChapter: 'Open Featured Tissue',
  },
  methodology: {
    eyebrow: 'Pedagogical Architecture',
    title: 'Built for visual clarity without sacrificing clinical precision',
    pillars: [
      {
        code: '01',
        title: 'Color-Coded Attachment Semantics',
        description:
          'Blue always marks proximal origin anchors, green marks distal insertions, and crimson encodes live contractile tension.',
      },
      {
        code: '02',
        title: 'Macro to Micro Continuity',
        description:
          'Connect surface shoulder and calf silhouettes directly down to cross-bridge myosin ratcheting inside a single sarcomere.',
      },
      {
        code: '03',
        title: 'Voluntary vs. Autonomic Physics',
        description:
          'Voluntary skeletal units support concentric/eccentric/isometric switching, while diaphragm and myocardium run true physiological cycles.',
      },
      {
        code: '04',
        title: 'True Bilingual Terminology',
        description:
          'Toggle seamlessly between English, Simplified Chinese, and standard Latin anatomical nomenclature at any moment.',
      },
    ],
  },
  useCases: {
    eyebrow: 'Who Uses AnatoFlow',
    title: 'Tailored workflows across art, sport, and medicine',
    cards: [
      {
        role: 'Character Artists & Animators',
        headline: 'Sculpt believable volume shifts across every pose',
        points: [
          'Simplified geometric block-ins overlay directly on live muscle bellies',
          'Onion-skin ghosts clarify silhouette changes between flexion and extension',
          'Surface landmark notes explain creases, hollows, and tendon ribbons',
        ],
      },
      {
        role: 'Strength Coaches & Rehab Clinicians',
        headline: 'Explain movement mechanics to clients in seconds',
        points: [
          'Separate eccentric deceleration from concentric force production visually',
          'Inspect synergist and antagonist pairs around vulnerable joints',
          'Demonstrate Achilles recoil, IAP core bracing, and scapular upward rotation',
        ],
      },
      {
        role: 'Medical & Allied Health Students',
        headline: 'Turn dense OINA tables into spatial intuition',
        points: [
          'Exact Latin terminology paired with C-spine/L-spine nerve root levels',
          'Arterial supply and clinical injury correlation on every tissue card',
          'Interactive diaphragm excursion and cardiac valve cycle plates',
        ],
      },
    ],
  },
  plans: {
    eyebrow: 'Freemium Access & Lifetime Plans',
    title: 'Start free with 3 core muscles, unlock the full atlas for life',
    subtitle:
      'Transparent one-time lifetime tiers with 14-day Exam Pass ($9) and Creator Pack ($99) — no recurring subscription lock-in.',
    tiers: [
      {
        name: 'Free Starter',
        price: '$0',
        period: 'forever',
        badge: 'Zero Login',
        description: 'Explore 3 free core tissue rigs + all 16 Training & Rehab Field Cards across the 15-chapter atlas.',
        features: [
          '3 core muscle rigs live in browser (Biceps, Pectoralis, Pronator)',
          'Full Training & Rehab Field Cards across all 16 rigs',
          'Bilingual EN / 中文 + Latin nomenclature & offline PWA manual',
        ],
        cta: 'Start Free in Studio',
        highlighted: false,
      },
      {
        name: 'Pro Lifetime',
        price: '$39',
        period: 'one-time',
        badge: 'Recommended · Lifetime',
        description: 'Unlock all 16 live rigs (3 Free + 13 Pro), 6 layers & exports — or start with a $9 14-day Exam Pass.',
        features: [
          'All 16 live interactive rigs (including 13 Pro joint & deep plates)',
          '6 diagnostic layers, concentric/eccentric/isometric modes & presets',
          'Watermark-free HD PNG & clean SVG exports (14-Day Sprint $9 option)',
        ],
        cta: 'Unlock Pro Lifetime',
        highlighted: true,
      },
      {
        name: 'Creator & Campus Pack',
        price: '$99',
        period: 'one-time',
        badge: 'Creator & Lab',
        description: 'Built for educators, clinicians, content creators, and teaching labs.',
        features: [
          'Everything in Pro Lifetime across up to 2 active devices',
          'Classroom projection & commercial course/video license',
          'Priority custom rig requests & multi-seat group support',
        ],
        cta: 'Get Creator Pack',
        highlighted: false,
      },
    ],
  },
  footer: {
    tagline:
      'AnatoFlow — Interactive human anatomy & tissue kinematics for artists, coaches, and clinicians.',
    rights: '© 2026 AnatoFlow. Educational anatomical reference.',
    langNote: 'Instant EN / 简体中文 switching',
  },
};

const zh: typeof en = {
  brand: {
    name: 'AnatoFlow 肌动流',
    subtitle: '实时人体解剖与组织运动图谱',
    badge: '中英双语 EN / 简中',
  },
  nav: {
    studio: '交互工作室',
    curriculum: '15章全图谱',
    methodology: '教学方法论',
    useCases: '适用人群',
    plans: '订阅方案',
    launchStudio: '进入工作室',
  },
  hero: {
    eyebrow: '实时交互式人体运动解剖图谱',
    titleLine1: '看清肌肉从何处起点，',
    titleLine2: '止于何处，以及活体组织如何发力运动。',
    subtitle:
      '告别静态死板的解剖挂图——让肌肉收缩、关节扭转、肌腱回弹与内脏节律实时动起来。为美术雕塑、运动康复与医学学习打造一眼即懂的力学直觉。',
    primaryCta: '启动运动工作室',
    secondaryCta: '浏览 15 章课程',
    liveBadge: '实时矢量动力学引擎 · 60 fps',
    stats: [
      { value: '16', label: '交互组织与关节引擎' },
      { value: '15', label: '分区解剖章节' },
      { value: '6', label: '可拆解视觉图层' },
      { value: '3', label: '肌肉收缩模式' },
    ],
  },
  crossroads: {
    eyebrow: '选择你的观察视角',
    title: '同一套解剖引擎，三种专业切入镜头',
    subtitle:
      '随时在运动工作室中切换专业笔记视角，聚焦体表造型体块、运动训练力线或临床神经血供。',
    tracks: {
      artist: {
        badge: '造型与雕塑',
        title: '人体绘画与 3D 角色设计师',
        description:
          '一键开启几何体块简化层，对比不同关节角度下的轮廓残影，掌握肌腹隆起与肌腱收束的体表节奏。',
        cta: '查看造型视角',
      },
      sports: {
        badge: '训练与康复',
        title: '体能教练与物理治疗师',
        description:
          '直观对比向心发力、离心缓冲与等长锁定状态，配合实时张力百分比与力线矢量向学员秒级讲透动作原理。',
        cta: '分析力学矢量',
      },
      medical: {
        badge: '临床与教学',
        title: '医学生与解剖学讲师',
        description:
          '精准掌握标准拉丁学名、起止点锚位、神经支配节段、动脉血供以及膈肌/心肌自主周期机制。',
        cta: '研习起止点',
      },
    },
  },
  studio: {
    eyebrow: '实时交互运动工作室',
    title: '逐层剥离，观察组织如何产生运动',
    subtitle:
      '任选一块组织图版，拖动运动相位、切换向心/离心/等长物理模式，并自由开关起止点、力线与简化体块层。',
    libraryTitle: '组织与关节图谱库',
    searchPlaceholder: '搜索肌肉、关节、神经或痛点（如 肩峰撞击、崴脚、深蹲）...',
    emptySearch: '当前筛选条件下暂无匹配组织。',
    allCategories: '全部',
    chapterPrefix: '第',
    play: '播放',
    pause: '暂停',
    reset: '重置',
    speedLabel: '倍速',
    phaseLabel: '动作相位',
    contractionModeLabel: '收缩模式',
    autonomicNotice:
      '自主节律提示：该内脏器官由自主神经/起搏系统驱动，按真实生理节律持续循环，不适用随意离心或等长模式。',
    layersTitle: '诊断图层开关',
    telemetryTitle: '实时生物力学遥测',
    strainLabel: '实时张力负荷',
    attachmentsOrigin: '起点 Origin（近端固定锚点）',
    attachmentsInsertion: '止点 Insertion（远端牵拉点）',
    actionsTitle: '核心生理功能',
    nerveLabel: '神经支配',
    bloodLabel: '动脉血供',
    synergistsLabel: '协同肌群',
    antagonistsLabel: '拮抗肌群',
    analogyLabel: '力学类比',
    notesTitle: '三视角精讲笔记',
  },
  categories: {
    skeletal: '骨骼肌',
    joint: '关节力学',
    tendon: '肌腱与弹力',
    organ: '内脏器官',
    micro: '微观肌节',
  } satisfies Record<TissueCategory, string>,
  regions: {
    all: '全部 (16)',
    'neck-shoulder': '肩颈',
    'elbow-wrist': '肘腕',
    'spine-core': '脊柱核心',
    'hip-pelvis': '髋骨盆',
    knee: '膝',
    'ankle-foot': '踝足',
  } satisfies Record<'all' | JointRegion, string>,
  fieldManual: {
    eyebrow: '训练与康复便携实战手册 · 16 组引擎',
    title: '痛点快速检索与关节分区目录',
    searchPlaceholder:
      '输入肌肉名称、动作或痛点关键词（如：肩峰撞击 / 崴脚 / 深蹲 / 翼状肩 / 骨盆前倾 / 网球肘）...',
    clearFilters: '重置筛选',
    quickTagLabel: '高频临床场景直达',
    quickChips: [
      { label: '肩峰撞击', query: '肩峰撞击' },
      { label: '翼状肩', query: '翼状肩' },
      { label: '骨盆前倾', query: '骨盆前倾' },
      { label: '深蹲', query: '深蹲' },
      { label: '网球肘', query: '网球肘' },
      { label: '崴脚', query: '崴脚' },
    ],
    matchesCount: '组匹配图谱',
    emptyResults: '暂无匹配该关键词或关节分区的模型，请尝试重置筛选。',
    openInStudio: '进入工作室查看',
    freeBadge: '免费',
    proBadge: 'Pro',
  },
  fieldCard: {
    badge: '实践卡',
    title: '训练与康复实践卡',
    subtitle: '训练场 / 诊室随身查阅：体表触诊、代偿痛点、1分钟筛查与处方',
    mobileJumpLabel: '实践卡',
    palpationTitle: '体表触诊',
    painSignalsTitle: '常见代偿 / 痛点信号',
    screeningTitle: '1 分钟筛查测试',
    screeningProcedureLabel: '操作流程',
    screeningPositiveLabel: '阳性提示',
    prescriptionsTitle: '激活 / 强化 / 松解处方',
    dosageLabel: '建议剂量',
    cueLabel: '动作提示',
  },
  contractionModes: {
    concentric: {
      label: '向心收缩',
      short: '克服阻力缩短',
      description: '肌节横桥发力拉近起止点，肌腹隆起变粗并驱动关节向力线方向移动。',
    },
    eccentric: {
      label: '离心缓冲',
      short: '抗阻控制拉长',
      description: '肌纤维在张力持续保持的同时被外力拉长，用于制动减速与弹性储能。',
    },
    isometric: {
      label: '等长静力',
      short: '角度锁定高压',
      description: '关节角度保持固定，但神经募集与肌内张力达到持续高位以稳定姿态。',
    },
  } satisfies Record<
    ContractionMode,
    { label: string; short: string; description: string }
  >,
  layers: {
    originInsertion: {
      label: '起止点锚点',
      description: '蓝色标记起点（Origin），绿色标记止点（Insertion）',
    },
    vectors: {
      label: '力线矢量',
      description: '显示肌纤维合力牵拉方向与关节旋转力矩箭头',
    },
    onionSkin: {
      label: '运动残影',
      description: '叠加起始参考姿态虚影，直观对比位移幅度与轮廓变化',
    },
    simplifiedForm: {
      label: '几何体块',
      description: '面向绘画与雕塑的简化几何体面，快速把握空间穿插关系',
    },
    deepLayer: {
      label: '深层结构',
      description: '透视深层骨性标志、协同深肌以及血管神经走行路径',
    },
    labels: {
      label: '专业标注',
      description: '直接在解剖关键位点钉住双语结构名称与角度指示',
    },
  } satisfies Record<keyof LayerState, { label: string; description: string }>,
  inspectorTabs: {
    attachments: '起止与功能',
    mechanics: '力学剖析',
    notes: '分向笔记',
  },
  stepsPath: {
    eyebrow: '四步读图方法论',
    title: '60 秒建立任何解剖结构的空间直觉',
    subtitle:
      '告别死记硬背的枯燥表格，通过一套可复用的四步视觉秩序读懂每一块肌肉与器官。',
    steps: [
      {
        step: '01',
        title: '锁定起点与止点',
        description:
          '先看清组织在骨骼或筋膜上的两端锚点。把“止点拉向起点”，就能立刻推导出它的主要关节动作。',
      },
      {
        step: '02',
        title: '追踪力线与扭转',
        description:
          '观察肌束跨越关节轴的牵拉路径，包括胸大肌的肌腱翻转与前臂桡骨的斜向跨越。',
      },
      {
        step: '03',
        title: '切换三种收缩状态',
        description:
          '对比向心鼓起、离心拉长制动与等长刚性锁定，理解“关节角度”与“肌肉张力”为何并不等同。',
      },
      {
        step: '04',
        title: '剥离图层与几何化',
        description:
          '随时叠加几何体块辅助造型，或透视深层神经血管理解临床压迫与损伤机制。',
      },
    ],
  },
  curriculum: {
    eyebrow: '系统化章节图谱',
    title: '从微观肌节到头面颅骨：15 章完整路径',
    subtitle:
      '点击任意章节卡片，即可直接跳转并在运动工作室中加载该章节的标志性交互组织。',
    videosLabel: '动态图版',
    platesLabel: '精绘剖面',
    openChapter: '打开代表组织',
  },
  methodology: {
    eyebrow: '视觉教学原则',
    title: '兼顾艺术级清晰度与临床级解剖严谨性',
    pillars: [
      {
        code: '01',
        title: '统一色彩语义系统',
        description:
          '全站统一以蓝色代表起点、绿色代表止点、深绯红色实时映射肌肉收缩张力强度。',
      },
      {
        code: '02',
        title: '宏观动作贯通微观肌节',
        description:
          '将体表二头肌、小腿三头肌的鼓起与回弹，直接溯源至肌节内部肌动蛋白与肌球蛋白的横桥滑行。',
      },
      {
        code: '03',
        title: '区分随意肌与自主器官',
        description:
          '骨骼肌支持向心/离心/等长对比，而膈肌与心肌严格遵循真实吸呼气与心动周期节律。',
      },
      {
        code: '04',
        title: '中英双语与拉丁学名同步',
        description:
          '一键切换简体中文与英文专业术语，并保留标准国际拉丁解剖学名以便学术查阅。',
      },
    ],
  },
  useCases: {
    eyebrow: '核心适用人群',
    title: '横跨艺术造型、运动康复与医学教育的日常工具',
    cards: [
      {
        role: '人体画师与 3D 角色雕刻师',
        headline: '精准拿捏任何动态下的体表体积迁移',
        points: [
          '一键叠加几何体块简化层，快速抓准肩胸与四肢的穿插块面',
          '利用运动残影直观对比屈伸、旋前旋后时轮廓线的变化',
          '美术笔记直接点出腋前壁、腘窝、跟腱凹槽等关键体表标志',
        ],
      },
      {
        role: '体能教练与物理治疗师',
        headline: '几秒钟向学员和患者讲透发力与代偿',
        points: [
          '直观区分向心推进发力与离心减速控制，避免“只练缩短不练缓冲”',
          '清晰展示主动肌、协同肌与拮抗肌在关节周围的力学制衡',
          '涵盖跟腱弹性储能、360°腹内压核心稳定与肩肱节律',
        ],
      },
      {
        role: '医学生与解剖学教师',
        headline: '将枯燥起止点背诵转化为空间力学理解',
        points: [
          '完整收录拉丁学名、颈腰神经根节段与主要供血动脉',
          '每块组织均附带高发损伤、神经卡压与临床体征提示',
          '内含胸腹膈肌升降穹顶与心脏瓣膜单向射血动态剖面',
        ],
      },
    ],
  },
  plans: {
    eyebrow: '开放体验与永久买断方案',
    title: '3 组核心肌肉免费体验，一次买断永久解锁全库',
    subtitle: '无月费订阅绑架，提供 ¥19 14 天冲刺卡、¥99 永久买断与 ¥249 创作者/团队版。',
    tiers: [
      {
        name: 'Free 免费体验版',
        price: '¥0',
        period: '永久免费',
        badge: '免登录体验',
        description: '免费体验 3 组核心骨骼肌引擎 + 全 16 组实践卡与 15 章课程地图。',
        features: [
          '3 套免费交互引擎（肱二头肌 / 胸大肌 / 旋前圆肌）免登录体验',
          '全部 16 组训练与康复实践卡（触诊 / 筛查 / 处方）',
          '中英双语、拉丁学名切换与离线 PWA 便携手册',
        ],
        cta: '免费进入工作室',
        highlighted: false,
      },
      {
        name: 'Pro 永久买断版',
        price: '¥99',
        period: '一次买断',
        badge: '推荐 · 永久买断',
        description: '解锁全部 16 组实时引擎（3 免费 + 13 Pro）、6 大图层与高清导出；另有 14 天冲刺卡 ¥19。',
        features: [
          '解锁全部 16 套交互引擎（含 13 组 Pro 关节复合体与深层图版）',
          '6 项诊断图层、向心/离心/等长模式与实时遥测',
          '无水印高清 PNG & 纯净 SVG 导出（可选 14 天期末冲刺 ¥19）',
        ],
        cta: '立即开通 Pro',
        highlighted: true,
      },
      {
        name: 'Creator 创作者 / 团队版',
        price: '¥249',
        period: '一次买断',
        badge: '创作者与教学',
        description: '面向专业讲师、康复中心、创作者与教研室多席位协作。',
        features: [
          '包含 Pro 永久版全部 16 组动效、实践卡与双设备支持',
          '课堂大屏投影、网课与短视频商用授权',
          '新肌群与关节病例优先点单制作及多席位批量开通',
        ],
        cta: '开通创作者版',
        highlighted: false,
      },
    ],
  },
  footer: {
    tagline: 'AnatoFlow 肌动流 — 为艺术造型、运动康复与医学教育打造的实时人体运动解剖图谱。',
    rights: '© 2026 AnatoFlow. 仅供教育与解剖可视化参考。',
    langNote: '支持 EN / 简体中文 实时切换',
  },
};

export const UI_TEXT = {
  en,
  zh,
} as const;

export type UiText = typeof en;
