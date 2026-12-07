import type { ContractionMode, TissueId, TissueSpec } from '../types/anatomy';
import { getContractionLevel, getTensionIntensity, lerp } from '../utils/kinematics';
import { TISSUE_FIELD_DATA } from './fieldCards';

type RawTissueSpec = Omit<TissueSpec, 'regions' | 'searchKeywords' | 'fieldCard'>;

const RAW_TISSUES: RawTissueSpec[] = [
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
    id: 'scapulothoracic-complex',
    category: 'joint',
    chapterId: 5,
    name: {
      en: 'Scapulothoracic Complex',
      zh: '肩胛胸壁复合体',
    },
    latinName: 'Articulatio scapulothoracica · Force Couple',
    tagline: {
      en: '2:1 scapulohumeral rhythm driven by trapezius & serratus anterior upward rotation',
      zh: '上下斜方肌与前锯肌力偶协同：驱动 0°–180° 2:1 肩肱节律上回旋',
    },
    tissueTypeLabel: {
      en: 'Functional Gliding Joint & Force Couple',
      zh: '功能性滑动关节与力偶系统',
    },
    supportsContractionModes: true,
    origin: [
      {
        en: 'Upper trapezius: External occipital protuberance, nuchal ligament & C7 spinous process',
        zh: '上斜方肌：枕外隆凸、项韧带及C7棘突',
      },
      {
        en: 'Lower trapezius: Spinous processes of T4–T12 vertebrae',
        zh: '下斜方肌：第4–12胸椎（T4–T12）棘突',
      },
      {
        en: 'Serratus anterior: Outer surfaces of upper 8–9 ribs along anterolateral thorax',
        zh: '前锯肌：第1–8/9肋骨外侧面（前外侧胸壁）',
      },
    ],
    insertion: [
      {
        en: 'Upper trapezius: Lateral third of clavicle & acromion',
        zh: '上斜方肌：锁骨外侧1/3及肩峰',
      },
      {
        en: 'Lower trapezius: Medial base (tubercle) of the scapular spine',
        zh: '下斜方肌：肩胛冈内侧基底部（肩胛冈结节）',
      },
      {
        en: 'Serratus anterior: Anterior surface of medial scapular border & inferior angle',
        zh: '前锯肌：肩胛骨内侧缘前面及下角深面',
      },
    ],
    actions: [
      {
        en: 'Coordinates 2:1 scapulohumeral rhythm: ~120° glenohumeral + ~60° scapular upward rotation for 180° overhead reach',
        zh: '协同完成 2:1 肩肱节律：约120°盂肱外展叠加60°肩胛上回旋，共同实现180°过顶举臂',
      },
      {
        en: 'Serratus anterior protracts and hugs the medial scapular border flush against the ribcage to prevent scapular winging',
        zh: '前锯肌将肩胛内侧缘与下角紧贴胸廓前引固定，防止出现“翼状肩胛”翘起',
      },
    ],
    innervation: {
      en: 'Spinal accessory nerve (CN XI, trapezius) & long thoracic nerve (C5–C7, serratus anterior)',
      zh: '副神经（CN XI，支配斜方肌）与胸长神经（C5–C7，支配前锯肌）',
    },
    bloodSupply: {
      en: 'Transverse cervical artery (trapezius) & lateral thoracic / thoracodorsal arteries (serratus anterior)',
      zh: '颈横动脉（斜方肌）及胸外侧动脉、胸背动脉（前锯肌）',
    },
    synergists: {
      en: 'Deltoid, supraspinatus, rhomboids (eccentric control during upward rotation)',
      zh: '三角肌、冈上肌、菱形肌（上回旋时协同控制姿态）',
    },
    antagonists: {
      en: 'Pectoralis minor, levator scapulae & rhomboids (downward rotation & anterior scapular tilt)',
      zh: '胸小肌、肩胛提肌与菱形肌（下回旋及肩胛前倾拮抗）',
    },
    mechanicalAnalogy: {
      en: 'A three-person steering wheel crew turning a triangular turntable: upper trap lifts the outer rim, lower trap pulls the inner hub down, and serratus wraps the bottom corner forward around the barrel.',
      zh: '三人合拧一个三角形方向盘：上斜方肌提拉外缘、下斜方肌下拉内侧根部、前锯肌抱住下角向前外侧顺肋旋转。',
    },
    notes: {
      artist: {
        en: 'As the arm rises overhead, the scapula is never static—its inferior angle swings markedly outward into the armpit silhouette while the clavicle elevates ~30° like a crane boom.',
        zh: '手臂高举时肩胛骨并非静止：肩胛下角会大幅向外侧旋转滑至腋下轮廓，同时锁骨像起重机吊臂一样上抬约30°。',
      },
      sports: {
        en: 'Overhead athletes need balanced lower-trap and serratus recruitment; upper-trap dominance creates shrugging without true upward rotation, choking the subacromial space.',
        zh: '过顶项目必须强化下斜方肌与前锯肌的协同上回旋；若仅有上斜方肌代偿耸肩，会导致肩峰下空间被挤压。',
      },
      medical: {
        en: 'Long thoracic nerve palsy (C5–C7) weakens serratus anterior, producing classic medial-border winged scapula during wall push-ups and limiting overhead flexion past ~120°.',
        zh: '胸长神经损伤致前锯肌麻痹时，推墙或抬臂离心下放可见典型肩胛骨内侧缘翘起（翼状肩），举臂常受限。',
      },
    },
    telemetry: {
      metricLabel: { en: 'Elevation (2:1 Rhythm)', zh: '抬臂 / 肩胛上回旋' },
      metricValue: (phase: number, mode: ContractionMode) => {
        const level = getContractionLevel(phase, mode);
        const totalDeg = Math.round(lerp(0, 180, level));
        const scapDeg =
          totalDeg <= 30
            ? Math.round(totalDeg * 0.1)
            : Math.round(3 + ((totalDeg - 30) / 150) * 57);
        return `${totalDeg}° (${scapDeg}° ST)`;
      },
      stateLabel: (phase: number, mode: ContractionMode) => {
        const level = getContractionLevel(phase, mode);
        const totalDeg = lerp(0, 180, level);
        if (mode === 'isometric') return { en: 'Force-Couple Lock', zh: '力偶等长锁定' };
        if (mode === 'eccentric') return { en: 'Rib-Hugging Descent', zh: '贴肋离心回落' };
        if (totalDeg < 32) return { en: '0–30° Setting Phase', zh: '0–30° 肩胛预置期' };
        return totalDeg > 135
          ? { en: 'Full 2:1 Upward Rotation', zh: '2:1 完全上回旋过顶' }
          : { en: 'Trap + Serratus Coupling', zh: '斜方肌-前锯肌耦合旋转' };
      },
      strainPercent: (phase: number, mode: ContractionMode) =>
        Math.round(getTensionIntensity(phase, mode) * 100),
    },
  },
  {
    id: 'rotator-cuff',
    category: 'skeletal',
    chapterId: 5,
    name: {
      en: 'Rotator Cuff (4-Muscle Synergy)',
      zh: '肩袖肌群（4肌协同稳定）',
    },
    latinName: 'Musculi cuff rotatoria (SITS)',
    tagline: {
      en: 'Supraspinatus, infraspinatus, teres minor & subscapularis centering the humeral head',
      zh: '冈上肌、冈下肌、小圆肌与肩胛下肌协同下压居中，对抗肩峰下撞击',
    },
    tissueTypeLabel: {
      en: 'Dynamic Joint-Centering Cuff',
      zh: '动态关节对位肌袖',
    },
    supportsContractionModes: true,
    origin: [
      {
        en: 'Supraspinatus: Supraspinous fossa of scapula',
        zh: '冈上肌：肩胛骨冈上窝',
      },
      {
        en: 'Infraspinatus & Teres minor: Infraspinous fossa & upper lateral border of scapula',
        zh: '冈下肌与小圆肌：肩胛骨冈下窝及外侧缘上2/3',
      },
      {
        en: 'Subscapularis: Subscapular fossa (anterior costal surface of scapula)',
        zh: '肩胛下肌：肩胛骨前面肩胛下窝',
      },
    ],
    insertion: [
      {
        en: 'Greater tubercle of humerus: Superior, middle & inferior facets (S-I-T)',
        zh: '肱骨大结节上、中、下三个压迹（冈上肌、冈下肌、小圆肌）',
      },
      {
        en: 'Lesser tubercle of humerus: Anteriorly via subscapularis tendon',
        zh: '肱骨小结节（肩胛下肌腱止于前方）',
      },
    ],
    actions: [
      {
        en: 'Concavity-compression & humeral head depression: pulls the humeral head downward and medially into the glenoid to counter upward deltoid shear',
        zh: '凹凸加压与肱骨头下压：将肱骨头向内下方拉入关节盂，抵消三角肌向上剪切力并保护肩峰下间隙',
      },
      {
        en: 'Supraspinatus initiates 0°–15° abduction; infraspinatus & teres minor externally rotate; subscapularis internally rotates',
        zh: '冈上肌启动0°–15°外展；冈下肌与小圆肌主导外旋；肩胛下肌主导内旋前稳',
      },
    ],
    innervation: {
      en: 'Suprascapular nerve (C5–C6: supra/infraspinatus), axillary nerve (teres minor), upper/lower subscapular nerves (subscapularis)',
      zh: '肩胛上神经（冈上/冈下肌）、腋神经（小圆肌）、肩胛下神经（肩胛下肌）',
    },
    bloodSupply: {
      en: 'Suprascapular, circumflex scapular & posterior circumflex humeral arteries (critical hypovascular zone ~1 cm proximal to supraspinatus insertion)',
      zh: '肩胛上动脉、旋肩胛动脉及旋肱后动脉（冈上肌止点近端约1 cm存在相对少血供危险区）',
    },
    synergists: {
      en: 'Long head of biceps brachii (anterior superior stabilizer), deltoid & lower trapezius',
      zh: '肱二头肌长头（前上方协同压稳）、三角肌及下斜方肌',
    },
    antagonists: {
      en: 'Internal cuff (subscapularis) and external cuff (infraspinatus/teres minor) form an anterior-posterior transverse force couple',
      zh: '前侧肩胛下肌与后侧冈下肌/小圆肌构成前后横向力偶互制平衡',
    },
    mechanicalAnalogy: {
      en: 'Four hands cupping a golf ball onto a shallow tee: while the deltoid lifts the shaft upward, the cuff presses and rolls the ball down into the socket so the top rim never pinches under the roof.',
      zh: '像四只手共同抱住球托上的高尔夫球：三角肌负责向上拎起球杆时，肩袖顺势把球向下按旋回浅盂中心，避免上缘撞上肩峰屋檐。',
    },
    notes: {
      artist: {
        en: 'Though mostly veiled by the deltoid, infraspinatus and teres minor emerge cleanly along the back of the shoulder below the scapular spine, sculpting the crisp triangular muscular cushion beside the posterior axillary fold.',
        zh: '肩袖虽多被三角肌覆盖，但冈下肌与小圆肌在肩胛冈下方、腋后壁内侧清晰显形，构成背部肩区紧凑的三角肌群隆起。',
      },
      sports: {
        en: 'Ratio of external-to-internal rotation strength (~66–75%) protects throwing and pressing shoulders; fatigued external rotators permit superior humeral translation and impingement.',
        zh: '保持外旋/内旋肌力比（约66%–75%）是投掷与推举肩关节的核心防线；外旋肌疲劳后肱骨头上移，极易诱发肩峰撞击。',
      },
      medical: {
        en: 'Subacromial impingement syndrome compresses the supraspinatus tendon and subacromial bursa beneath the coracoacromial arch during 60°–120° painful-arc elevation.',
        zh: '肩峰下撞击综合征多在60°–120°外展弧内挤压冈上肌腱与肩峰下滑囊；慢性磨损常始于冈上肌腱乏血管区。',
      },
    },
    telemetry: {
      metricLabel: { en: 'Cuff Centering & Space', zh: '肩袖对位与间隙' },
      metricValue: (phase: number, mode: ContractionMode) => {
        const level = getContractionLevel(phase, mode);
        const deg = Math.round(lerp(5, 95, level));
        const space = lerp(10.4, 8.6, level * 0.5).toFixed(1);
        return `${deg}° · ${space}mm`;
      },
      stateLabel: (phase: number, mode: ContractionMode) => {
        const level = getContractionLevel(phase, mode);
        if (mode === 'isometric') return { en: 'Glenoid Compression Lock', zh: '关节盂居中加压锁定' };
        if (mode === 'eccentric') return { en: 'Controlled Humeral Descent', zh: '离心对位缓降' };
        return level > 0.55
          ? { en: 'Head Depressed · Clear Arch', zh: '肱骨头下压·间隙通畅' }
          : { en: 'Supraspinatus Initiation', zh: '冈上肌启动外展' };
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
    viewModes: {
      primary: { en: 'Side View', zh: '侧面动态图' },
      coronal: { en: 'Posterior View', zh: '后正面直视图' },
    },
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
    id: 'quadriceps-femoris',
    category: 'skeletal',
    chapterId: 11,
    name: {
      en: 'Quadriceps Femoris (Anterior Thigh)',
      zh: '股四头肌（大腿前群）',
    },
    latinName: 'Musculus quadriceps femoris',
    tagline: {
      en: 'Four-headed anterior extensor powerhouse driving patellar tracking & knee lock',
      zh: '大腿前侧四头伸膝引擎：股直肌、股外侧肌、VMO 与深层股中间肌协同追踪髌骨',
    },
    tissueTypeLabel: {
      en: 'Four-Headed Skeletal Extensor',
      zh: '四头伸膝骨骼肌群',
    },
    supportsContractionModes: true,
    viewModes: {
      primary: { en: 'Anterior View', zh: '正面直视图' },
      coronal: { en: 'Side Lever', zh: '侧面伸膝杠杆' },
    },
    origin: [
      {
        en: 'Rectus femoris: Anterior inferior iliac spine (AIIS) & superior acetabular rim',
        zh: '股直肌：髂前下棘（AIIS）及髋臼上缘',
      },
      {
        en: 'Vastus lateralis / medialis / intermedius: Trochanteric ridge, linea aspera & anterior femoral shaft',
        zh: '股外侧/内侧/中间肌：大转子基部、股骨粗线内外侧唇及股骨干前面',
      },
    ],
    insertion: [
      {
        en: 'Superior/lateral/medial borders of patella → patellar ligament → tibial tuberosity',
        zh: '汇合为股四头肌共腱止于髌骨，经髌韧带最终止于胫骨粗隆',
      },
    ],
    actions: [
      {
        en: 'All 4 heads extend the knee strongly during squats, jumping, sprinting, and stair climbing',
        zh: '四头协同强力伸直膝关节，主导深蹲起立、跳跃蹬伸与上下楼梯制动',
      },
      {
        en: 'Rectus femoris crosses the hip to assist hip flexion; VMO pulls patella medially to counter lateral Q-angle drift',
        zh: '股直肌跨过髋关节辅助屈髋；股内侧肌斜头（VMO）向内上方拉稳髌骨抵抗外偏',
      },
    ],
    innervation: {
      en: 'Femoral nerve (L2–L4)',
      zh: '股神经（L2–L4）',
    },
    bloodSupply: {
      en: 'Lateral circumflex femoral artery & muscular branches of profunda femoris',
      zh: '旋股外侧动脉及股深动脉肌支',
    },
    synergists: {
      en: 'Gluteus maximus (knee-extension squat chain), tensor fasciae latae (via lateral retinaculum)',
      zh: '臀大肌（深蹲双关节伸展链）、阔筋膜张肌',
    },
    antagonists: {
      en: 'Hamstrings & gastrocnemius (knee flexion); gluteus maximus (opposes rectus femoris hip flexion)',
      zh: '腘绳肌与腓肠肌（屈膝）；臀大肌（拮抗股直肌屈髋）',
    },
    mechanicalAnalogy: {
      en: 'A four-cable hoist routed over a floating ceramic pulley (patella): lifting the pulley ~30% further from the knee center multiplies extension leverage.',
      zh: '绕过浮动陶瓷滑轮（髌骨）的四缆提升机：髌骨将绳索垫离膝轴使伸膝力臂放大约30%，同时需内侧VMO与外侧肌平衡不跑偏。',
    },
    notes: {
      artist: {
        en: 'Rectus femoris sits vertically down the center like a tapered spindle flanked on the outside by the sweeping vastus lateralis and just above the inner knee by the low teardrop bulge of VMO.',
        zh: '大腿正面居中为纺锤状股直肌，外侧被浑厚长弧线的股外侧肌包绕，膝内上方则显露出低垂饱满的水滴状股内侧肌（VMO）。',
      },
      sports: {
        en: 'Eccentric quadriceps strength absorbs 4–6× body weight on jump landings; VMO weakness or rectus femoris tightness directly drives anterior knee pain.',
        zh: '跳跃落地时股四头肌承担4–6倍体重的离心制动；VMO激活不足或股直肌过紧是膝前痛与跳跃膝的直接推手。',
      },
      medical: {
        en: 'Patellar tendonitis localizes at the inferior patellar pole; femoral nerve L3–L4 compression diminishes patellar tendon reflex and terminal knee lock.',
        zh: '髌腱炎压痛多位于髌骨下极；股神经或L3–L4神经根受损可致膝跳反射减弱与终末伸膝无力。',
      },
    },
    telemetry: {
      metricLabel: { en: 'Knee Extension', zh: '伸膝角度' },
      metricValue: (phase: number, mode: ContractionMode) => {
        const level = getContractionLevel(phase, mode);
        return `${Math.round(lerp(105, 5, level))}°`;
      },
      stateLabel: (phase: number, mode: ContractionMode) => {
        const level = getContractionLevel(phase, mode);
        if (mode === 'isometric') return { en: 'Wall-Sit Quadriceps Load', zh: '靠墙静蹲高压承重' };
        if (mode === 'eccentric') return { en: 'Controlled Squat Descent', zh: '离心屈膝下蹲制动' };
        return level > 0.55
          ? { en: 'Terminal Extension & VMO Lock', zh: '终末伸膝 · VMO 锁定' }
          : { en: 'Patellar Pulley Drive', zh: '髌骨滑轮伸膝启动' };
      },
      strainPercent: (phase: number, mode: ContractionMode) =>
        Math.round(getTensionIntensity(phase, mode) * 100),
    },
  },
  {
    id: 'thigh-adductor-lateral',
    category: 'skeletal',
    chapterId: 11,
    name: {
      en: 'Thigh Adductors & Lateral ITB',
      zh: '大腿内外侧肌群（内收肌与髂胫束）',
    },
    latinName: 'Mm. adductores femoris · M. TFL & Tractus iliotibialis',
    tagline: {
      en: 'Medial groin adductors & gracilis vs. lateral TFL and iliotibial band tension control',
      zh: '内侧耻骨/长/大收肌与股薄肌 vs 外侧阔筋膜张肌与髂胫束（ITB）对向稳定平衡',
    },
    tissueTypeLabel: {
      en: 'Coronal Medial-Lateral Stabilizers',
      zh: '冠状面内外侧稳定链',
    },
    supportsContractionModes: true,
    origin: [
      {
        en: 'Medial Adductors (Pectineus, Longus, Magnus, Gracilis): Pubic body, superior/inferior pubic & ischial rami',
        zh: '内收肌群（耻骨肌/长收肌/大收肌/股薄肌）：耻骨体、耻骨上下支及坐骨支',
      },
      {
        en: 'Lateral Chain (TFL): Anterior superior iliac spine (ASIS) & anterior iliac crest',
        zh: '外侧链（阔筋膜张肌 TFL）：髂前上棘（ASIS）及髂嵴前段',
      },
    ],
    insertion: [
      {
        en: 'Adductors: Linea aspera medial lip & adductor tubercle; Gracilis → medial proximal tibia (pes anserinus)',
        zh: '耻骨/长/大收肌止于股骨粗线及收肌结节；股薄肌下行绕至胫骨近端内侧「鹅足」',
      },
      {
        en: 'TFL → Iliotibial band (ITB): Anterolateral proximal tibia (Gerdy’s tubercle)',
        zh: '阔筋膜张肌移行髂胫束（ITB），最终止于胫骨外侧髁前方 Gerdy 结节',
      },
    ],
    actions: [
      {
        en: 'Adductors pull the femur medially across frontal plane & assist hip flexion/extension in deep squats',
        zh: '内收肌群拉回股骨完成内收，大收肌后部更在深蹲底端强力协同伸髋',
      },
      {
        en: 'TFL & ITB tense the lateral fascia lata to brace the femur/knee against medial collapse',
        zh: '阔筋膜张肌拉紧髂胫束外侧张力带，对抗髋内收并协同稳定单腿站立与跑跳落地',
      },
    ],
    innervation: {
      en: 'Obturator nerve (L2–L4) to adductors & gracilis (femoral nerve to pectineus; tibial nerve to ischial magnus); superior gluteal nerve to TFL',
      zh: '闭孔神经（L2–L4）支配内收肌与股薄肌（大收肌兼受坐骨神经）；臀上神经支配 TFL',
    },
    bloodSupply: {
      en: 'Obturator artery & profunda femoris medial circumflex/perforating branches',
      zh: '闭孔动脉及股深动脉穿支/旋股内侧动脉',
    },
    synergists: {
      en: 'Sartorius & semitendinosus (pes anserinus); gluteus medius & maximus (ITB tensioning)',
      zh: '缝匠肌与半腱肌（鹅足协同）；臀中肌与臀大肌（外侧髂胫束锚定）',
    },
    antagonists: {
      en: 'Medial hip adductors directly balance lateral hip abductors (gluteus medius & TFL)',
      zh: '内侧内收肌群与外侧外展肌（臀中肌/TFL）构成大腿内外侧力偶拮抗',
    },
    mechanicalAnalogy: {
      en: 'Medial and lateral rigging cables holding a mast upright: if lateral ITB tightens while glute medius naps, the outer knee rubs; if adductors are weak, groin pulls during side-cuts.',
      zh: '撑住桅杆两侧的左右钢索：若臀中肌偷懒而外侧TFL/髂胫束过紧，跑步时膝外侧易摩擦疼痛；若内收肌偏弱，急停变向极易拉伤腹股沟。',
    },
    notes: {
      artist: {
        en: 'Medially, the adductors fill the upper inner-thigh triangle while gracilis forms a crisp straight seam; laterally, the ITB flattens the outer thigh contour into a sleek plane above the knee.',
        zh: '大腿内侧由内收肌群撑起上段三角体块、股薄肌画出笔直内缘；外侧则因髂胫束张紧而形成干净平整的切面轮廓，直插外膝前方。',
      },
      sports: {
        en: 'Copenhagen planks protect soccer/basketball athletes from groin strains; lateral runner’s knee resolves faster by activating gluteus medius rather than painfully mashing the ITB itself.',
        zh: '哥本哈根内收平板是防腹股沟拉伤的金标准训练；跑者膝外侧痛应优先松解TFL肌腹并激活臀中肌，而非硬压筋膜带。',
      },
      medical: {
        en: 'ITB friction syndrome irritates tissue over the lateral femoral epicondyle; pes anserinus bursitis affects medial knee (~4 cm below joint line); adductor longus strain tender near pubic origin.',
        zh: '髂胫束综合征压痛点在股骨外上髁；鹅足滑囊炎痛点在胫骨近端内侧；内收肌拉伤常位于耻骨端起点。',
      },
    },
    telemetry: {
      metricLabel: { en: 'Hip Add / Abd Balance', zh: '内外收展平衡角' },
      metricValue: (phase: number, mode: ContractionMode) => {
        const level = getContractionLevel(phase, mode);
        const deg = Math.round(lerp(16, -4, level));
        return deg >= 0 ? `${deg}° Abd` : `${Math.abs(deg)}° Add`;
      },
      stateLabel: (phase: number, mode: ContractionMode) => {
        const level = getContractionLevel(phase, mode);
        if (mode === 'isometric') return { en: 'Copenhagen Plank Lock', zh: '哥本哈根内收等长锁定' };
        if (mode === 'eccentric') return { en: 'Lateral Cut Deceleration', zh: '侧向变向离心制动' };
        return level > 0.55
          ? { en: 'Peak Adduction Drive', zh: '内收肌向心收拢峰值' }
          : { en: 'Lateral ITB Tensioning', zh: '外侧髂胫束张力预紧' };
      },
      strainPercent: (phase: number, mode: ContractionMode) =>
        Math.round(getTensionIntensity(phase, mode) * 100),
    },
  },
  {
    id: 'hip-joint-complex',
    category: 'joint',
    chapterId: 10,
    name: {
      en: 'Hip Joint Complex',
      zh: '髋关节复合体',
    },
    latinName: 'Articulatio coxae · Gluteus / Iliopsoas Balance',
    tagline: {
      en: 'Sagittal hip-hinge extension torque vs. coronal single-leg Trendelenburg stability',
      zh: '矢状面伸髋铰链与冠状面臀中肌骨盆防坠稳态（含特伦德伦堡征力学）',
    },
    tissueTypeLabel: {
      en: 'Ball-and-Socket & Pelvic Stabilizer',
      zh: '球窝关节与骨盆稳定复合体',
    },
    supportsContractionModes: true,
    origin: [
      {
        en: 'Gluteus maximus: Posterior gluteal line of ilium, sacrum, coccyx & sacrotuberous ligament',
        zh: '臀大肌：髂骨臀后线后方、骶尾骨背面及骶结节韧带',
      },
      {
        en: 'Gluteus medius: External surface of ilium between anterior & posterior gluteal lines',
        zh: '臀中肌：髂骨翼外面（臀前线与臀后线之间）',
      },
      {
        en: 'Iliopsoas: T12–L5 vertebral bodies/transverse processes (psoas major) & iliac fossa (iliacus)',
        zh: '髂腰肌：T12–L5椎体及横突（腰大肌）与髂窝（髂肌）',
      },
    ],
    insertion: [
      {
        en: 'Gluteus maximus: Iliotibial tract (upper 3/4) & gluteal tuberosity of femur (lower 1/4)',
        zh: '臀大肌：髂胫束（上部3/4）及股骨臀肌粗隆（深部1/4）',
      },
      {
        en: 'Gluteus medius: Lateral & superoposterior surface of greater trochanter',
        zh: '臀中肌：股骨大转子外侧面',
      },
      {
        en: 'Iliopsoas: Lesser trochanter of femur via iliopsoas tendon',
        zh: '髂腰肌：合并肌腱止于股骨小转子',
      },
    ],
    actions: [
      {
        en: 'Gluteus maximus drives powerful hip extension and external rotation from deep squat/hinge flexion',
        zh: '臀大肌主导深蹲站起与髋铰链伸髋发力，并产生股骨外旋扭矩',
      },
      {
        en: 'Gluteus medius abducts the hip and acts as a Class-1 fulcrum holding the contralateral pelvis level during single-leg stance',
        zh: '臀中肌外展髋关节，并在单腿站立/步态支撑期发挥第一类杠杆支点作用防止对侧骨盆下坠',
      },
      {
        en: 'Iliopsoas flexes the hip and anteriorly tilts the pelvis/lumbar spine when tight or unopposed',
        zh: '髂腰肌强力屈髋；若长期短缩且缺乏腹臀制衡，则会向前下拉骨盆引发骨盆前倾',
      },
    ],
    innervation: {
      en: 'Inferior gluteal nerve (L5–S2, glute max), superior gluteal nerve (L4–S1, glute med), lumbar plexus L1–L3 & femoral nerve (iliopsoas)',
      zh: '臀下神经（臀大肌）、臀上神经（臀中肌）、腰丛L1–L3及股神经（髂腰肌）',
    },
    bloodSupply: {
      en: 'Superior & inferior gluteal arteries, iliolumbar & medial circumflex femoral arteries',
      zh: '臀上动脉、臀下动脉、髂腰动脉及旋股内侧动脉',
    },
    synergists: {
      en: 'Hamstrings & adductor magnus (extension); gluteus minimus & TFL (abduction)',
      zh: '腘绳肌与大收肌（伸髋）；臀小肌与阔筋膜张肌（外展防坠）',
    },
    antagonists: {
      en: 'Gluteus maximus & core/hamstrings oppose iliopsoas anterior pelvic tilt; hip adductors oppose gluteus medius',
      zh: '臀大肌+核心拮抗髂腰肌骨盆前倾；髋内收肌群拮抗臀中肌外展',
    },
    mechanicalAnalogy: {
      en: 'A two-axis crane on a spherical socket: in the sagittal plane, glute max pulls the rear boom upright against iliopsoas tilt; on one leg, glute medius works like a side guy-wire preventing the pelvic crossbar from tipping down.',
      zh: '装在深球窝上的双轴起重机：矢状面上臀大肌拉直躯干对抗髂腰肌前倾拉力；单脚站立时臀中肌像侧向缆绳拉住骨盆横梁避免向对侧倾倒。',
    },
    notes: {
      artist: {
        en: 'At the hip, the greater trochanter sits as a palpable dimple flanked by the upper gluteus medius fan above and the sweeping butterfly mass of gluteus maximus below.',
        zh: '髋外侧大转子处形成标志性凹窝，上方托着扇形的臀中肌，后下方则是呈蝴蝶翼状斜向外下收进髂胫束的臀大肌。',
      },
      sports: {
        en: 'True hip-hinge squats keep lumbar spine neutral while loading glutes posteriorly; single-leg control relies on gluteus medius keeping knee aligned over the 2nd toe without pelvic drop.',
        zh: '高质量深蹲与硬拉靠屈髋后移把张力交给臀大肌而非塌腰；单腿稳定性则取决于臀中肌防止对侧掉胯与支撑膝内扣。',
      },
      medical: {
        en: 'Superior gluteal nerve injury or severe gluteus medius weakness causes a positive Trendelenburg sign—contralateral pelvis drops during single-leg stance; tight iliopsoas causes anterior pelvic tilt & lumbar facet stress.',
        zh: '臀上神经受损或臀中肌明显无力时，单腿站立对侧骨盆下坠（Trendelenburg征阳性）；髂腰肌短缩则导致骨盆前倾与下背代偿痛。',
      },
    },
    telemetry: {
      metricLabel: { en: 'Hip Hinge & Pelvic Level', zh: '屈髋角 / 骨盆水平度' },
      metricValue: (phase: number, mode: ContractionMode) => {
        const level = getContractionLevel(phase, mode);
        return `${Math.round(lerp(4, 105, level))}°`;
      },
      stateLabel: (phase: number, mode: ContractionMode) => {
        const level = getContractionLevel(phase, mode);
        if (mode === 'isometric') return { en: 'Single-Leg Pelvic Lock', zh: '单腿骨盆水平锁定' };
        if (mode === 'eccentric') return { en: 'Loaded Hip-Hinge Descent', zh: '离心屈髋下沉蓄力' };
        return level > 0.55
          ? { en: 'Deep Hinge · Glute Stretch', zh: '深屈髋·臀肌拉长蓄能' }
          : { en: 'Full Extension Lockout', zh: '伸髋顶峰稳定锁定' };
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
    viewModes: {
      primary: { en: 'Side View', zh: '侧面动态图' },
      coronal: { en: 'Posterior View', zh: '后正面直视图' },
    },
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
    id: 'ankle-joint-complex',
    category: 'joint',
    chapterId: 13,
    name: {
      en: 'Ankle Joint Complex & Windlass',
      zh: '踝关节复合体与足底绞盘',
    },
    latinName: 'Articulatio talocruralis & subtalaris · Aponeurosis plantaris',
    tagline: {
      en: 'Talocrural DF/PF, subtalar eversion control & plantar fascia windlass arch stiffening',
      zh: '距小腿背屈跖屈、距下关节内外翻控制与足底筋膜绞盘抬弓机制',
    },
    tissueTypeLabel: {
      en: 'Mitered Hinge & Arch Spring',
      zh: '斜交双轴关节与足弓绞盘',
    },
    supportsContractionModes: true,
    origin: [
      {
        en: 'Tibialis anterior: Lateral condyle & proximal 2/3 lateral shaft of tibia + interosseous membrane',
        zh: '胫骨前肌：胫骨外侧髁、胫骨体外侧面近2/3及骨间膜',
      },
      {
        en: 'Fibularis (peroneus) longus & brevis: Head/lateral shaft of fibula (wrapping behind lateral malleolus)',
        zh: '腓骨长/短肌：腓骨头及腓骨外侧面（绕行外踝后方滑槽）',
      },
      {
        en: 'Plantar aponeurosis: Medial calcaneal tubercle extending forward as a tension band',
        zh: '足底筋膜：跟骨内侧结节向前扇形延展至跖趾关节',
      },
    ],
    insertion: [
      {
        en: 'Tibialis anterior: Medial & plantar surface of medial cuneiform and 1st metatarsal base',
        zh: '胫骨前肌：内侧楔骨及第1跖骨底内侧面',
      },
      {
        en: 'Fibularis longus & brevis: 1st metatarsal/medial cuneiform plantar base (longus) & 5th metatarsal tuberosity (brevis)',
        zh: '腓骨长肌绕足底止于第1跖骨/内楔骨；腓骨短肌止于第5跖骨粗隆',
      },
      {
        en: 'Plantar aponeurosis: Plantar plates & flexor sheaths of the proximal phalanges (notably 1st MTP)',
        zh: '足底筋膜：跖板及近节趾骨底（尤以第1跖趾关节绞盘绕轴为核心）',
      },
    ],
    actions: [
      {
        en: 'Talocrural hinge: Dorsiflexion (tibialis anterior) and plantarflexion (triceps surae + fibularis)',
        zh: '距小腿关节铰链：胫骨前肌主导背屈（深蹲膝前移基础），小腿三头肌协同腓骨肌主导跖屈',
      },
      {
        en: 'Subtalar torque: Fibularis longus & brevis dynamically evert the foot to arrest sudden inversion sprains',
        zh: '距下关节平衡：腓骨长短肌快速外翻制动，抵御突发内翻崴脚拉伤距腓前韧带（ATFL）',
      },
      {
        en: 'Windlass mechanism: Extending the big toe winds the plantar fascia around the 1st metatarsal head, raising and stiffening the medial arch for push-off',
        zh: '绞盘机制：蹬伸期大脚趾背伸将足底筋膜卷绕拉紧于第1跖骨头，使足弓自动抬高变硬成为高效推进杠杆',
      },
    ],
    innervation: {
      en: 'Deep fibular nerve (L4–L5, tibialis anterior), superficial fibular nerve (L5–S2, fibularis longus/brevis), medial/lateral plantar nerves (intrinsic foot)',
      zh: '腓深神经（胫骨前肌）、腓浅神经（腓骨长短肌）、足底内/外侧神经（足内在肌）',
    },
    bloodSupply: {
      en: 'Anterior tibial, fibular (peroneal) & medial/lateral plantar arteries',
      zh: '胫前动脉、腓动脉及足底内/外侧动脉',
    },
    synergists: {
      en: 'Tibialis posterior & flexor hallucis longus (arch support); extensor hallucis/digitorum longus (dorsiflexion)',
      zh: '胫骨后肌与踇长屈肌（托举足弓）；踇长/趾长伸肌（协同背屈）',
    },
    antagonists: {
      en: 'Tibialis anterior & posterior (inversion) oppose fibularis longus & brevis (eversion)',
      zh: '胫骨前/后肌（足内翻）与腓骨长/短肌（足外翻）构成内外翻动态制衡',
    },
    mechanicalAnalogy: {
      en: 'A dual-axis universal joint atop a rope-and-drum windlass: the upper hinge rocks the shin over the talus for squats, the lower axis tilts side-to-side on uneven ground, and lifting the big toe cranks the underfoot cable taut to lock the arch.',
      zh: '装在绳索绞盘上的双轴万向节：上层距小腿轴决定深蹲背屈深度，下层距下轴应对凹凸地面侧倾，大脚趾上翘则像转动绞盘把足底缆绳拉紧锁弓。',
    },
    notes: {
      artist: {
        en: 'Note the asymmetric ankle malleoli—the lateral malleolus sits lower and further back than the medial malleolus, naturally angling the hinge axis and exposing the taut tibialis anterior bowstring across the front instep.',
        zh: '内踝高而靠前、外踝低而靠后，形成斜向踝轴；脚背勾起时胫骨前肌腱在踝前内侧如弓弦般锐利凸起。',
      },
      sports: {
        en: 'Squat depth collapses into medial arch pronation or heel lift whenever ankle dorsiflexion is blocked; reactive fibularis eversion strength prevents recurring lateral ankle sprains in court sports.',
        zh: '踝背屈受限会在深蹲时立刻转化为足弓塌陷或垫脚代偿；球类变向防崴脚的核心在于提升腓骨肌群的快速外翻反应力。',
      },
      medical: {
        en: 'Inversion plantarflexion trauma ("崴脚") sequentially tears the anterior talofibular ligament (ATFL) then calcaneofibular ligament (CFL); plantar fasciitis flares at the medial calcaneal tubercle when windlass loading exceeds tissue capacity.',
        zh: '内翻跖屈崴脚最先拉伤外踝前方的距腓前韧带（ATFL），重者累及跟腓韧带（CFL）；绞盘反复超载则诱发跟骨内侧结节足底筋膜炎。',
      },
    },
    telemetry: {
      metricLabel: { en: 'Talocrural / Subtalar', zh: '距小腿 / 距下关节' },
      metricValue: (phase: number, mode: ContractionMode) => {
        const level = getContractionLevel(phase, mode);
        const deg = Math.round(lerp(-15, 35, level));
        return deg >= 0 ? `+${deg}° PF` : `${Math.abs(deg)}° DF`;
      },
      stateLabel: (phase: number, mode: ContractionMode) => {
        const level = getContractionLevel(phase, mode);
        if (mode === 'isometric') return { en: 'Tripod Arch Lock', zh: '三点足弓等长锁稳' };
        if (mode === 'eccentric') return { en: 'Controlled Landing Pronation', zh: '落地缓冲离心控制' };
        return level > 0.55
          ? { en: 'Windlass Engaged · Push-Off', zh: '绞盘拉紧·高刚度蹬伸' }
          : { en: 'Dorsiflexion Ankle Rock', zh: '距骨背屈前移缓冲' };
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

export const TISSUES: TissueSpec[] = RAW_TISSUES.map((tissue) => ({
  ...tissue,
  ...TISSUE_FIELD_DATA[tissue.id],
}));

export const TISSUE_MAP: Record<TissueId, TissueSpec> = TISSUES.reduce(
  (acc, tissue) => {
    acc[tissue.id] = tissue;
    return acc;
  },
  {} as Record<TissueId, TissueSpec>,
);
