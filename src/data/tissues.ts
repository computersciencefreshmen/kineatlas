import type { ContractionMode, TissueId, TissueSpec } from '../types/anatomy';
import { getContractionLevel, getTensionIntensity, lerp } from '../utils/kinematics';

export const TISSUES: TissueSpec[] = [
  {
    id: 'biceps-brachii',
    category: 'skeletal',
    chapterId: 7,
    name: {
      en: 'Biceps Brachii',
      zh: '肱二头肌',
    },
    latinName: 'Musculus biceps brachii',
    tagline: {
      en: 'Two-headed supinator & elbow flexor bridging scapula to radius',
      zh: '跨越肩肘双关节的双头肌：前臂旋后与屈肘主力',
    },
    tissueTypeLabel: {
      en: 'Fusiform Skeletal Muscle',
      zh: '梭形骨骼肌',
    },
    supportsContractionModes: true,
    origin: [
      {
        en: 'Short head: Apex of coracoid process of scapula',
        zh: '短头：肩胛骨喙突尖端',
      },
      {
        en: 'Long head: Supraglenoid tubercle of scapula (via intertubercular groove)',
        zh: '长头：肩胛骨盂上结节（经结节间沟下行）',
      },
    ],
    insertion: [
      {
        en: 'Radial tuberosity (posterior aspect)',
        zh: '桡骨粗隆（后侧面）',
      },
      {
        en: 'Bicipital aponeurosis (lacertus fibrosus) into medial forearm fascia',
        zh: '肱二头肌腱膜（纤维膜）移行至前臂内侧深筋膜',
      },
    ],
    actions: [
      {
        en: 'Supinates the forearm (most powerfully with elbow flexed ~90°)',
        zh: '使前臂旋后（屈肘约90°时力矩最大）',
      },
      {
        en: 'Flexes the elbow joint across supinated and neutral grips',
        zh: '屈曲肘关节（旋后位与中立位尤佳）',
      },
      {
        en: 'Assists shoulder flexion and stabilizes humeral head anteriorly',
        zh: '辅助肩关节前屈，并从前方稳定肱骨头',
      },
    ],
    innervation: {
      en: 'Musculocutaneous nerve (C5–C6)',
      zh: '肌皮神经（C5–C6）',
    },
    bloodSupply: {
      en: 'Muscular branches of the brachial artery',
      zh: '肱动脉肌支',
    },
    synergists: {
      en: 'Brachialis, brachioradialis, supinator, anterior deltoid',
      zh: '肱肌、肱桡肌、旋后肌、三角肌前束',
    },
    antagonists: {
      en: 'Triceps brachii (extension), pronator teres & quadratus (pronation)',
      zh: '肱三头肌（伸肘）、旋前圆肌与旋前方肌（前臂旋前）',
    },
    mechanicalAnalogy: {
      en: 'A twin-cable winch wrapping around a rotating cylinder: pulling the radial tuberosity first unwraps the radius into supination, then hinges the forearm upward.',
      zh: '像绕在旋转轴上的双缆绞盘：牵拉桡骨粗隆时先将前臂“拧回”旋后位，再拉起前臂完成屈肘。',
    },
    notes: {
      artist: {
        en: 'In supination the belly peaks high and tight toward the shoulder; in pronation it elongates and flattens while the brachioradialis wedges over the elbow crease.',
        zh: '前臂旋后时肌腹高耸并向近端聚拢；旋前时肌腹被拉长变平，同时肱桡肌在肘窝外侧楔入形成台阶感。',
      },
      sports: {
        en: 'Combine supinated curls with eccentric lowering to load both heads; shoulder extension (incline curls) pre-stretches the long head across the glenohumeral joint.',
        zh: '结合旋后弯举与慢速离心下放可充分刺激双头；上斜弯举使肩后伸，可对长头施加额外预拉长。',
      },
      medical: {
        en: 'Long head tendonitis presents with anterior shoulder tenderness in the bicipital groove; proximal rupture produces the classic distal "Popeye" bulge.',
        zh: '长头腱炎常在结节间沟处出现压痛；近端长头腱断裂时，远端肌腹回缩形成典型“大力水手征”。',
      },
    },
    telemetry: {
      metricLabel: { en: 'Elbow Flexion', zh: '屈肘角度' },
      metricValue: (phase: number, mode: ContractionMode) => {
        const level = getContractionLevel(phase, mode);
        return `${Math.round(lerp(16, 134, level))}°`;
      },
      stateLabel: (phase: number, mode: ContractionMode) => {
        const level = getContractionLevel(phase, mode);
        if (mode === 'isometric') return { en: 'Isometric Peak Hold', zh: '等长张力锁定' };
        if (mode === 'eccentric') return { en: 'Controlled Lengthening', zh: '离心控制下放' };
        return level > 0.55
          ? { en: 'Peak Concentric Bulge', zh: '向心收缩峰值' }
          : { en: 'Supinating & Flexing', zh: '旋后屈肘启动' };
      },
      strainPercent: (phase: number, mode: ContractionMode) =>
        Math.round(getTensionIntensity(phase, mode) * 100),
    },
  },
  {
    id: 'pectoralis-major',
    category: 'skeletal',
    chapterId: 6,
    name: {
      en: 'Pectoralis Major',
      zh: '胸大肌',
    },
    latinName: 'Musculus pectoralis major',
    tagline: {
      en: 'Convergent fan with twisted tendon crossing clavicle & sternum to humerus',
      zh: '扇形会聚与“扭转肌腱”结构：连接锁骨胸骨与肱骨',
    },
    tissueTypeLabel: {
      en: 'Convergent Skeletal Muscle',
      zh: '会聚型骨骼肌',
    },
    supportsContractionModes: true,
    origin: [
      {
        en: 'Clavicular head: Medial half of anterior clavicle',
        zh: '锁骨部：锁骨内侧半前面',
      },
      {
        en: 'Sternocostal head: Anterior sternum & costal cartilages 1–6',
        zh: '胸肋部：胸骨前面及第1–6肋软骨',
      },
      {
        en: 'Abdominal part: Aponeurosis of external oblique',
        zh: '腹部：腹外斜肌腱膜前层',
      },
    ],
    insertion: [
      {
        en: 'Crest of greater tubercle (lateral lip of intertubercular sulcus) of humerus',
        zh: '肱骨大结节嵴（结节间沟外侧唇）',
      },
    ],
    actions: [
      {
        en: 'Horizontal adduction and internal rotation of the humerus',
        zh: '使肱骨水平内收与内旋',
      },
      {
        en: 'Clavicular head flexes the arm; sternocostal head extends a flexed arm',
        zh: '锁骨部协助屈肩；胸肋部将高举的手臂向下伸展拉回',
      },
    ],
    innervation: {
      en: 'Lateral pectoral nerve (C5–C7) & medial pectoral nerve (C8–T1)',
      zh: '胸外侧神经（C5–C7）与胸内侧神经（C8–T1）',
    },
    bloodSupply: {
      en: 'Pectoral branch of thoracoacromial artery & internal thoracic perforators',
      zh: '胸肩峰动脉胸肌支及胸廓内动脉穿支',
    },
    synergists: {
      en: 'Anterior deltoid, coracobrachialis, subscapularis, latissimus dorsi (adduction)',
      zh: '三角肌前束、喙肱肌、肩胛下肌、背阔肌（内收）',
    },
    antagonists: {
      en: 'Posterior deltoid, infraspinatus, teres minor, middle trapezius & rhomboids',
      zh: '三角肌后束、冈下肌、小圆肌、中斜方肌与菱形肌',
    },
    mechanicalAnalogy: {
      en: 'A 180°-twisted sail sheet: abdominal fibers fold underneath clavicular fibers before anchoring, keeping every strand equal in length when the arm raises overhead.',
      zh: '像翻转180°的风帆：下部肌纤维向上折叠穿行于锁骨部深面，保证手臂高举过顶时各束纤维同步展开而不过度撕扯。',
    },
    notes: {
      artist: {
        en: 'Think of the chest as two stacked beveled plates curving around a barrel ribcage; the lower tendon twist creates the crisp anterior axillary fold when the arm lifts.',
        zh: '将胸大肌视为包裹圆桶胸廓的两块斜切体积块；抬臂时远端扭转肌腱形成锐利的腋前壁折线。',
      },
      sports: {
        en: 'Align pressing angles with fiber direction: incline targets upper clavicular fibers, flat targets mid-sternal fibers, and dips/decline bias the lower costal fan.',
        zh: '推举轨迹应顺应肌纤维走向：上斜对准锁骨束，平板主导胸肋中束，双杠臂屈伸激活下部肋骨束。',
      },
      medical: {
        en: 'Distal avulsion near the humeral crest typically happens during heavy eccentric bench press, causing loss of the anterior axillary fold contour.',
        zh: '远端止点撕脱多发生于大重量离心卧推瞬间，临床表现为腋前皱襞轮廓消失与内收无力。',
      },
    },
    telemetry: {
      metricLabel: { en: 'Horizontal Adduction', zh: '水平内收角' },
      metricValue: (phase: number, mode: ContractionMode) => {
        const level = getContractionLevel(phase, mode);
        return `${Math.round(lerp(-22, 104, level))}°`;
      },
      stateLabel: (phase: number, mode: ContractionMode) => {
        const level = getContractionLevel(phase, mode);
        if (mode === 'isometric') return { en: 'Mid-Chest Squeeze Hold', zh: '中缝等长挤压' };
        if (mode === 'eccentric') return { en: 'Loaded Thoracic Stretch', zh: '离心负重拉伸' };
        return level > 0.6
          ? { en: 'Full Adduction & Twist', zh: '完全内收与内旋' }
          : { en: 'Sternal Line Drive', zh: '胸骨力线启动' };
      },
      strainPercent: (phase: number, mode: ContractionMode) =>
        Math.round(getTensionIntensity(phase, mode) * 100),
    },
  },
  {
    id: 'forearm-pronation',
    category: 'joint',
    chapterId: 8,
    name: {
      en: 'Forearm Pronation & Supination',
      zh: '前臂旋前与旋后',
    },
    latinName: 'Articulatio radioulnaris · M. pronator teres / supinator',
    tagline: {
      en: 'Radius pivoting diagonally across a stationary ulna around a single rotational axis',
      zh: '尺骨稳定为轴、桡骨斜向跨越翻腕的螺旋关节机制',
    },
    tissueTypeLabel: {
      en: 'Pivot Joint & Rotator Pair',
      zh: '车轴关节与旋转肌对',
    },
    supportsContractionModes: true,
    origin: [
      {
        en: 'Pronator teres: Medial epicondyle of humerus & coronoid process of ulna',
        zh: '旋前圆肌：肱骨内上髁及尺骨冠突',
      },
      {
        en: 'Supinator: Lateral epicondyle of humerus & supinator crest of ulna',
        zh: '旋后肌：肱骨外上髁及尺骨旋后肌嵴',
      },
    ],
    insertion: [
      {
        en: 'Pronator teres: Middle lateral shaft of radius (pronator tuberosity)',
        zh: '旋前圆肌：桡骨体中部外侧面（旋前肌粗隆）',
      },
      {
        en: 'Supinator: Proximal lateral, posterior & anterior thirds of radius',
        zh: '旋后肌：桡骨近端外、后、前面上1/3',
      },
    ],
    actions: [
      {
        en: 'Pronation: Radius swings anteriorly and diagonally over the ulna (~85°)',
        zh: '旋前：桡骨远端向前内侧翻转，交叉跨过尺骨（约85°）',
      },
      {
        en: 'Supination: Radius uncrosses back parallel to the ulna (~85°)',
        zh: '旋后：桡骨复位并与尺骨恢复平行排列（约85°）',
      },
    ],
    innervation: {
      en: 'Median nerve (pronators, C6–T1) & posterior interosseous nerve (supinator, C6–C7)',
      zh: '正中神经（旋前肌群，C6–T1）与骨间后神经（旋后肌，C6–C7）',
    },
    bloodSupply: {
      en: 'Ulnar, radial & anterior/posterior interosseous arteries',
      zh: '尺动脉、桡动脉及骨间前/后动脉',
    },
    synergists: {
      en: 'Pronator quadratus (pronation); biceps brachii (high-torque supination)',
      zh: '旋前方肌（协同旋前）；肱二头肌（强力旋后）',
    },
    antagonists: {
      en: 'Pronator teres/quadratus directly oppose supinator & biceps brachii',
      zh: '旋前圆肌/旋前方肌与旋后肌/肱二头肌互为拮抗对',
    },
    mechanicalAnalogy: {
      en: 'Two parallel rails where one rail (the radius) swings around an oblique axle running from the capitulum to the ulnar head, flipping the palm without moving the elbow.',
      zh: '两根原本平行的导轨中，桡骨围绕“肱骨小头—尺骨头”斜轴画弧摆动，使手掌无需摆动肘部即可完成170°翻转。',
    },
    notes: {
      artist: {
        en: 'Never draw forearm muscles straight like cylinders—trace the diagonal crossing of the radius so the wrist silhouette visibly twists from wide-flat to narrow-tilted.',
        zh: '切勿把前臂画成僵直圆柱：抓住桡骨斜跨尺骨的瞬间，腕部轮廓会从宽平瞬间翻转为斜切窄面。',
      },
      sports: {
        en: 'Tennis serves, baseball pitches, and kettlebell cleans rely on rapid pronation-supination torque; weak pronator teres overloads the medial ulnar collateral ligament.',
        zh: '网球发球、棒球投掷与壶铃翻腕高度依赖快速旋转力矩；旋前圆肌力量不足会增加肘内侧副韧带负荷。',
      },
      medical: {
        en: 'Median nerve entrapment between the two heads of pronator teres causes pronator syndrome; posterior interosseous nerve compression under the arcade of Frohse affects supinator.',
        zh: '正中神经穿行旋前圆肌两头间可引发旋前圆肌综合征；骨间后神经在Frohse弓受压则伴随旋后肌区痛与伸指无力。',
      },
    },
    telemetry: {
      metricLabel: { en: 'Forearm Rotation', zh: '前臂旋转角' },
      metricValue: (phase: number, mode: ContractionMode) => {
        const level = getContractionLevel(phase, mode);
        const deg = Math.round(lerp(-85, 85, level));
        return deg >= 0 ? `+${deg}° PRO` : `${deg}° SUP`;
      },
      stateLabel: (phase: number, mode: ContractionMode) => {
        const level = getContractionLevel(phase, mode);
        if (mode === 'isometric') return { en: 'Locked Mid-Torque', zh: '中立位抗旋锁定' };
        if (mode === 'eccentric') return { en: 'Resisting Unwind', zh: '离心抗旋回正' };
        return level > 0.55
          ? { en: 'Radius Crossed (Pronated)', zh: '桡骨交叉（旋前）' }
          : { en: 'Bones Parallel (Supinated)', zh: '双骨平行（旋后）' };
      },
      strainPercent: (phase: number, mode: ContractionMode) =>
        Math.round(getTensionIntensity(phase, mode) * 100),
    },
  },
  {
    id: 'deltoid-shoulder',
    category: 'skeletal',
    chapterId: 5,
    name: {
      en: 'Deltoid Shoulder Complex',
      zh: '三角肌肩部复合体',
    },
    latinName: 'Musculus deltoideus',
    tagline: {
      en: 'Three-headed multipennate cap wrapping clavicle, acromion & scapular spine',
      zh: '前中后三束羽状肌帽：包覆锁骨、肩峰与肩胛冈的立体肩甲',
    },
    tissueTypeLabel: {
      en: 'Multipennate & Fusiform Cap',
      zh: '三束复合骨骼肌',
    },
    supportsContractionModes: true,
    origin: [
      {
        en: 'Anterior head: Lateral third of clavicle',
        zh: '前束：锁骨外侧1/3前缘',
      },
      {
        en: 'Lateral head: Lateral margin & superior surface of acromion',
        zh: '中束：肩峰外侧缘及上面',
      },
      {
        en: 'Posterior head: Inferior lip of spine of scapula',
        zh: '后束：肩胛冈下唇',
      },
    ],
    insertion: [
      {
        en: 'Deltoid tuberosity on lateral midshaft of humerus',
        zh: '肱骨体中段外侧三角肌粗隆',
      },
    ],
    actions: [
      {
        en: 'Lateral head abducts the arm from ~15° to 90°+ (assisted by upward scapular rotation)',
        zh: '中束主导肩外展（约15°–90°以上，配合肩胛骨上回旋）',
      },
      {
        en: 'Anterior head flexes & internally rotates; posterior head extends & externally rotates',
        zh: '前束司屈肩与内旋；后束司伸肩与外旋',
      },
    ],
    innervation: {
      en: 'Axillary nerve (C5–C6)',
      zh: '腋神经（C5–C6）',
    },
    bloodSupply: {
      en: 'Posterior circumflex humeral artery & deltoid branch of thoracoacromial artery',
      zh: '旋肱后动脉及胸肩峰动脉三角肌支',
    },
    synergists: {
      en: 'Supraspinatus (initiates 0°–15° abduction), upper trapezius & serratus anterior',
      zh: '冈上肌（启动0°–15°外展）、上斜方肌与前锯肌',
    },
    antagonists: {
      en: 'Latissimus dorsi, teres major & pectoralis major (humeral adduction)',
      zh: '背阔肌、大圆肌与胸大肌（肩内收）',
    },
    mechanicalAnalogy: {
      en: 'Three guy-wires radiating off a curved shelf (acromion) to a single peg on the humerus: multipennate central fibers pack short, high-force strands to hoist the entire arm lever.',
      zh: '从弧形屋檐（肩峰与锁骨）垂向肱骨锚点的三向拉索：中束采用短而密集的多羽状纤维，专门提供举起整条手臂的爆发力。',
    },
    notes: {
      artist: {
        en: 'Never draw the shoulder as a simple sphere—divide it into three interlocking teardrop planes whose wedge tip dives cleanly between biceps and triceps.',
        zh: '不要把肩膀画成圆球：将其拆成三块相互咬合的泪滴状斜面，下端楔入肱二头肌与肱三头肌之间。',
      },
      sports: {
        en: 'Because the lateral deltoid peaks around 60°–90° of abduction, lateral raises in the scapular plane (~30° forward) maximize torque while sparing the subacromial space.',
        zh: '中束外展力矩在60°–90°达到高峰；沿肩胛平面（前倾约30°）侧平举既能最大化发力，又避免肩峰下撞击。',
      },
      medical: {
        en: 'Axillary nerve injury from surgical neck humeral fracture or inferior shoulder dislocation flattens the lateral shoulder contour and causes regimental badge sensory loss.',
        zh: '肱骨外科颈骨折或肩关节下脱位易损伤腋神经，导致“方肩畸形”及三角肌外侧“徽章区”感觉减退。',
      },
    },
    telemetry: {
      metricLabel: { en: 'Shoulder Abduction', zh: '肩外展角度' },
      metricValue: (phase: number, mode: ContractionMode) => {
        const level = getContractionLevel(phase, mode);
        return `${Math.round(lerp(12, 115, level))}°`;
      },
      stateLabel: (phase: number, mode: ContractionMode) => {
        const level = getContractionLevel(phase, mode);
        if (mode === 'isometric') return { en: '90° Abduction Hold', zh: '水平位等长悬停' };
        if (mode === 'eccentric') return { en: 'Controlled Arm Descent', zh: '离心缓降控制' };
        return level > 0.6
          ? { en: 'Multipennate Peak Lift', zh: '羽状中束全力抬举' }
          : { en: 'Supraspinatus Handoff', zh: '冈上肌启动接力' };
      },
      strainPercent: (phase: number, mode: ContractionMode) =>
        Math.round(getTensionIntensity(phase, mode) * 100),
    },
  },
  {
    id: 'hamstrings',
    category: 'skeletal',
    chapterId: 11,
    name: {
      en: 'Posterior Thigh Hamstrings',
      zh: '腘绳肌群（股后肌群）',
    },
    latinName: 'Musculi ischiocrurales',
    tagline: {
      en: 'Bi-articular posterior chain cables driving hip extension & knee flexion',
      zh: '跨越髋膝的双关节后链缆索：主导伸髋推进与屈膝制动',
    },
    tissueTypeLabel: {
      en: 'Bi-Articular Skeletal Group',
      zh: '双关节骨骼肌群',
    },
    supportsContractionModes: true,
    origin: [
      {
        en: 'Ischial tuberosity (long head of biceps femoris, semitendinosus, semimembranosus)',
        zh: '坐骨结节（股二头肌长头、半腱肌、半膜肌）',
      },
      {
        en: 'Lateral lip of linea aspera of femur (short head of biceps femoris)',
        zh: '股骨粗线外侧唇（股二头肌短头）',
      },
    ],
    insertion: [
      {
        en: 'Biceps femoris: Head of fibula (lateral knee)',
        zh: '股二头肌：腓骨头（膝外侧）',
      },
      {
        en: 'Semitendinosus & semimembranosus: Pes anserinus & posterior medial tibial condyle',
        zh: '半腱肌与半膜肌：胫骨近端内侧鹅足及内侧髁后面',
      },
    ],
    actions: [
      {
        en: 'Extends the hip during sprinting, hinging, and standing from deep flexion',
        zh: '冲刺蹬地与髋铰链动作中的强力伸髋',
      },
      {
        en: 'Flexes the knee and rotates the tibia (lateral via biceps femoris, medial via semitendinosus/membranosus)',
        zh: '屈曲膝关节并微调胫骨旋转（外侧股二头肌外旋，内侧半腱半膜肌内旋）',
      },
    ],
    innervation: {
      en: 'Tibial division of sciatic nerve (L5–S2); common fibular division to biceps short head',
      zh: '坐骨神经胫神经支（L5–S2）；股二头肌短头由腓总神经支支配',
    },
    bloodSupply: {
      en: 'Perforating branches of profunda femoris & inferior gluteal arteries',
      zh: '股深动脉穿支及臀下动脉',
    },
    synergists: {
      en: 'Gluteus maximus (hip extension), gastrocnemius & sartorius (knee flexion)',
      zh: '臀大肌（伸髋）、腓肠肌与缝匠肌（屈膝）',
    },
    antagonists: {
      en: 'Quadriceps femoris (knee extension), iliopsoas & rectus femoris (hip flexion)',
      zh: '股四头肌（伸膝）、髂腰肌与股直肌（屈髋）',
    },
    mechanicalAnalogy: {
      en: 'Twin suspension cables straddling the back of the knee: because they cross two joints, flexing the hip while extending the knee stretches both ends simultaneously.',
      zh: '跨过膝后方的双侧悬索：同时横跨髋与膝，一旦屈髋又伸膝，两端同步被拉长而产生极高张力。',
    },
    notes: {
      artist: {
        en: 'Above the knee, the lateral biceps tendon and medial semitendinosus/semimembranosus cords diverge like an inverted V, framing the hollow diamond of the popliteal fossa.',
        zh: '在膝关节后上方，外侧股二头肌腱与内侧半腱肌腱向两侧分叉成倒“V”形，框出菱形腘窝凹陷。',
      },
      sports: {
        en: 'Most sprint hamstring strains occur in late swing phase during high-velocity eccentric deceleration; Nordic hamstring curls build protective eccentric fascicle length.',
        zh: '短跑拉伤多发生在摆动末期高速离心减速阶段；北欧挺（Nordic Curl）可有效延长肌束耐受度。',
      },
      medical: {
        en: 'Tight hamstrings posteriorly tilt the pelvis when seated or bending; proximal avulsion from the ischial tuberosity presents with deep gluteal-fold bruising.',
        zh: '腘绳肌过紧会牵拉坐骨结节导致骨盆后倾；近端坐骨结节撕脱伤常伴臀沟深部淤血与坐姿剧痛。',
      },
    },
    telemetry: {
      metricLabel: { en: 'Knee Flexion', zh: '屈膝角度' },
      metricValue: (phase: number, mode: ContractionMode) => {
        const level = getContractionLevel(phase, mode);
        return `${Math.round(lerp(8, 126, level))}°`;
      },
      stateLabel: (phase: number, mode: ContractionMode) => {
        const level = getContractionLevel(phase, mode);
        if (mode === 'isometric') return { en: 'Isometric Bridge Lock', zh: '臀桥等长锁紧' };
        if (mode === 'eccentric') return { en: 'Late-Swing Deceleration', zh: '摆动末期离心制动' };
        return level > 0.6
          ? { en: 'Popliteal Cord Peak', zh: '腘窝肌腱显形峰值' }
          : { en: 'Hip Hinge Initiation', zh: '伸髋铰链发力' };
      },
      strainPercent: (phase: number, mode: ContractionMode) =>
        Math.round(getTensionIntensity(phase, mode) * 100),
    },
  },
  {
    id: 'core-spine',
    category: 'skeletal',
    chapterId: 4,
    name: {
      en: 'Core Cylinder & Spine Chain',
      zh: '核心腹壁柱与脊柱链',
    },
    latinName: 'M. rectus abdominis · M. transversus abdominis · M. erector spinae',
    tagline: {
      en: 'Anterior flexors, deep transverse corset & posterior spinal column stabilizers',
      zh: '前侧屈曲肌、深层腹横肌束腰与后侧竖脊肌构成的稳定力学柱',
    },
    tissueTypeLabel: {
      en: 'Segmented Axial Stabilizer',
      zh: '分节中轴稳定肌群',
    },
    supportsContractionModes: true,
    origin: [
      {
        en: 'Rectus abdominis: Pubic crest & pubic symphysis',
        zh: '腹直肌：耻骨嵴与耻骨联合前面',
      },
      {
        en: 'Transversus abdominis: Thoracolumbar fascia, iliac crest & costal cartilages 7–12',
        zh: '腹横肌：胸腰筋膜、髂嵴及第7–12肋软骨内面',
      },
    ],
    insertion: [
      {
        en: 'Rectus abdominis: Xiphoid process & costal cartilages 5–7 (divided by tendinous intersections)',
        zh: '腹直肌：剑突及第5–7肋软骨（被3–4条腱划分隔）',
      },
      {
        en: 'Transversus abdominis: Linea alba & pubic crest via conjoint aponeurosis',
        zh: '腹横肌：经联合腱膜止于腹白线与耻骨嵴',
      },
    ],
    actions: [
      {
        en: 'Flexes the lumbar/thoracic spine and posteriorly tilts the pelvis',
        zh: '屈曲胸腰段脊柱并使骨盆后倾',
      },
      {
        en: 'Compresses abdominal viscera to build hydraulic intra-abdominal pressure (IAP)',
        zh: '向心收紧腹腔形成液压式腹内压（IAP），刚性支撑腰椎',
      },
    ],
    innervation: {
      en: 'Thoracoabdominal nerves (T7–T11), subcostal nerve (T12) & L1 branches',
      zh: '胸腹神经（T7–T11）、肋下神经（T12）及L1分支',
    },
    bloodSupply: {
      en: 'Superior & inferior epigastric arteries; lumbar segmental arteries',
      zh: '腹壁上动脉、腹壁下动脉及腰动脉节段支',
    },
    synergists: {
      en: 'External & internal obliques, diaphragm (top lid), pelvic floor (bottom lid)',
      zh: '腹外/内斜肌、膈肌（顶盖）与盆底肌（底托）',
    },
    antagonists: {
      en: 'Erector spinae & multifidus (spinal extension & anterior pelvic tilt)',
      zh: '竖脊肌与多裂肌（伸展脊柱与骨盆前倾）',
    },
    mechanicalAnalogy: {
      en: 'A pressurized soda can: rigid thoracic cage on top, pelvic bowl on bottom, and a pressurized muscular hoop converting soft visceral volume into a load-bearing spinal column.',
      zh: '如同一个加压铝罐：上方是胸廓、下方是骨盆，环绕腹壁收紧后将内部压力转化为支撑脊柱抗弯折的液压柱。',
    },
    notes: {
      artist: {
        en: 'Rectus abdominis segments curve over the lower rib flare and taper cleanly toward the pubis; always wrap the tendinous intersections around a curved egg-shaped barrel rather than flat boxes.',
        zh: '腹直肌腱划顺着胸廓下缘与卵形腹腔曲面弯曲，下端向耻骨显著收窄，切忌画成平面方格。',
      },
      sports: {
        en: 'True core training pairs 360° diaphragmatic bracing with anti-rotation and anti-extension control, transmitting ground force efficiently from hips to shoulders.',
        zh: '高效核心训练强调360°腹压支撑与抗伸展/抗旋转能力，使下肢蹬地力量无损传导至上肢。',
      },
      medical: {
        en: 'Delayed transversus abdominis feed-forward activation correlates with segmental lumbar instability; diastasis recti widens the linea alba midline.',
        zh: '腹横肌前馈激活延迟常与腰椎节段失稳相关；腹白线过度牵拉分离则形成腹直肌分离。',
      },
    },
    telemetry: {
      metricLabel: { en: 'Trunk Flexion / IAP', zh: '躯干屈曲 / 腹压' },
      metricValue: (phase: number, mode: ContractionMode) => {
        const level = getContractionLevel(phase, mode);
        const tension = getTensionIntensity(phase, mode);
        return `${Math.round(lerp(0, 36, level))}° · ${Math.round(lerp(4, 18, tension))} kPa`;
      },
      stateLabel: (phase: number, mode: ContractionMode) => {
        const level = getContractionLevel(phase, mode);
        if (mode === 'isometric') return { en: '360° Braced Cylinder', zh: '360°等长液压支撑' };
        if (mode === 'eccentric') return { en: 'Controlled Spinal Unroll', zh: '脊柱离心逐节伸展' };
        return level > 0.55
          ? { en: 'Peak Segmental Crunch', zh: '腹壁节段充分卷曲' }
          : { en: 'Transversus Corset Engage', zh: '腹横肌束腰预紧' };
      },
      strainPercent: (phase: number, mode: ContractionMode) =>
        Math.round(getTensionIntensity(phase, mode) * 100),
    },
  },
  {
    id: 'achilles-tendon',
    category: 'tendon',
    chapterId: 12,
    name: {
      en: 'Achilles Tendon & Triceps Surae',
      zh: '跟腱与小腿三头肌',
    },
    latinName: 'Tendo calcaneus · M. triceps surae',
    tagline: {
      en: 'Thickest collagen spring in the human body storing elastic recoil at the heel',
      zh: '人体最粗壮的胶原弹力弹簧：将肌力转为跟骨跖屈与奔跑回弹',
    },
    tissueTypeLabel: {
      en: 'Elastic Collagen Tendon',
      zh: '高弹力胶原肌腱',
    },
    supportsContractionModes: true,
    origin: [
      {
        en: 'Gastrocnemius: Medial & lateral femoral condyles (crosses knee)',
        zh: '腓肠肌：股骨内、外侧髁后面（跨过膝关节）',
      },
      {
        en: 'Soleus: Soleal line of tibia & posterior head/shaft of fibula',
        zh: '比目鱼肌：胫骨比目鱼肌线及腓骨头/体后面',
      },
    ],
    insertion: [
      {
        en: 'Posterior surface of calcaneal tuberosity (twisting ~90° distally)',
        zh: '跟骨结节后面中下部（下行时纤维外旋约90°）',
      },
    ],
    actions: [
      {
        en: 'Transmits triceps surae force to plantarflex the ankle against body weight',
        zh: '传导小腿三头肌拉力，完成强力踝跖屈与踮脚推进',
      },
      {
        en: 'Stores and returns up to ~35% of mechanical stride energy via elastic stretch-shortening',
        zh: '通过拉长-缩短周期储存并释放步态与跳跃中约35%的弹性势能',
      },
    ],
    innervation: {
      en: 'Tibial nerve (S1–S2) activating gastrocnemius and soleus motor units',
      zh: '胫神经（S1–S2）支配腓肠肌与比目鱼肌收缩',
    },
    bloodSupply: {
      en: 'Posterior tibial & fibular arteries (notable hypovascular zone 2–6 cm above heel)',
      zh: '胫后动脉与腓动脉（跟骨止点上方2–6 cm为相对少血供区）',
    },
    synergists: {
      en: 'Plantaris, tibialis posterior, fibularis longus & brevis, flexor hallucis longus',
      zh: '跖肌、胫骨后肌、腓骨长/短肌、踇长屈肌',
    },
    antagonists: {
      en: 'Tibialis anterior, extensor digitorum longus & extensor hallucis longus (dorsiflexion)',
      zh: '胫骨前肌、趾长伸肌与踇长伸肌（踝背屈）',
    },
    mechanicalAnalogy: {
      en: 'A braided bowstring anchored to a rear lever arm (calcaneus): during landing the muscle holds near-isometric while the tendon stretches like rubber, then snaps back on push-off.',
      zh: '如同拴在跟骨杠杆臂上的编织弓弦：落地缓冲时肌肉保持高刚度等长发力，由跟腱像橡皮筋般拉长储能并瞬间回弹。',
    },
    notes: {
      artist: {
        en: 'The gastrocnemius forms two asymmetric diamond bellies high on the calf (medial lower than lateral), tapering into a flat pearlescent ribbon flanked by deep hollow gutters behind the malleoli.',
        zh: '腓肠肌在小腿上段形成内低外高的不对称菱形肌腹，向下急收为亮白色扁带，在内外踝后方留出深邃凹槽。',
      },
      sports: {
        en: 'Heavy slow resistance (standing & seated calf raises) stimulates collagen remodeling, while plyometric hops train rapid tendon stiffness and elastic return.',
        zh: '大重量慢速抗阻（直腿与屈膝提踵）促进胶原重塑，快速跳深训练则强化肌腱刚度与弹性回弹效率。',
      },
      medical: {
        en: 'The 2–6 cm hypovascular watershed zone above the calcaneus is the primary site of tendinopathy and acute rupture; positive Thompson test indicates complete loss of continuity.',
        zh: '跟骨上方2–6 cm少血供带是跟腱炎与急性断裂的高发区；挤压小腿无跖屈反应（Thompson征阳性）提示完全断裂。',
      },
    },
    telemetry: {
      metricLabel: { en: 'Ankle Angle & Recoil', zh: '跖屈角与弹性伸长' },
      metricValue: (phase: number, mode: ContractionMode) => {
        const level = getContractionLevel(phase, mode);
        const angle = Math.round(lerp(-14, 42, level));
        const stretch = lerp(7.8, 1.4, level).toFixed(1);
        return `${angle >= 0 ? `+${angle}°` : `${angle}°`} · ${stretch}mm`;
      },
      stateLabel: (phase: number, mode: ContractionMode) => {
        const level = getContractionLevel(phase, mode);
        if (mode === 'isometric') return { en: 'High-Stiffness Isometric', zh: '高刚度等长承重' };
        if (mode === 'eccentric') return { en: 'Elastic Energy Loading', zh: '离心拉长储能中' };
        return level > 0.55
          ? { en: 'Peak Plantarflexion Snap', zh: '跖屈回弹推进峰值' }
          : { en: 'Dorsiflexion Pre-Stretch', zh: '背屈预拉长蓄力' };
      },
      strainPercent: (phase: number, mode: ContractionMode) =>
        Math.round(getTensionIntensity(phase, mode) * 100),
    },
  },
  {
    id: 'diaphragm',
    category: 'organ',
    chapterId: 2,
    name: {
      en: 'Thoracic Diaphragm',
      zh: '胸腹膈肌',
    },
    latinName: 'Diaphragma',
    tagline: {
      en: 'Dome-shaped musculotendinous piston driving automatic inhalation & rib expansion',
      zh: '穹顶状肌腱隔板：自主升降抽吸空气并扩张下胸廓的呼吸引擎',
    },
    tissueTypeLabel: {
      en: 'Autonomic Musculotendinous Dome',
      zh: '自主节律肌腱穹顶',
    },
    supportsContractionModes: false,
    origin: [
      {
        en: 'Sternal part: Posterior aspect of xiphoid process',
        zh: '胸骨部：剑突后面',
      },
      {
        en: 'Costal part: Inner surfaces of lower 6 ribs & costal cartilages (7–12)',
        zh: '肋部：第7–12肋及肋软骨内面',
      },
      {
        en: 'Lumbar part: Right & left crura (L1–L3) and arcuate ligaments',
        zh: '腰部：左、右膈脚（L1–L3椎体）及弓状韧带',
      },
    ],
    insertion: [
      {
        en: 'Central tendon of the diaphragm (trifoliate aponeurosis fused to pericardium)',
        zh: '膈中心腱（三叶状腱膜，上方与纤维心包融合）',
      },
    ],
    actions: [
      {
        en: 'Inspiration: Dome flattens and descends 1.5–4 cm, lowering intrathoracic pressure to draw air into the lungs',
        zh: '吸气时穹顶收缩下降1.5–4 cm，降低胸腔负压使肺泡被动扩张吸气',
      },
      {
        en: 'Elevates lower ribs ("bucket-handle" motion) once abdominal viscera brace the central tendon',
        zh: '腹部脏器托住中心腱后，肋部肌纤维进一步将下肋骨向外上方“提桶柄”式扩张',
      },
    ],
    innervation: {
      en: 'Phrenic nerve (C3, C4, C5 — motor & central sensory)',
      zh: '膈神经（C3–C5：运动及中心部感觉）',
    },
    bloodSupply: {
      en: 'Pericardiacophrenic, musculophrenic, superior & inferior phrenic arteries',
      zh: '心包膈动脉、肌膈动脉及膈上/下动脉',
    },
    synergists: {
      en: 'External intercostals, scalenes, sternocleidomastoid (deep inhalation)',
      zh: '肋间外肌、斜角肌、胸锁乳突肌（深吸气辅助）',
    },
    antagonists: {
      en: 'Abdominal wall muscles & elastic recoil of lung parenchyma (exhalation)',
      zh: '腹壁肌群与肺实质弹性回缩（呼气复位）',
    },
    mechanicalAnalogy: {
      en: 'A flexible syringe plunger inside a ribcage cylinder: pulling the dome downward expands lung volume silently while gently pressurizing the belly below.',
      zh: '如同胸廓圆筒内的柔性注射器活塞：穹顶下行时悄然扩大胸腔负压吸气，同时温和下压腹腔脏器。',
    },
    notes: {
      artist: {
        en: 'Even though hidden inside, diaphragmatic breathing visibly transforms posture—during inhalation the lower rib arch widens laterally and the upper belly softens outward.',
        zh: '虽位于体腔内部，但膈肌呼吸直接决定体表动态：吸气时下肋弓向两侧展开，上腹壁随内压轻柔外隆。',
      },
      sports: {
        en: 'Zone-of-apposition alignment (stacking ribcage over pelvis) restores full diaphragmatic piston power, improving endurance recovery and spinal bracing.',
        zh: '保持胸廓与骨盆对位（重建对合区ZOA）可恢复膈肌活塞效率，兼顾有氧耐力与核心稳定性。',
      },
      medical: {
        en: 'Three major hiatuses pierce the diaphragm: caval opening (T8), esophageal hiatus (T10), and aortic hiatus (T12); phrenic irritation refers pain to the C4 shoulder dermatome.',
        zh: '膈肌有三大裂孔：腔静脉孔（T8）、食管裂孔（T10）与主动脉裂孔（T12）；膈神经受刺激常引起C4肩部牵涉痛。',
      },
    },
    telemetry: {
      metricLabel: { en: 'Dome Descent', zh: '膈顶下降幅度' },
      metricValue: (phase: number, _mode: ContractionMode) => {
        const level = getContractionLevel(phase, 'concentric');
        return `${lerp(0.4, 4.1, level).toFixed(1)} cm`;
      },
      stateLabel: (phase: number, _mode: ContractionMode) => {
        const t = ((phase % 1) + 1) % 1;
        if (t < 0.45) return { en: 'Active Inspiration (Descent)', zh: '主动吸气（穹顶下降）' };
        if (t < 0.58) return { en: 'End-Inspiratory Pause', zh: '吸气末胸腔充盈' };
        return { en: 'Passive Elastic Exhalation', zh: '弹性回缩呼气' };
      },
      strainPercent: (phase: number, _mode: ContractionMode) =>
        Math.round(getTensionIntensity(phase, 'concentric') * 100),
    },
  },
  {
    id: 'cardiac-myocardium',
    category: 'organ',
    chapterId: 2,
    name: {
      en: 'Cardiac Myocardium & Valves',
      zh: '心肌螺旋泵与心瓣膜',
    },
    latinName: 'Myocardium · Valvae cordis',
    tagline: {
      en: 'Involuntary helical muscle wringing ventricles while four valves enforce one-way flow',
      zh: '不随意螺旋心肌：以扭转绞挤射血，并由四组单向瓣膜精确锁流',
    },
    tissueTypeLabel: {
      en: 'Involuntary Branched Myocardium',
      zh: '不随意分支心肌组织',
    },
    supportsContractionModes: false,
    origin: [
      {
        en: 'Fibrous skeleton of the heart (collagenous valve rings & fibrous trigones)',
        zh: '心脏纤维支架（四个致密胶原瓣环与纤维三角）',
      },
    ],
    insertion: [
      {
        en: 'Continuous helical myocardial band looping around ventricles back to fibrous rings',
        zh: '螺旋走行的心室肌束环绕心室壁后折返锚定于纤维支架',
      },
    ],
    actions: [
      {
        en: 'Systole: Helical wringing shortens & twists ventricles to eject stroke volume through aortic & pulmonary valves',
        zh: '收缩期：螺旋肌束绞挤并缩短心室，冲开主动脉瓣与肺动脉瓣泵血',
      },
      {
        en: 'Diastole: Rapid elastic untwisting creates suction while mitral & tricuspid valves open for passive filling',
        zh: '舒张期：心肌弹性解旋产生抽吸力，二尖瓣与三尖瓣开放完成心室充盈',
      },
    ],
    innervation: {
      en: 'Intrinsic SA/AV node pacemaker modulated by vagus (CN X) & T1–T4 sympathetic fibers',
      zh: '窦房结/房室结自律起搏，受迷走神经（副交感）与T1–T4交感神经调节',
    },
    bloodSupply: {
      en: 'Left & right coronary arteries (perfusing myocardium primarily during diastole)',
      zh: '左、右冠状动脉（主要在心室舒张期灌注心肌）',
    },
    synergists: {
      en: 'Papillary muscles & chordae tendineae anchoring mitral/tricuspid leaflets against prolapse',
      zh: '乳头肌与腱索牵拉房室瓣叶，防止收缩期向心房脱垂反流',
    },
    antagonists: {
      en: 'No skeletal antagonist — diastolic elastic recoil & pericardial constraint govern filling',
      zh: '无骨骼拮抗肌——依靠心肌弹性解旋与心包约束完成舒张充盈',
    },
    mechanicalAnalogy: {
      en: 'Wringing a wet towel from apex to base while four check-valves snap open and shut: twisting achieves high ejection fraction with minimal wall thickening.',
      zh: '如同从心尖向心底拧干湿毛巾，配合四组单向止回阀开闭：靠螺旋扭转而非单纯挤压实现高效射血。',
    },
    notes: {
      artist: {
        en: 'Notice the heart is asymmetrical and tilted down-left behind the sternum: its swirling apex twist gives animated anatomical plates a living rhythmic pulse rather than a stiff balloon.',
        zh: '心脏斜位于胸骨后偏左下方；绘制动态剖面时应表现心尖螺旋微扭，而非机械气球式膨胀。',
      },
      sports: {
        en: 'Endurance conditioning enlarges ventricular cavity compliance and vagal tone, raising stroke volume so resting heart rate drops while peak cardiac output climbs.',
        zh: '耐力训练可提升心室顺应性与迷走神经张力，提高每搏输出量，使静息心率下降而最大心输出量跃升。',
      },
      medical: {
        en: 'Intercalated discs with gap junctions form an electrical syncytium ("all-or-none" beat); coronary occlusion causes regional wall motion akinesia visible on echocardiography.',
        zh: '闰盘内的缝隙连接使心肌形成功能性合胞体；冠状动脉阻塞可在超声心动图上表现为局部室壁运动减弱或消失。',
      },
    },
    telemetry: {
      metricLabel: { en: 'Cardiac Cycle', zh: '心动周期阶段' },
      metricValue: (phase: number, _mode: ContractionMode) => {
        const level = getContractionLevel(phase, 'concentric');
        const pressure = Math.round(lerp(80, 122, level));
        return `${pressure} mmHg`;
      },
      stateLabel: (phase: number, _mode: ContractionMode) => {
        const t = ((phase % 1) + 1) % 1;
        if (t < 0.36) return { en: 'Ventricular Systole (Ejection)', zh: '心室收缩射血期' };
        if (t < 0.5) return { en: 'Isovolumic Relaxation', zh: '等容舒张解旋期' };
        return { en: 'Diastolic Filling (AV Open)', zh: '舒张期充盈（房室瓣开）' };
      },
      strainPercent: (phase: number, _mode: ContractionMode) =>
        Math.round(getTensionIntensity(phase, 'concentric') * 100),
    },
  },
  {
    id: 'sarcomere',
    category: 'micro',
    chapterId: 1,
    name: {
      en: 'Sarcomere Cross-Bridge Engine',
      zh: '肌节横桥滑行微观引擎',
    },
    latinName: 'Sarcomerum myofibrillae',
    tagline: {
      en: 'Actin & myosin filaments ratcheting between Z-discs via ATP-driven cross-bridges',
      zh: 'Z线之间的微观动力单元：ATP驱动肌球蛋白横桥拉动肌动蛋白滑行',
    },
    tissueTypeLabel: {
      en: 'Microscopic Contractile Unit',
      zh: '微观收缩基本单元',
    },
    supportsContractionModes: true,
    origin: [
      {
        en: 'Z-discs (alpha-actinin scaffolds anchoring thin actin filaments at both ends)',
        zh: 'Z盘/Z线（α-辅肌动蛋白支架，在两端锚定细肌丝/肌动蛋白）',
      },
    ],
    insertion: [
      {
        en: 'M-line (myomesin bridge centering thick myosin filaments in the A-band)',
        zh: 'M线（肌间蛋白桥，将粗肌丝/肌球蛋白居中锚定于A带中央）',
      },
    ],
    actions: [
      {
        en: 'Concentric sliding: Myosin heads pull actin toward M-line, narrowing I-band & H-zone while A-band stays constant',
        zh: '向心滑行：肌球蛋白横桥将细肌丝拉向M线，I带与H带变窄而A带长度恒定',
      },
      {
        en: 'Eccentric braking: Cross-bridges resist forcible Z-disc separation, generating high passive + active force',
        zh: '离心制动：横桥抗阻被外力拉开的Z线分离，同时叠加肌联蛋白的被动张力',
      },
    ],
    innervation: {
      en: 'Neuromuscular junction ACh depolarization -> T-tubule -> SR Ca²⁺ release',
      zh: '神经肌肉接头乙酰胆碱去极化 → T小管 → 肌浆网释放钙离子（Ca²⁺）',
    },
    bloodSupply: {
      en: 'Endomysial capillary plexus delivering O₂ & glucose to intermyofibrillar mitochondria',
      zh: '肌内膜毛细血管网向肌原纤维间线粒体持续供氧与葡萄糖',
    },
    synergists: {
      en: 'Titin (elastic molecular spring centering myosin) & troponin-tropomyosin Ca²⁺ switch',
      zh: '肌联蛋白（Titin 分子弹簧）与肌钙蛋白-原肌球蛋白钙开关',
    },
    antagonists: {
      en: 'Titin passive recoil & opposing antagonist muscle pull during relaxation/lengthening',
      zh: '肌联蛋白被动回弹及拮抗肌在舒张/拉长阶段的反向牵拉力',
    },
    mechanicalAnalogy: {
      en: 'A tug-of-war team inside a telescoping hallway: oarsmen (myosin heads) grab two ropes (actin) and pull the hallway walls (Z-discs) closer without ever shrinking the oars or ropes themselves.',
      zh: '如同伸缩走廊里的双边拔河队：划手（肌球蛋白头）交替抓拉绳索（肌动蛋白）把两端墙壁（Z线）拉近，而绳索与粗杆本身长度丝毫不变。',
    },
    notes: {
      artist: {
        en: 'Every macroscopic muscle bulge you sculpt is simply millions of Z-discs pulling closer together in parallel, displacing constant intracellular water volume sideways.',
        zh: '体表见到的每一块肌肉隆起，本质上都是数百万个肌节同步缩短时，细胞内恒定体积向侧方挤出的结果。',
      },
      sports: {
        en: 'Maximum active cross-bridge force occurs near optimal sarcomere length (~2.0–2.2 µm); overly shortened or overstretched joints drop active overlap.',
        zh: '肌节在最适初长度（约2.0–2.2 µm）时横桥重叠最多、主动发力最强；关节过度折叠或过度拉长都会削弱发力。',
      },
      medical: {
        en: 'Rigor mortis occurs when ATP depletion locks myosin heads onto actin; dantrolene treats malignant hyperthermia by blocking excessive RyR1 Ca²⁺ release.',
        zh: 'ATP耗竭会使横桥无法与肌动蛋白解离（尸僵机制）；丹曲林通过阻断肌浆网RyR1钙通道治疗恶性高热。',
      },
    },
    telemetry: {
      metricLabel: { en: 'Sarcomere Length', zh: '肌节实时长度' },
      metricValue: (phase: number, mode: ContractionMode) => {
        const level = getContractionLevel(phase, mode);
        return `${lerp(2.65, 1.72, level).toFixed(2)} µm`;
      },
      stateLabel: (phase: number, mode: ContractionMode) => {
        const level = getContractionLevel(phase, mode);
        if (mode === 'isometric') return { en: 'Cross-Bridge Cycling Hold', zh: '横桥循环等长咬合' };
        if (mode === 'eccentric') return { en: 'Titin & Bridge Braking', zh: '肌联蛋白与横桥制动' };
        return level > 0.55
          ? { en: 'H-Zone Narrowed (Peak Overlap)', zh: 'H带变窄（重叠峰值）' }
          : { en: 'Ca²⁺ Unmasking Actin', zh: 'Ca²⁺解锁肌动蛋白位点' };
      },
      strainPercent: (phase: number, mode: ContractionMode) =>
        Math.round(getTensionIntensity(phase, mode) * 100),
    },
  },
];

export const TISSUE_MAP: Record<TissueId, TissueSpec> = TISSUES.reduce(
  (acc, tissue) => {
    acc[tissue.id] = tissue;
    return acc;
  },
  {} as Record<TissueId, TissueSpec>,
);
