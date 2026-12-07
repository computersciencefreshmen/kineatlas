import type { FieldCardSpec, JointRegion, TissueId } from '../types/anatomy';

export interface TissueFieldData {
  regions: JointRegion[];
  searchKeywords: {
    en: string[];
    zh: string[];
  };
  fieldCard: FieldCardSpec;
}

export const TISSUE_FIELD_DATA: Record<TissueId, TissueFieldData> = {
  'biceps-brachii': {
    regions: ['neck-shoulder', 'elbow-wrist'],
    searchKeywords: {
      en: [
        'biceps',
        'bicipital groove',
        'anterior shoulder pain',
        'elbow flexion',
        'supination',
        'slap tear',
        'tendinitis',
        'pull-up',
        'curl',
      ],
      zh: [
        '肱二头肌',
        '前肩痛',
        '结节间沟压痛',
        '长头腱炎',
        '屈肘',
        '旋后',
        '引体向上',
        '弯举',
        '大力水手征',
      ],
    },
    fieldCard: {
      palpation: {
        en: 'Flex elbow to 90° and supinate against light resistance. Trace the firm belly up into the bicipital groove just lateral to the coracoid process (long head tendon) and follow the taut distal cord into the radial tuberosity in the cubital fossa.',
        zh: '屈肘90°并在轻阻力下旋后前臂：沿隆起肌腹向上摸至肩峰前下方、喙突外侧的结节间沟处可触及长头肌腱；向下可在肘窝深处触及止于桡骨粗隆的硬韧腱索。',
      },
      painSignals: [
        {
          en: 'Sharp anterior shoulder pinch in the bicipital groove during bench press bottom position or overhead lowering.',
          zh: '卧推最低点或过顶下放时，肩前方结节间沟处出现尖锐刺痛或弹响。',
        },
        {
          en: 'Shoulder shrugging / anterior humeral glide during curls to compensate for weak scapular depression.',
          zh: '弯举或划船时出现明显耸肩、肱骨头前移代偿，说明肩胛下压与核心稳定不足。',
        },
        {
          en: 'Distal cubital crease ache after heavy pronated/supinated pulling (deadlifts, chin-ups).',
          zh: '大重量正手硬拉或反手引体后，肘窝远端肌腱止点出现牵拉酸痛。',
        },
      ],
      screeningTest: {
        name: {
          en: "Speed's Test (Long Head Tendon Screen)",
          zh: 'Speed 试验（肱二头肌长头腱筛查）',
        },
        procedure: {
          en: 'Client elevates straight arm forward to 60°–90° with forearm fully supinated (palm up) while examiner applies downward resistance at the wrist.',
          zh: '受试者伸直手臂前屈至60°–90°、前臂完全旋后（掌心向上），检查者在腕部施加向下阻力并嘱其对抗维持。',
        },
        positiveSign: {
          en: 'Localized pain or tenderness in the anterior bicipital groove indicates long head tendinopathy or superior labral stress.',
          zh: '结节间沟前侧出现局限性压痛或刺痛，提示肱二头肌长头腱炎或上盂唇（SLAP）受累风险。',
        },
      },
      prescriptions: [
        {
          title: {
            en: 'Eccentric Supinated Incline Curl',
            zh: '上斜仰卧离心旋后弯举',
          },
          dosage: {
            en: '3 sets × 8–10 reps (4s eccentric)',
            zh: '3 组 × 8–10 次（4 秒慢速离心）',
          },
          cue: {
            en: 'Pin shoulder blades back onto the 45° bench; initiate with palm turning up and lower slowly without letting the humeral head roll forward.',
            zh: '肩胛骨贴紧45°斜板不耸肩；由掌心旋后带动屈肘，4秒离心下放全程锁住肱骨头居中。',
          },
        },
        {
          title: {
            en: 'Isometric Wall-Push Supination Hold',
            zh: '屈肘90°抗阻旋后等长激活',
          },
          dosage: {
            en: '3 sets × 20s hold / side',
            zh: '每侧 3 组 × 20 秒静力保持',
          },
          cue: {
            en: 'Keep elbow tucked at ribs, press radial border of fist outward into a band or doorway to rebuild tendon load tolerance.',
            zh: '上臂夹紧肋侧，以拇指侧向外拧转对抗弹力带或门框，安全重建肌腱耐受度。',
          },
        },
        {
          title: {
            en: 'Bicipital Groove & Anterior Capsule Soft-Tissue Release',
            zh: '二头肌腹与前胸小肌筋膜松解',
          },
          dosage: {
            en: '60s per side pre-session',
            zh: '训练前每侧 60 秒轻柔滚压',
          },
          cue: {
            en: 'Glide a lacrosse ball along the mid-belly and medial pec minor border—avoid pressing directly onto the bone of the groove.',
            zh: '用筋膜球沿肌腹中段及胸小肌前缘慢推放松，避开直接死压结节间沟骨面。',
          },
        },
      ],
    },
  },
  'pectoralis-major': {
    regions: ['neck-shoulder'],
    searchKeywords: {
      en: [
        'pectoralis',
        'chest',
        'bench press',
        'rounded shoulders',
        'anterior axillary fold',
        'pectoral strain',
        'upper crossed',
        'push-up',
      ],
      zh: [
        '胸大肌',
        '含胸',
        '圆肩',
        '卧推痛',
        '腋前壁',
        '胸肌拉伤',
        '上交叉综合征',
        '俯卧撑',
      ],
    },
    fieldCard: {
      palpation: {
        en: 'Place fingers just below the medial clavicle to trace the clavicular head, sweep along the lateral sternal border for the sternocostal head, and pinch the thick twisted tendon forming the anterior axillary fold as it dives under the deltoid.',
        zh: '手指置于锁骨内侧半下方可触及锁骨束，沿胸骨外缘向下可摸到胸肋束；内收手臂时，在腋窝前壁可捏及厚实的扭转止点肌腱。',
      },
      painSignals: [
        {
          en: 'Rounded-shoulder posture with protracted scapulae pulling the humeral head anteriorly at rest.',
          zh: '静态站姿出现明显含胸圆肩、肩胛骨前引，导致肱骨头前移并压迫肩峰下间隙。',
        },
        {
          en: 'Anterior axillary crease tightness or sharp sting at the bottom of wide-grip bench press or dips.',
          zh: '宽距卧推或双杠臂屈伸最深处，腋前壁止点处出现紧绷拉扯或锐痛。',
        },
        {
          en: 'Rib flare and lumbar hyperextension during overhead reach caused by tight sternocostal fibers.',
          zh: '举手过顶时因胸肋束过紧拉不动，出现明显肋骨外翻与腰椎反弓代偿。',
        },
      ],
      screeningTest: {
        name: {
          en: 'Supine Pectoralis Length & Rib-Control Screen',
          zh: '仰卧胸大肌延展度与肋廓控制筛查',
        },
        procedure: {
          en: 'Lie supine with knees bent, flatten lower back to floor, and abduct arms to 90° (clavicular) and 135° (sternal) with palms up.',
          zh: '受试者仰卧屈膝、腰椎贴地维持肋骨不外翻，双臂掌心朝上分别外展至90°（测锁骨/胸肋束）与135°（测下束）自然下垂。',
        },
        positiveSign: {
          en: 'Elbows/forearms remain suspended off the table or lumbar spine arches upward to let the arms drop.',
          zh: '前臂/肘部悬空无法贴近床面，或必须靠腰部反弓、肋骨翘起才能让手臂落下，提示胸大肌及胸小肌短缩。',
        },
      },
      prescriptions: [
        {
          title: {
            en: 'Doorway 90°/135° Contract-Relax Release',
            zh: '门框 90°/135° 收缩-放松牵伸',
          },
          dosage: {
            en: '2 sets × (6s press + 25s exhale stretch)',
            zh: '2 组 ×（轻推门框 6 秒 + 呼气延展 25 秒）',
          },
          cue: {
            en: 'Stagger stance, keep ribs stacked down, lightly press forearm into frame for 6s then exhale to glide chest forward without shrugging.',
            zh: '弓箭步稳住骨盆与肋骨不顶腰，前臂轻推门框发力6秒后放松呼气，身体整体前移而非单肩前顶。',
          },
        },
        {
          title: {
            en: 'Tempo Floor Press / Scapular-Anchored Push-Up',
            zh: '肩胛后缩锁定俯卧撑 / 地板卧推',
          },
          dosage: {
            en: '3 sets × 10 reps (3-1-1 tempo)',
            zh: '3 组 × 10 次（3秒下放-1秒停顿-1秒推起）',
          },
          cue: {
            en: 'Maintain 45° elbow tuck and squeeze shoulder blades together slightly as chest lowers to prevent anterior humeral dump.',
            zh: '大臂与躯干呈45°夹角，下放时主动引导肩胛轻微后缩贴肋，严防肩头前扣塌陷。',
          },
        },
        {
          title: {
            en: 'Prone Y-T-W Posterior Counterbalance',
            zh: '俯卧 Y-T-W 背部拮抗强化',
          },
          dosage: {
            en: '2 sets × 10 reps each angle',
            zh: '2 组 × 每个角度各 10 次',
          },
          cue: {
            en: 'Initiate lift from lower trapezius and rhomboids with thumbs pointed up to restore anterior-posterior shoulder balance.',
            zh: '拇指朝上，由中下斜方肌与菱形肌先启动抬臂，重新建立胸背前后力矩平衡。',
          },
        },
      ],
    },
  },
  'forearm-pronation': {
    regions: ['elbow-wrist'],
    searchKeywords: {
      en: [
        'forearm',
        'pronation',
        'supination',
        'tennis elbow',
        'golfer elbow',
        'lateral epicondylitis',
        'medial epicondylitis',
        'wrist pain',
        'radius',
        'ulna',
      ],
      zh: [
        '前臂',
        '旋前',
        '旋后',
        '网球肘',
        '高尔夫球肘',
        '肱骨外上髁炎',
        '内上髁炎',
        '手腕痛',
        '桡骨',
        '尺骨',
      ],
    },
    fieldCard: {
      palpation: {
        en: 'Locate the medial epicondyle and glide 2 cm distally/laterally across the pronator teres belly as the client pronates; for the supinator, palpate just distal to the lateral epicondyle deep beneath the mobile wad (brachioradialis).',
        zh: '在肘内侧摸到肱骨内上髁，向远端外侧斜移约2 cm并嘱受试者旋前，即可触及旋前圆肌；在肱骨外上髁远端、肱桡肌深面可按压到旋后肌与伸腕总腱。',
      },
      painSignals: [
        {
          en: 'Lateral epicondyle sharp ache when gripping a dumbbell, mouse, or pouring a kettle (tennis elbow overload).',
          zh: '抓握哑铃、拧毛巾、用鼠标或倒水时肱骨外上髁锐痛（典型网球肘过载信号）。',
        },
        {
          en: 'Medial elbow tightness and tingling toward the palm/index finger from pronator teres clamping the median nerve.',
          zh: '肘内侧紧绷伴前臂掌侧/示指酸胀麻木，常见于旋前圆肌过紧卡压正中神经。',
        },
        {
          en: 'Wrist flaring or shoulder internal rotation compensating for limited forearm pronation/supination (<75°).',
          zh: '前臂旋转角度不足（<75°）时，翻腕抓握会代偿为手腕甩动或肩关节过度内旋。',
        },
      ],
      screeningTest: {
        name: {
          en: '90°-Elbow Pronation/Supination & Cozen Screen',
          zh: '屈肘90°前臂旋转角 + Cozen 网球肘筛查',
        },
        procedure: {
          en: 'Pin elbows to ribs flexed 90° holding a pen upright in each fist; rotate palms down (pronation) and up (supination), then resist wrist extension with elbow extended.',
          zh: '双肘贴紧肋骨屈曲90°、双手竖握笔杆，分别做极限旋前与旋后对比左右对称度；随后伸肘抗阻背伸手腕（Cozen试验）。',
        },
        positiveSign: {
          en: 'Rotation <75° or >10° side-to-side asymmetry, or sharp lateral epicondyle pain during resisted wrist extension.',
          zh: '旋转角度不足75°、双侧相差>10°，或抗阻伸腕诱发肱骨外上髁锐痛，提示旋前/旋后受限及伸肌总腱过载。',
        },
      },
      prescriptions: [
        {
          title: {
            en: 'Offset Hammer / Mace Pronation-Supination Lever',
            zh: '偏心锤杆抗阻旋前-旋后训练',
          },
          dosage: {
            en: '3 sets × 12 slow rotations / side',
            zh: '每侧 3 组 × 12 次慢速控制旋转',
          },
          cue: {
            en: 'Rest forearm on thigh with elbow at 90°; control 3s rotation to each end range without letting the wrist deviate ulnarly or radially.',
            zh: '前臂稳放于大腿面锁定肘角，用3秒匀速将重锤向旋前与旋后两端控制下放，手腕保持中立不甩动。',
          },
        },
        {
          title: {
            en: 'Tyler Twist / Eccentric Wrist Extensor Load',
            zh: '弹力棒扭转 / 离心伸腕减压练习',
          },
          dosage: {
            en: '3 sets × 15 reps (3s eccentric)',
            zh: '3 组 × 15 次（3 秒离心回放）',
          },
          cue: {
            en: 'Assist wrist into extension with the opposite hand, then slowly lower with the target forearm to remodel lateral epicondyle collagen.',
            zh: '用健侧手辅助抬高患侧手腕至背伸位，再单独由患侧做3秒慢速离心下放，重塑伸腕肌腱胶原排列。',
          },
        },
        {
          title: {
            en: 'Pronator Teres & Brachioradialis Pin-and-Stretch',
            zh: '旋前圆肌与肱桡肌按压滑移松解',
          },
          dosage: {
            en: '45–60s per zone',
            zh: '每处 45–60 秒动态按压伸展',
          },
          cue: {
            en: 'Apply gentle thumb pressure just distal to the medial/lateral elbow creases while slowly rotating forearm through full supination and pronation.',
            zh: '拇指轻柔按住肘内/外侧肌腹压痛点，同时缓慢来回旋转前臂做主动滑动松解。',
          },
        },
      ],
    },
  },
  'deltoid-shoulder': {
    regions: ['neck-shoulder'],
    searchKeywords: {
      en: [
        'deltoid',
        'shoulder',
        'lateral raise',
        'impingement',
        'subacromial',
        'overhead press',
        'axillary nerve',
        'abduction',
      ],
      zh: [
        '三角肌',
        '肩外展',
        '侧平举',
        '肩峰撞击',
        '肩峰下',
        '推举痛',
        '腋神经',
        '方肩',
      ],
    },
    fieldCard: {
      palpation: {
        en: 'Trace the lateral clavicle (anterior head), lateral acromial border (lateral head), and inferior scapular spine (posterior head) converging downward to the V-shaped deltoid tuberosity on the mid-lateral humerus.',
        zh: '依次沿锁骨外1/3（前束）、肩峰外缘（中束）与肩胛冈下缘（后束）向下汇聚，可在肱骨中段外侧摸到“V”形三角肌粗隆止点。',
      },
      painSignals: [
        {
          en: 'Painful arc between 60° and 120° during lateral raises when internal rotation pinches the subacromial space.',
          zh: '侧平举至60°–120°区间出现肩外侧疼痛弧，多因内旋位强行外展诱发肩峰撞击。',
        },
        {
          en: 'Upper trapezius hiking before 30° abduction, turning lateral raises into a neck-shrug pattern.',
          zh: '外展刚过30°就明显耸肩、上斜方肌率先代偿紧绷，造成颈肩酸痛。',
        },
        {
          en: 'Deltoid tuberosity referral ache radiating down the upper lateral arm during overhead pressing.',
          zh: '过顶推举时肱骨外侧三角肌止点区域出现深层酸胀或牵涉痛。',
        },
      ],
      screeningTest: {
        name: {
          en: 'Painful Arc & Scapular-Plane Elevation Check',
          zh: '60°–120°疼痛弧与肩胛平面抬臂对比测试',
        },
        procedure: {
          en: 'Raise straight arms in pure coronal plane with thumbs down, then repeat 30° forward in the scapular plane with thumbs rotated upward (external rotation).',
          zh: '先让双臂在正侧面（冠状面）拇指朝下外展至头顶，再前移30°进入肩胛平面、拇指朝外上方重复抬臂对比。',
        },
        positiveSign: {
          en: 'Mid-arc pain (60°–120°) that eases immediately when switching to external rotation in the scapular plane indicates deltoid upward shear overpowering cuff centering.',
          zh: '正侧面抬臂在60°–120°出现痛感，改到肩胛平面外旋位后痛感明显减轻，提示三角肌向上剪切力压过肩袖下压对位。',
        },
      },
      prescriptions: [
        {
          title: {
            en: 'Scapular-Plane Scaption Raise (30° Forward)',
            zh: '肩胛平面前斜30°侧平举',
          },
          dosage: {
            en: '3 sets × 12–15 reps',
            zh: '3 组 × 12–15 次',
          },
          cue: {
            en: 'Angle arms 30° ahead of the torso, keep thumbs neutral-up, and reach arms outward toward walls rather than shrugging upward.',
            zh: '双臂置于身体前斜30°肩胛平面，拇指微朝上，发力意念是“向两侧墙壁远伸”而非向上耸肩。',
          },
        },
        {
          title: {
            en: 'Band-Resisted Face Pull to External Rotation',
            zh: '弹力带面拉接外旋（后束+肩袖协同）',
          },
          dosage: {
            en: '3 sets × 15 reps (2s squeeze)',
            zh: '3 组 × 15 次（顶峰停顿 2 秒）',
          },
          cue: {
            en: 'Pull rope toward forehead while rotating knuckles back so posterior deltoid and infraspinatus balance anterior tightness.',
            zh: '拉向额头高度同时将手背向后翻旋，让三角肌后束与冈下肌共同平衡前侧紧绷。',
          },
        },
        {
          title: {
            en: 'Anterior Deltoid & Pec-Delt Groove Release',
            zh: '三角肌前束与三角胸大肌沟松解',
          },
          dosage: {
            en: '60s per side',
            zh: '每侧 60 秒轻柔放松',
          },
          cue: {
            en: 'Use light fingertip or soft-ball pressure along the deltopectoral groove just below the lateral clavicle without compressing the cephalic vein.',
            zh: '在锁骨外下方三角胸大肌沟沿线用软球或指腹轻柔滚动，促进前侧筋膜滑移、勿暴力深按。',
          },
        },
      ],
    },
  },
  'scapulothoracic-complex': {
    regions: ['neck-shoulder', 'spine-core'],
    searchKeywords: {
      en: [
        'scapula',
        'scapulothoracic',
        'scapulohumeral rhythm',
        'winged scapula',
        'winging',
        'serratus anterior',
        'trapezius',
        'overhead',
        'impingement',
        'thoracic',
      ],
      zh: [
        '肩胛胸壁复合体',
        '肩胛骨',
        '肩肱节律',
        '翼状肩',
        '翼状肩胛',
        '前锯肌',
        '斜方肌',
        '举手受限',
        '肩峰撞击',
        '含胸驼背',
      ],
    },
    fieldCard: {
      palpation: {
        en: 'Trace the medial scapular border from superior angle to inferior angle (T2–T7 level), palpate the upper trapezius ridge laterally to the acromion, slide inferomedially along the lower trapezius from T7–T12 to the spine root, and feel the serrated finger-like slips of serratus anterior on ribs 4–8 along the mid-axillary line.',
        zh: '沿T2–T7水平摸清肩胛骨内侧缘至下角；上方触及上斜方肌止于肩峰外缘，向内下延至T7–T12可触及下斜方肌；在腋中线第4–8肋表面推掌前伸时可触及前锯肌锯齿状肌腹。',
      },
      painSignals: [
        {
          en: 'Medial scapular border or inferior angle lifting away from the ribcage during push-ups or lowering arms (winged scapula).',
          zh: '做俯卧撑、墙壁滑行或抬臂慢放时，肩胛骨内侧缘或下角翘离胸壁（翼状肩胛代偿）。',
        },
        {
          en: 'Early upper trapezius / levator scapulae neck cramping during overhead reaches due to weak lower trapezius & serratus upward rotation.',
          zh: '前锯肌与下斜方肌上回旋力偶不足，导致举手时上斜方肌与肩胛提肌提前代偿酸僵。',
        },
        {
          en: 'Anterior scapular tilt compressing the subacromial space at 90°–140° elevation.',
          zh: '肩胛骨前倾与上回旋不足，使手臂抬高至90°–140°时大结节撞击肩峰。',
        },
      ],
      screeningTest: {
        name: {
          en: 'Wall Push-Up Plus & Overhead 2:1 Rhythm Screen',
          zh: '靠墙前推（Push-Up Plus）与过顶2:1节律筛查',
        },
        procedure: {
          en: 'Perform a slow wall push-up with maximal protraction at the top, then raise both arms smoothly from 0° to 180° while observing scapular inferior angle travel from behind.',
          zh: '受试者先做慢速靠墙俯卧撑至顶峰用力前推肩胛；随后从体侧匀速举臂至180°再慢放，从后方观察肩胛下角滑动轨迹。',
        },
        positiveSign: {
          en: 'Medial border/inferior angle winging off the ribs during protraction or eccentric lowering, or asymmetric/delayed scapular upward rotation past 60°.',
          zh: '前推或慢放瞬间肩胛内侧缘/下角翘起（翼状肩阳性），或举臂过60°后肩胛骨仍卡滞、无法平滑外旋上移。',
        },
      },
      prescriptions: [
        {
          title: {
            en: 'Forearm Wall Slide with Foam Roller Lift-Off',
            zh: '泡沫轴前臂靠墙上滑（前锯肌+下斜方肌力偶）',
          },
          dosage: {
            en: '3 sets × 10 slow slides',
            zh: '3 组 × 10 次慢速上滑',
          },
          cue: {
            en: 'Keep forearms parallel pressing gently into the roller to wrap the serratus around the ribs, gliding arms up into a Y without flaring lower ribs.',
            zh: '前臂平行轻压泡沫轴激活前锯肌贴肋，保持下肋收紧不顶腰，顺势向上推滑至Y字位。',
          },
        },
        {
          title: {
            en: 'Prone Lower-Trapezius Y-Raise (45°–135°)',
            zh: '俯卧下斜方肌 135° Y 字抬举',
          },
          dosage: {
            en: '3 sets × 12 reps (2s hold)',
            zh: '3 组 × 12 次（顶峰稳停 2 秒）',
          },
          cue: {
            en: 'Depress shoulder blades down toward opposite back pockets before lifting thumbs 10 cm off the floor.',
            zh: '抬臂前先将肩胛骨向对侧后裤袋方向下沉贴紧，再以拇指朝上轻抬手臂约10厘米。',
          },
        },
        {
          title: {
            en: 'Pec Minor & Upper Trap Down-Regulation Release',
            zh: '胸小肌与上斜方肌减张松解',
          },
          dosage: {
            en: '60s per side prior to activation',
            zh: '激活前每侧 60 秒轻柔松解',
          },
          cue: {
            en: 'Release anterior coracoid pull (pec minor) with a soft ball against a wall so the scapula can freely posteriorly tilt and upwardly rotate.',
            zh: '靠墙用软球轻压喙突下方的胸小肌，先解除前侧向下拉扯，再激活前锯肌上回旋。',
          },
        },
      ],
    },
  },
  'rotator-cuff': {
    regions: ['neck-shoulder'],
    searchKeywords: {
      en: [
        'rotator cuff',
        'supraspinatus',
        'infraspinatus',
        'teres minor',
        'subscapularis',
        'impingement',
        'subacromial',
        'external rotation',
        'frozen shoulder',
        'shoulder pain',
      ],
      zh: [
        '肩袖',
        '肩袖肌群',
        '冈上肌',
        '冈下肌',
        '小圆肌',
        '肩胛下肌',
        '肩峰撞击',
        '肩峰下撞击',
        '外旋无力',
        '肩周炎',
        '夜间肩痛',
      ],
    },
    fieldCard: {
      palpation: {
        en: 'Find the scapular spine: palpate superiorly in the supraspinous fossa for supraspinatus, inferiorly in the infraspinous fossa for infraspinatus, slide laterally toward the axillary border for teres minor, and gently reach deep into the anterior axilla against the costal scapular surface for subscapularis.',
        zh: '摸到肩胛冈后：冈上窝深处为冈上肌；冈下窝大面积为冈下肌，外侧腋缘偏上为小圆肌；手臂微外展放松，手指自腋窝前深部轻贴肩胛骨肋面可触及肩胛下肌。',
      },
      painSignals: [
        {
          en: 'Night pain when lying on the affected shoulder or sharp pinch during 70°–120° overhead reach (subacromial impingement).',
          zh: '侧卧压肩夜间痛醒，或手臂抬至70°–120°穿衣取物时肩峰下锐痛（典型肩峰撞击征）。',
        },
        {
          en: 'Humeral head migrating superiorly/anteriorly at the start of abduction, narrowing the subacromial space.',
          zh: '肩外展启动瞬间肱骨头上移前顶，挤压肩峰下滑囊与冈上肌腱。',
        },
        {
          en: 'Inability to hold external rotation at 90° abduction ("horn-blower" drop) or lift hand off the lower back (subscapularis lag).',
          zh: '外展90°位无法维持前臂外旋（吹号征），或手背贴后腰后无法主动向后抬离（肩胛下肌无力）。',
        },
      ],
      screeningTest: {
        name: {
          en: 'Hawkins-Kennedy Impingement & ER Lag Screen',
          zh: 'Hawkins-Kennedy 撞击测试 + 贴肋外旋抗阻筛查',
        },
        procedure: {
          en: 'Flex arm and elbow to 90° in front of chest and gently internally rotate humerus; then tuck elbow to side at 90° and test isometric external rotation and lift-off behind back.',
          zh: '将受试者肩前屈90°、屈肘90°做轻柔被动内旋（Hawkins测试）；随后双肘贴肋做抗阻外旋及手背离腰（Lift-off）对比肌力。',
        },
        positiveSign: {
          en: 'Superior/lateral shoulder pinch on internal rotation confirms subacromial compression; painful weakness on ER/lift-off flags cuff synergy deficit.',
          zh: '被动内旋诱发肩峰前外侧刺痛提示肩峰下撞击；贴肋外旋或离腰抗阻无力/疼痛提示肩袖四肌协同失衡。',
        },
      },
      prescriptions: [
        {
          title: {
            en: 'Towel-Under-Elbow Side-Lying External Rotation',
            zh: '夹毛巾侧卧肩外旋（冈下肌/小圆肌精准激活）',
          },
          dosage: {
            en: '3 sets × 12–15 reps (3s lower)',
            zh: '3 组 × 12–15 次（3 秒慢放）',
          },
          cue: {
            en: 'Tuck a rolled towel between elbow and ribs to center the humeral head and inhibit deltoid substitution while rotating smoothly.',
            zh: '肘内侧夹毛巾卷使肱骨微外展15°改善血供并抑制三角肌代偿，纯靠肩关节轴心旋转。',
          },
        },
        {
          title: {
            en: '90/90 Rhythmic Stabilization / Bottom-Up KB Hold',
            zh: '90/90 肩胛平面壶铃倒立静力对位',
          },
          dosage: {
            en: '3 sets × 20–30s hold',
            zh: '3 组 × 20–30 秒静力稳态控制',
          },
          cue: {
            en: 'Press lightly forward/up in the scapular plane and let co-contraction of all 4 cuff muscles suck the humeral head centrally into the glenoid.',
            zh: '在肩胛平面轻举倒立壶铃或对抗弹力带微扰，诱发肩袖四肌协同收缩将肱骨头稳稳“吸”回关节盂中心。',
          },
        },
        {
          title: {
            en: 'Posterior Capsule Sleeper Stretch & Infraspinatus Release',
            zh: '后关节囊轻柔牵伸与冈下肌球压放松',
          },
          dosage: {
            en: '2 sets × 30s gentle hold',
            zh: '2 组 × 30 秒温和保持（避免弹震）',
          },
          cue: {
            en: 'Pin scapula against wall/mat and glide forearm gently into pain-free internal rotation to relieve posterior tightness that pushes the humeral head forward.',
            zh: '固定肩胛骨后缘贴垫，温和将前臂旋向内旋直至后侧轻度牵拉感，缓解后囊紧张导致的肱骨头前移撞击。',
          },
        },
      ],
    },
  },
  hamstrings: {
    regions: ['hip-pelvis', 'knee'],
    searchKeywords: {
      en: [
        'hamstrings',
        'biceps femoris',
        'semitendinosus',
        'semimembranosus',
        'squat',
        'deadlift',
        'sprint strain',
        'posterior chain',
        'knee flexion',
        'sciatic',
      ],
      zh: [
        '腘绳肌',
        '股二头肌',
        '半腱肌',
        '半膜肌',
        '深蹲',
        '硬拉',
        '短跑拉伤',
        '后链',
        '屈膝',
        '坐骨结节痛',
      ],
    },
    fieldCard: {
      palpation: {
        en: 'Press directly under the gluteal fold to locate the ischial tuberosity origin. Follow the taut distal cords framing the popliteal fossa: biceps femoris laterally down to the fibular head, and semitendinosus/semimembranosus medially to the proximal tibia.',
        zh: '臀沟下缘深按可触及坐骨结节起点；在膝后方屈膝对抗时，外侧可摸到连向腓骨头的股二头肌腱，内侧可摸到条索状半腱/半膜肌腱框出腘窝。',
      },
      painSignals: [
        {
          en: 'Buttock-wink (posterior pelvic tuck) at the bottom of a deep squat or inability to hinge without rounding lumbar spine.',
          zh: '深蹲到底部出现明显“骨盆眨眼（后倾塌腰）”，或做髋铰链俯身时腰椎代偿弯曲。',
        },
        {
          en: 'Deep proximal sit-bone ache during prolonged sitting or uphill running (proximal hamstring tendinopathy).',
          zh: '久坐硬凳或上坡跑时坐骨结节深处酸痛（近端腘绳肌腱病信号）。',
        },
        {
          en: 'Late-swing sprinting twinge along the distal biceps femoris musculotendinous junction.',
          zh: '高速冲刺迈步摆动末期，大腿后外侧肌腱移行区出现突发性拉扯刺痛。',
        },
      ],
      screeningTest: {
        name: {
          en: 'Active Knee Extension (90/90 Straight-Leg Screen)',
          zh: '仰卧 90/90 主动伸膝柔韧与张力筛查',
        },
        procedure: {
          en: 'Lie supine with one leg flat on floor; hold the test hip flexed at exactly 90° and actively extend the knee as far as possible without lifting the pelvis.',
          zh: '仰卧，非测试腿伸直贴垫；测试侧髋关节屈曲固定于90°，在不抬起骨盆的前提下主动伸直膝关节测量剩余屈曲角。',
        },
        positiveSign: {
          en: 'Remaining knee flexion angle >20° from full extension or >10° left-right asymmetry indicates eccentric length restriction or protective neural tension.',
          zh: '距完全伸直仍差20°以上或左右侧相差>10°，提示腘绳肌离心延展不足或保护性高张力。',
        },
      },
      prescriptions: [
        {
          title: {
            en: 'Long-Lever Isometric / Eccentric Slider Bridge',
            zh: '远端滑盘伸髋屈膝离心臀桥',
          },
          dosage: {
            en: '3 sets × 8 reps (4s slide-out)',
            zh: '3 组 × 8 次（4 秒慢速滑出）',
          },
          cue: {
            en: 'Keep ribs down and hips elevated while heels glide smoothly outward until knees are nearly straight; reset with hips lowered if cramping.',
            zh: '收紧核心维持骨盆桥式高度，双脚跟缓慢向前滑出至接近伸直，充分离心加载后链。',
          },
        },
        {
          title: {
            en: 'Romanian Deadlift (RDL) Hip Hinge Patterning',
            zh: '罗马尼亚硬拉髋铰链张力重构',
          },
          dosage: {
            en: '3 sets × 8–10 reps',
            zh: '3 组 × 8–10 次',
          },
          cue: {
            en: 'Unlock knees ~15° and push hips straight back toward the wall behind you, stopping as soon as pelvic backward travel stops.',
            zh: '微屈膝约15°保持小腿垂直，将臀部笔直向后墙推送，一旦骨盆停止后移即止，切忌硬弯腰。',
          },
        },
        {
          title: {
            en: 'Active Sciatic / Hamstring Flossing & Ball Release',
            zh: '坐骨点球压放松 + 主动神经松动',
          },
          dosage: {
            en: '2 sets × 10 pumps / side',
            zh: '每侧 2 组 × 10 次温和滑动',
          },
          cue: {
            en: 'Roll muscle belly gently on a firm ball (avoiding the sciatic nerve midline), then perform gentle supine 90/90 ankle-pump knee extensions.',
            zh: '坐凳用网球避开正中坐骨神经路径轻滚内外侧肌腹，再配合仰卧屈髋90°轻柔伸膝勾脚改善滑动。',
          },
        },
      ],
    },
  },
  'hip-joint-complex': {
    regions: ['hip-pelvis'],
    searchKeywords: {
      en: [
        'hip',
        'hip joint',
        'gluteus maximus',
        'gluteus medius',
        'iliopsoas',
        'psoas',
        'anterior pelvic tilt',
        'trendelenburg',
        'pelvic drop',
        'squat',
        'hip hinge',
        'pinch',
        'fai',
      ],
      zh: [
        '髋关节复合体',
        '髋关节',
        '臀大肌',
        '臀中肌',
        '髂腰肌',
        '骨盆前倾',
        '特伦德伦堡',
        '骨盆下坠',
        '深蹲',
        '髋铰链',
        '髋前夹痛',
        '臀肌失忆',
        '膝内扣',
      ],
    },
    fieldCard: {
      palpation: {
        en: 'Locate the iliac crest and greater trochanter: palpate gluteus medius in the fan-shaped pocket just inferior to the iliac crest above the trochanter; find gluteus maximus across the posterior buttock mass; locate iliopsoas gently in the femoral triangle just lateral to the femoral pulse below the inguinal ligament.',
        zh: '摸到髂嵴与股骨大转子：两者之间的外侧扇形凹陷即为臀中肌；臀部后侧隆起主力为臀大肌；腹股沟韧带下方、股动脉搏动点外侧深部柔按（抬膝时收缩）可感知髂腰肌。',
      },
      painSignals: [
        {
          en: 'Lower-back arching and protruding abdomen at rest or during overhead squats caused by tight iliopsoas pulling anterior pelvic tilt.',
          zh: '站姿或过顶深蹲时因髂腰肌紧绷、臀腹失活引发明显骨盆前倾与腰椎过度前凸。',
        },
        {
          en: 'Contralateral hip drop (Trendelenburg drop) or knee valgus caving inward during single-leg stance, running, or split squats.',
          zh: '单腿站立、跑步着地或弓箭步时对侧骨盆下坠（Trendelenburg征）或支撑侧膝盖内扣代偿。',
        },
        {
          en: 'Anterior hip crease pinching at deep squat depth when glute max fails to glide the femoral head posteriorly.',
          zh: '深蹲至底部时腹股沟前侧夹痛（FAI卡压感），常伴臀大肌募集延迟。',
        },
      ],
      screeningTest: {
        name: {
          en: 'Single-Leg Trendelenburg & Modified Thomas Screen',
          zh: '单腿站立 Trendelenburg 骨盆测试 + 改良 Thomas 试验',
        },
        procedure: {
          en: 'Stand on one leg for 30s watching iliac crests from behind; then sit on table edge, hug one knee to chest, and lower the opposite leg to test hip flexor length.',
          zh: '单腿独立30秒从后方观察双侧髂嵴是否水平；随后坐床沿仰卧抱住一侧膝盖贴胸，观察对侧悬空大腿高度与外展度（改良Thomas测试）。',
        },
        positiveSign: {
          en: 'Non-stance pelvis drops >2° (weak stance gluteus medius), or hanging thigh stays above horizontal (short iliopsoas driving anterior pelvic tilt).',
          zh: '悬空侧骨盆下坠（支撑侧臀中肌无力），或仰卧抱膝时对侧大腿悬空无法贴平床面（髂腰肌短缩引发骨盆前倾）。',
        },
      },
      prescriptions: [
        {
          title: {
            en: 'Posterior-Tilt Split-Stance Hip Flexor Mobilization',
            zh: '后倾骨盆半跪姿髂腰肌动态激活牵伸',
          },
          dosage: {
            en: '2 sets × 30–40s / side',
            zh: '每侧 2 组 × 30–40 秒（不塌腰）',
          },
          cue: {
            en: 'Tuck tailbone under and squeeze back-leg glute maximally before shifting 2 cm forward—you should feel a clean front-hip stretch without lumbar arching.',
            zh: '先收腹卷尾骨完成骨盆后倾，全力夹紧后侧臀肌后再微前移2厘米，腰椎全程保持中立不反弓。',
          },
        },
        {
          title: {
            en: 'Wall-Push Hip Airplane / Banded Lateral Walk',
            zh: '单腿靠墙髋关节水平稳姿 / 迷你带侧向螃蟹步',
          },
          dosage: {
            en: '3 sets × 10 controlled reps / side',
            zh: '每侧 3 组 × 10 次控制稳定',
          },
          cue: {
            en: 'Keep stance knee stacked over 2nd–3rd toe and lift the non-stance iliac crest slightly higher using the stance gluteus medius.',
            zh: '支撑膝稳对第2–3脚趾方向，依靠支撑侧臀中肌发力将悬空侧骨盆微微抬平甚至略高。',
          },
        },
        {
          title: {
            en: 'Glute-Led Squat & Tempo Hip Thrust',
            zh: '屈髋主导深蹲与顶峰停顿臀推',
          },
          dosage: {
            en: '3 sets × 10–12 reps (2s pause)',
            zh: '3 组 × 10–12 次（顶峰夹臀停顿 2 秒）',
          },
          cue: {
            en: 'Keep ribs stacked over pelvis at lockout so hip extension comes purely from gluteus maximus rather than lumbar hyperextension.',
            zh: '推起至顶点时肋骨下沉对准骨盆，确保伸髋力矩纯由臀大肌输出而非靠顶腰完成。',
          },
        },
      ],
    },
  },
  'core-spine': {
    regions: ['spine-core'],
    searchKeywords: {
      en: [
        'core',
        'spine',
        'abdominals',
        'transversus abdominis',
        'rectus abdominis',
        'anterior pelvic tilt',
        'lower back pain',
        'iap',
        'bracing',
        'squat',
        'deadlift',
        'diastasis',
      ],
      zh: [
        '核心',
        '脊柱',
        '腹直肌',
        '腹横肌',
        '竖脊肌',
        '骨盆前倾',
        '腰痛',
        '下背痛',
        '腹内压',
        '深蹲',
        '硬拉',
        '腹直肌分离',
      ],
    },
    fieldCard: {
      palpation: {
        en: 'Slide fingers 2 cm medial and inferior to the ASIS (anterior superior iliac spine) and cough or exhale sharply through pursed lips to feel the deep transversus abdominis tauten beneath the obliques; trace rectus abdominis bellies from pubic symphysis to xiphoid/ribs 5–7.',
        zh: '手指置于髂前上棘（ASIS）内下方约2厘米处，做缩唇吹气或轻咳可触及深层腹横肌横行绷紧；沿腹白线两侧可触及带腱划的腹直肌及外侧腹斜肌。',
      },
      painSignals: [
        {
          en: 'Lower-back stiffness during standing, overhead pressing, or squats due to anterior pelvic tilt and rib flare ("open-scissor" posture).',
          zh: '站立、过顶推举或深蹲时出现肋骨外翻与骨盆前倾（剪刀体态），导致腰椎小关节挤压酸痛。',
        },
        {
          en: 'Abdominal midline doming/coning during sit-ups or leg raises, signaling poor transversus tension or diastasis recti.',
          zh: '仰卧起坐或抬腿时腹部中线隆起“圆锥包”，提示腹横肌深层环抱不足或腹直肌分离风险。',
        },
        {
          en: 'Breath-holding neck strain instead of 360° lateral/posterior waist expansion during heavy braces.',
          zh: '发力憋气时仅胸口上耸、颈部青筋暴起，而腰腹两侧与后腰无法向外撑出360°腹内压。',
        },
      ],
      screeningTest: {
        name: {
          en: 'Dead-Bug Rib-Pelvis Stack & 360° IAP Brace Test',
          zh: '死虫式肋骨-骨盆对位与 360° 腹压维持测试',
        },
        procedure: {
          en: 'Lie supine with hips and knees at 90°, place two fingers under the lumbar curve, create gentle 360° abdominal pressure, and alternately extend one leg toward the floor.',
          zh: '仰卧屈髋屈膝90°，双手轻垫在腰椎下方感知压力，建立温和360°腹压后缓慢交替下放单腿接近地面。',
        },
        positiveSign: {
          en: 'Lumbar arch lifts off fingers, lower ribs pop upward, or belly domes forward before the heel reaches 30° from floor.',
          zh: '单腿下放未接近地面时腰背即脱离手指拱起、下肋骨弹起或腹部中线凸起，提示核心抗伸展稳定不足。',
        },
      },
      prescriptions: [
        {
          title: {
            en: 'Supine 90/90 Balloon / Exhale Dead-Bug',
            zh: '呼气沉肋死虫式（重建肋骨-骨盆罐状对位）',
          },
          dosage: {
            en: '3 sets × 6–8 slow breaths / side',
            zh: '每侧 3 组 × 6–8 次慢呼气控制',
          },
          cue: {
            en: 'Exhale fully to drop lower ribs down toward the pelvis, hold that 360° cylinder pressurized, then inhale smoothly into sides/back while extending one heel.',
            zh: '先完整吐气使下肋沉向骨盆、压稳腰背，维持360°罐状腹压同时向腰侧吸气并慢伸对侧腿。',
          },
        },
        {
          title: {
            en: 'Pallof Press Anti-Rotation Isometric',
            zh: '绳索/弹力带 Pallof 抗旋转推举',
          },
          dosage: {
            en: '3 sets × 10 presses (2s hold) / side',
            zh: '每侧 3 组 × 10 次（前推停顿 2 秒）',
          },
          cue: {
            en: 'Stand square to the anchor, press handle straight out from sternum, and resist any trunk rotation or rib shifting.',
            zh: '身体正对前方、弹力带侧拉，双手从胸骨前笔直推出并停顿2秒，严防躯干被拉偏旋转。',
          },
        },
        {
          title: {
            en: 'McGill Side Plank & Bird-Dog Trio',
            zh: 'McGill 侧桥 + 鸟狗式脊柱抗剪切稳态',
          },
          dosage: {
            en: '2 sets × 20–30s / side',
            zh: '每侧 2 组 × 20–30 秒高质量保持',
          },
          cue: {
            en: 'Maintain neutral spine alignment from ear to ankle; brace at ~30–40% effort with steady nasal breathing rather than maximal crunching.',
            zh: '耳-肩-髋-踝连成直线，以约30%–40%温和发力稳固脊柱并保持平稳鼻呼吸，不追求力竭憋气。',
          },
        },
      ],
    },
  },
  'achilles-tendon': {
    regions: ['ankle-foot'],
    searchKeywords: {
      en: [
        'achilles',
        'achilles tendon',
        'calf',
        'gastrocnemius',
        'soleus',
        'heel pain',
        'tendinopathy',
        'ankle sprain',
        'running',
        'plantarflexion',
      ],
      zh: [
        '跟腱',
        '跟腱炎',
        '小腿三头肌',
        '腓肠肌',
        '比目鱼肌',
        '脚后跟痛',
        '足跟痛',
        '崴脚',
        '跑步膝踝',
        '提踵',
      ],
    },
    fieldCard: {
      palpation: {
        en: 'Pinch the thick cord of the Achilles tendon between thumb and index finger from the calcaneal insertion up 6 cm (monitoring the 2–6 cm watershed zone for nodularity); follow upward to the broad soleus distally and the twin diamond bellies of gastrocnemius proximally.',
        zh: '用拇指与食指轻捏跟骨结节上方2–6 cm处的跟腱束（检查有无增厚或结节压痛）；向上可触及宽扁的比目鱼肌以及小腿上段呈内低外高菱形分布的腓肠肌双头。',
      },
      painSignals: [
        {
          en: 'Morning stiffness and first-step heel-cord ache that "warms up" during light jogging then worsens post-run.',
          zh: '晨起下地第一步跟腱僵硬疼痛，慢跑热身后短暂缓解但跑后或次日加重的典型腱病表现。',
        },
        {
          en: 'Heel-whip, early heel lift, or toe-out compensation during squats when gastroc/soleus stiffness restricts dorsiflexion.',
          zh: '小腿三头肌僵硬限制踝背屈，导致深蹲时提前垫脚跟、外八字或塌足弓代偿。',
        },
        {
          en: 'Loss of springy ankle bounce or asymmetric calf fatigue late in runs or jump landings.',
          zh: '跳跃落地或长跑后段单侧小腿过早酸沉、推进弹性下降。',
        },
      ],
      screeningTest: {
        name: {
          en: 'Single-Leg Calf Raise Capacity & Thompson Check',
          zh: '单腿直立提踵耐力 + 跟腱挤压（Thompson）筛查',
        },
        procedure: {
          en: 'Stand barefoot beside a wall for fingertip balance; perform rhythmic full-range single-leg heel raises (1 rep / 2s) comparing height and reps left vs. right. (For acute trauma: squeeze prone calf to confirm plantarflexion.)',
          zh: '赤足轻扶墙面保持平衡，单腿全幅度匀速提踵（每2秒1次）记录至力竭次数与跟骨抬起高度并对比双侧。（急性外伤时可俯卧挤压小腿腹确认足跖屈连续性。）',
        },
        positiveSign: {
          en: 'Side-to-side deficit >20% (or <25 clean reps in runners), heel wobbling into inversion/eversion, or localized pain in the 2–6 cm mid-portion.',
          zh: '双侧次数差异>20%（跑者常需≥25次）、跟骨抬起晃动失稳，或跟腱中段2–6 cm处诱发局限痛。',
        },
      },
      prescriptions: [
        {
          title: {
            en: 'Isometric Mid-Range Heel-Raise Hold (Analgesic Load)',
            zh: '中段位等长单/双腿提踵镇痛负荷',
          },
          dosage: {
            en: '4 sets × 30–45s hold (2 min rest)',
            zh: '4 组 × 30–45 秒等长保持（组休 2 分钟）',
          },
          cue: {
            en: 'Press evenly through the 1st and 2nd metatarsal heads without rolling onto the outer pinky toes; reduces tendon pain before training.',
            zh: '前脚掌重心稳压第1、2跖骨球下方、避免向外翻倒向小趾侧，常用于跑跳前镇痛激活。',
          },
        },
        {
          title: {
            en: 'Heavy Slow Resistance Straight & Bent-Knee Calf Raise',
            zh: '大重量慢速直腿 + 屈膝提踵（胶原重塑）',
          },
          dosage: {
            en: '3 sets × 8–10 reps (3s up / 3s down)',
            zh: '3 组 × 8–10 次（3 秒起 / 3 秒落）',
          },
          cue: {
            en: 'Include both straight-knee (gastrocnemius) and 30°-bent-knee (soleus) variations on a flat floor first if insertional pain is present.',
            zh: '同时覆盖直膝（腓肠肌）与屈膝30°（比目鱼肌）；若止点痛明显则先在平地起落，暂不下踩台阶过深。',
          },
        },
        {
          title: {
            en: 'Soleus & Gastrocnemius Foam-Roll + Ankle Pogo Progression',
            zh: '小腿肌腹滚压松解 + 轻弹性踝跳过渡',
          },
          dosage: {
            en: '60s release + 2 sets × 20s light pogo',
            zh: '60 秒肌腹松解 + 2 组 × 20 秒轻快小跳',
          },
          cue: {
            en: 'Roll the muscular calf belly (never directly mash the bony tendon insertion); once pain-free, add crisp low-contact ankle pogos to restore elastic recoil.',
            zh: '只滚压中上段肌肉丰厚处（勿直接死压跟腱骨止点）；无痛后加入低振幅快触地踝跳恢复跟腱弹性储能。',
          },
        },
      ],
    },
  },
  'ankle-joint-complex': {
    regions: ['ankle-foot'],
    searchKeywords: {
      en: [
        'ankle',
        'ankle joint',
        'ankle sprain',
        'dorsiflexion',
        'inversion',
        'eversion',
        'atfl',
        'tibialis anterior',
        'fibularis',
        'peroneal',
        'plantar fascia',
        'windlass',
        'flat foot',
        'squat',
        'arch',
      ],
      zh: [
        '踝关节复合体',
        '踝关节',
        '崴脚',
        '踝扭伤',
        '背屈受限',
        '内翻',
        '外翻',
        '距腓前韧带',
        '胫骨前肌',
        '腓骨长短肌',
        '足底筋膜',
        '绞盘机制',
        '扁平足',
        '深蹲',
        '足弓塌陷',
      ],
    },
    fieldCard: {
      palpation: {
        en: 'Identify the medial and lateral malleoli: palpate the anterior talofibular ligament (ATFL) in the soft hollow just anteroinferior to the lateral malleolus (classic sprain site), trace fibularis longus/brevis tendons wrapping behind the lateral malleolus, feel tibialis anterior cord across the anterior ankle crease, and trace the plantar fascia tautening under the medial arch when extending the big toe.',
        zh: '摸到内、外踝：外踝前下方软凹处为距腓前韧带（ATFL，崴脚最易拉伤位）；外踝后方沟槽可触及腓骨长/短肌腱；踝前内侧背屈时可摸到粗大的胫骨前肌腱；主动翘起大脚趾时，足底内侧弓可触及绷紧的足底筋膜。',
      },
      painSignals: [
        {
          en: 'Recurrent lateral ankle rolling ("giving way" / ATFL instability) from delayed fibularis eversion reflex.',
          zh: '行走或变向时反复习惯性崴脚（外侧不稳感），常因腓骨长短肌外翻保护反射延迟。',
        },
        {
          en: 'Heels lifting early, knee caving inward, or torso folding forward during squats due to restricted talocrural dorsiflexion (<10 cm knee-to-wall).',
          zh: '距小腿关节背屈受限（靠墙屈膝测距<10 cm）导致深蹲时脚跟抬起、膝内扣或躯干过度前倾。',
        },
        {
          en: 'Medial arch collapse (overpronation) or plantar heel pain when plantar fascia windlass tension fails during push-off.',
          zh: '蹬伸推进时足底筋膜绞盘机制失效，出现足弓塌陷、足底痛或内踝牵拉酸胀。',
        },
      ],
      screeningTest: {
        name: {
          en: 'Weight-Bearing Knee-to-Wall Dorsiflexion & Jack Windlass Test',
          zh: '负重靠墙屈膝背屈测距 + 大脚趾背伸绞盘测试',
        },
        procedure: {
          en: 'Place bare toes facing a wall, keep heel glued flat to the floor, and lunge knee straight over 2nd toe to touch the wall—measure max toe-to-wall distance; then passively extend the 1st MTP (big toe) while standing.',
          zh: '赤足面向墙面站立，脚跟始终死贴地面，膝盖正对第2脚趾向前顶触墙面，测量脚尖距墙最大距离；随后站立位被动背伸大脚趾观察足弓反应（Jack测试）。',
        },
        positiveSign: {
          en: 'Knee-to-wall <10 cm (or >1.5 cm asymmetry) indicates talocrural dorsiflexion block; arch failing to rise on big-toe extension flags plantar windlass dysfunction.',
          zh: '距墙<10厘米或双侧差>1.5厘米提示踝背屈受限；大脚趾上翘后内侧足弓未随之升高，提示足底筋膜绞盘/足内在肌功能不足。',
        },
      },
      prescriptions: [
        {
          title: {
            en: 'Banded Talocrural Posterior-Glide Dorsiflexion',
            zh: '弹力带距骨后滑辅助负重背屈松动',
          },
          dosage: {
            en: '2 sets × 12 slow lunges / side',
            zh: '每侧 2 组 × 12 次慢速前顶',
          },
          cue: {
            en: 'Loop a heavy band low below the malleoli pulling backward onto the talus (not high on the shin) to clear anterior ankle pinching while driving knee over toes.',
            zh: '弹力带套在内外踝正下方距骨颈处向后拉（勿套在小腿高处），防踝前卡夹，同时压实脚跟前顶膝盖。',
          },
        },
        {
          title: {
            en: 'Band-Resisted Eversion + Single-Leg Tripod Balance',
            zh: '弹力带抗阻足外翻（腓骨肌）+ 单足三点稳姿',
          },
          dosage: {
            en: '3 sets × 15 reps + 20s tripod hold',
            zh: '3 组 × 15 次外翻 + 20 秒三点单足平衡',
          },
          cue: {
            en: 'Anchor the heel and big-toe/pinky-toe tripod while turning the forefoot outward against the band without rotating the shin.',
            zh: '保持小腿骨不随动，纯粹由外踝后侧腓骨长短肌发力向外翻转脚掌；随后赤足三点踩稳做单脚平衡。',
          },
        },
        {
          title: {
            en: 'Short-Foot Arch Dome & Big-Toe Windlass Raise',
            zh: '短足足弓拱起 + 大脚趾负重绞盘提踵',
          },
          dosage: {
            en: '3 sets × 10 holds (5s) / side',
            zh: '每侧 3 组 × 10 次（维持拱起 5 秒）',
          },
          cue: {
            en: 'Pull the 1st metatarsal head gently toward the heel to lift the medial arch without curling toes ("claws"), then perform controlled heel raises.',
            zh: '不勾抓脚趾，意念把第1跖骨球轻拉向脚跟使内侧足弓自然拱起，再过渡至控制提踵强化足底绞盘。',
          },
        },
      ],
    },
  },
  diaphragm: {
    regions: ['spine-core'],
    searchKeywords: {
      en: [
        'diaphragm',
        'breathing',
        'respiration',
        'rib flare',
        'zoa',
        'zone of apposition',
        'neck tightness',
        'core bracing',
        'phrenic',
      ],
      zh: [
        '膈肌',
        '呼吸',
        '胸式呼吸',
        '肋骨外翻',
        '呼吸模式',
        '腹式呼吸',
        '颈肩紧张',
        '核心呼吸',
        '膈神经',
      ],
    },
    fieldCard: {
      palpation: {
        en: 'Place thumbs gently along the inferior costal margin (ribs 7–10) laterally and anteriorly; instruct a slow nasal inhale so the lower ribs expand laterally outward ("bucket-handle") under your fingertips rather than lifting upward toward the chin.',
        zh: '双手轻贴第7–10肋弓下缘及侧胸廓，嘱受试者慢速鼻吸气：健康膈肌运动时手掌应感到下肋向两侧横向展开（提桶柄效应），而非胸骨向上耸向颈部。',
      },
      painSignals: [
        {
          en: 'Accessory-breathing neck fatigue: sternocleidomastoid and scalenes visibly firing on quiet inhalation.',
          zh: '安静呼吸时即出现耸肩、胸锁乳突肌与斜角肌发硬，呈现代偿性“高位胸式呼吸”。',
        },
        {
          en: 'Persistent lower rib flare and inability to stack thorax over pelvis during dead-bugs or overhead lifts.',
          zh: '仰卧或举手时下肋骨持续向外翘起，膈肌无法与盆底形成平行“对合区（ZOA）”。',
        },
        {
          en: 'Early stitch/side-cramp or rapid breathlessness under moderate aerobic or core-bracing demands.',
          zh: '中等强度跑跳或核心支撑下极易出现肋下岔气或气短代偿。',
        },
      ],
      screeningTest: {
        name: {
          en: 'Hi-Lo Chest vs. Belly & 360° Lateral Rib Expansion Check',
          zh: '胸腹高低手 + 侧肋 360° 呼吸扩张筛查',
        },
        procedure: {
          en: 'Place one hand on the upper sternum and one on the lateral lower ribs/navel; observe 4 normal resting breaths followed by 2 deep nasal inhales and complete pursed-lip exhales.',
          zh: '仰卧一手放上胸骨、一手贴侧下肋与脐周，先观察4次自然呼吸，再做2次深鼻吸气与完整缩唇吐气对比胸腹起伏顺序。',
        },
        positiveSign: {
          en: 'Upper chest hand rises first while lateral ribs fail to widen, or lower ribs stay permanently flared even at end-exhale.',
          zh: '吸气时上胸骨手先向上顶起而侧下肋毫无横向扩张，或完整吐气末肋弓仍无法向内下方回落对位。',
        },
      },
      prescriptions: [
        {
          title: {
            en: '90/90 Wall-Supported ZOA Crocodile/Balloon Breathing',
            zh: '90/90 脚踩墙面重建对合区（ZOA）呼吸',
          },
          dosage: {
            en: '3 sets × 5 slow breath cycles',
            zh: '3 组 × 5 次慢深呼吸周期',
          },
          cue: {
            en: 'Gently dig heels down the wall to tuck the pelvis slightly, exhale 6s until lower ribs melt down, pause 2s, then inhale softly through nose into the back ribs.',
            zh: '仰卧屈髋膝90°脚轻踩墙面下拉使骨盆微后倾，缓慢吐气6秒至下肋完全回落，屏息2秒后再温和鼻吸气撑开后背肋廓。',
          },
        },
        {
          title: {
            en: 'Crocodile Belly Breathing (Prone Tactile Feedback)',
            zh: '俯卧鳄鱼式 360° 腹腰呼吸',
          },
          dosage: {
            en: '2 min daily / pre-training',
            zh: '每日或训前 2 分钟练习',
          },
          cue: {
            en: 'Rest forehead on hands, breathe softly against the floor so your lateral waist and lower back expand outward while neck stays completely relaxed.',
            zh: '额头枕手背俯卧，用轻柔鼻吸气将腹部轻推向地面并带动腰侧与后背微微鼓起，全程肩颈完全放松。',
          },
        },
        {
          title: {
            en: 'Costal Margin & Sub-Diaphragmatic Gentle Sweep',
            zh: '肋弓下缘温和呼吸同步松解',
          },
          dosage: {
            en: '4–5 exhale cycles / side',
            zh: '每侧 4–5 次呼气同步滑按',
          },
          cue: {
            en: 'With knees bent and belly soft, slide fingertips gently just beneath the costal arch only during slow exhalation—stop immediately if sharp discomfort occurs.',
            zh: '仰卧屈膝放松腹壁，仅在缓慢呼气腹肌松软时用指腹顺肋弓内缘轻柔滑按，若有不适即刻停止。',
          },
        },
      ],
    },
  },
  'cardiac-myocardium': {
    regions: [],
    searchKeywords: {
      en: [
        'cardiac',
        'heart',
        'myocardium',
        'valves',
        'systole',
        'diastole',
        'stroke volume',
        'aerobic',
        'vo2',
        'zone 2',
        'heart rate',
        'cardiovascular',
      ],
      zh: [
        '心肌',
        '心脏',
        '心瓣膜',
        '收缩期',
        '舒张期',
        '每搏输出量',
        '有氧能力',
        '心率',
        '二区有氧',
        '心血管',
        '窦房结',
      ],
    },
    fieldCard: {
      palpation: {
        en: 'Surface landmarking & pulse check: locate the apical impulse (point of maximal impulse) at the left 5th intercostal space along the midclavicular line; monitor radial pulse just lateral to flexor carpi radialis tendon at the wrist or carotid pulse softly below the jaw angle (one side at a time).',
        zh: '体表心尖搏动位于左锁骨中线第5肋间；运动现场监测心律可在腕部桡侧腕屈肌腱外侧触及桡动脉搏动，或单侧轻触下颌角下方颈动脉搏动（严禁双侧同时按压）。',
      },
      painSignals: [
        {
          en: 'RED FLAG: Chest pressure, tightness, jaw/left-arm radiating discomfort, unexplained dizziness, or syncope during exertion—stop immediately and seek medical evaluation.',
          zh: '红色警报：运动中出现胸闷压榨痛、下颌/左臂放射痛、无诱因头晕或黑曚——立即停止运动并及时就医排查。',
        },
        {
          en: 'Delayed post-exercise heart-rate recovery (<12 bpm drop in 1 minute) reflecting autonomic fatigue or poor aerobic conditioning.',
          zh: '高强度运动停下后1分钟心率回落不足12次/分，提示自主神经恢复能力或有氧基础薄弱。',
        },
        {
          en: 'Cardiac drift (heart rate climbing >10% at constant pace) indicating dehydration, thermal stress, or insufficient stroke volume endurance.',
          zh: '配速不变但心率持续漂移攀升>10%，常提示脱水、热应激或每搏输出量耐力不足。',
        },
      ],
      screeningTest: {
        name: {
          en: '1-Minute Heart Rate Recovery (HRR1) & Talk Test',
          zh: '1 分钟心率恢复测试（HRR1）+ 谈话负荷筛查',
        },
        procedure: {
          en: 'Perform 3–5 minutes of steady submaximal cardio, verify conversational speaking comfort ("Talk Test"), record peak HR, then stop/walk gently and re-measure HR at exactly 60 seconds.',
          zh: '完成3–5分钟中等强度稳态有氧后检验是否能完整说出短句（谈话测试），记录峰值心率后转为站立/慢走，精确在60秒时复测心率差值。',
        },
        positiveSign: {
          en: 'HR drop <12–15 bpm at 60s or disproportionate breathlessness/palpitations at light effort warrants scaling intensity and baseline cardiac screening.',
          zh: '停表60秒心率下降不足12–15次/分，或低负荷即出现不成比例的气促心悸，应下调训练负荷并建议医学评估。',
        },
      },
      prescriptions: [
        {
          title: {
            en: 'Zone 2 Eccentric-Diastolic Volume Conditioning',
            zh: 'Zone 2 稳态有氧（提升心室舒张充盈与每搏量）',
          },
          dosage: {
            en: '30–45 min × 3–4 sessions / week',
            zh: '每周 3–4 次 × 30–45 分钟',
          },
          cue: {
            en: 'Hold nasal/conversational pace (~65–75% HRmax) to maximize ventricular diastolic filling time and capillary density without sympathetic burnout.',
            zh: '维持可顺畅交谈或鼻呼吸强度（约65%–75%最大心率），拉长舒张期充盈时间并促进心肌与骨骼肌毛细血管增生。',
          },
        },
        {
          title: {
            en: 'Structured Cool-Down & Vagal Paced Breathing',
            zh: '训练后渐进冷身与迷走神经慢呼吸回落',
          },
          dosage: {
            en: '3–5 min post-session (4s in / 6s out)',
            zh: '每次练后 3–5 分钟（吸 4 秒 / 呼 6 秒）',
          },
          cue: {
            en: 'Never stop abruptly after heavy sets or sprints—walk smoothly while lengthening exhales to avoid venous pooling and accelerate parasympathetic rebound.',
            zh: '大负荷或冲刺后切忌原地骤停，保持缓步走动并延长呼气，防止静脉回流骤降并加速迷走神经恢复。',
          },
        },
        {
          title: {
            en: 'Aerobic Interval Tolerance Block (Norwegian 4×4 Scaled)',
            zh: '阶梯式有氧间歇（按基线缩放）',
          },
          dosage: {
            en: '1×/week: 4 × 2–4 min @ 85% HRmax',
            zh: '每周 1 次：4 组 × 2–4 分钟高有氧间歇',
          },
          cue: {
            en: 'Only layer onto a solid Zone 2 base; maintain controlled rhythm and 2–3 min active recovery between intervals.',
            zh: '仅在具备4周以上Zone 2基线后叠加，间歇之间保持2–3分钟轻活动恢复，提升峰值心输出量。',
          },
        },
      ],
    },
  },
  sarcomere: {
    regions: [],
    searchKeywords: {
      en: [
        'sarcomere',
        'actin',
        'myosin',
        'cross-bridge',
        'titin',
        'hypertrophy',
        'eccentric',
        'doms',
        'length tension',
        'z-disc',
        'muscle physiology',
      ],
      zh: [
        '肌节',
        '肌动蛋白',
        '肌球蛋白',
        '横桥',
        '肌联蛋白',
        '肌肥大',
        '延迟性肌肉酸痛',
        '离心收缩',
        '长度张力曲线',
        '肌肉生理',
      ],
    },
    fieldCard: {
      palpation: {
        en: 'Microscopic unit (~2.0–2.6 µm) within every skeletal myofibril—cannot be palpated individually, yet millions aligned in series and parallel create every palpable muscle belly bulge, tendon stretch, and length-tension change across limb joints.',
        zh: '微观收缩单元（长约2.0–2.6 µm）无法单独触诊，但数百万个肌节串联（决定延展性与缩短速度）与并联（决定肌肉横截面积与最大肌力）共同构成了体表可触及的所有肌腹隆起。',
      },
      painSignals: [
        {
          en: 'Delayed-onset muscle soreness (DOMS, 24–72h peak) after unaccustomed eccentric Z-disc micro-disruption and titin strain.',
          zh: '初次或超负荷离心训练后24–72小时出现延迟性肌肉酸痛（DOMS），源自Z线微损伤与肌联蛋白高张力。',
        },
        {
          en: 'Active insufficiency cramping or rapid force drop when trying to squeeze a muscle at extremely shortened joint angles.',
          zh: '在关节极度缩短位发力时出现主动不足或易抽筋（肌丝过度重叠、横桥有效结合位点下降）。',
        },
        {
          en: 'Strength plateau from training only partial shortened ranges without loading the lengthened (~2.2–2.5 µm) mechanical tension zone.',
          zh: '长期只做半程缩短位训练导致力量与肌肥大停滞，错失肌节在拉长位的高机械张力刺激。',
        },
      ],
      screeningTest: {
        name: {
          en: 'Full-ROM Length-Tension Control & Eccentric Tempo Check',
          zh: '全幅度长度-张力控制与 3 秒离心稳态评估',
        },
        procedure: {
          en: 'Perform a bodyweight or light-load multi-joint pattern (squat, push-up, or curl) using a strict 3-second eccentric descent and 1-second pause at the lengthened end-range.',
          zh: '选取自重或轻负荷基础动作（如深蹲、俯卧撑或弯举），严格按“3秒离心下放 + 最低拉长位停顿1秒”执行5次。',
        },
        positiveSign: {
          en: 'Loss of control, shaking, or bouncing through the bottom lengthened 25% of range indicates poor cross-bridge/titin eccentric capacity at long sarcomere lengths.',
          zh: '在动作最后25%拉长区间出现失控坠落、抖动或必须借反弹起身，提示长肌节区间的离心控制与耐受不足。',
        },
      },
      prescriptions: [
        {
          title: {
            en: 'Paused Lengthened-Position Resistance Training',
            zh: '拉长位停顿全幅度抗阻（刺激肌节串联/并联适应）',
          },
          dosage: {
            en: '3 sets × 8–12 reps (1s pause at stretch)',
            zh: '3 组 × 8–12 次（最深拉长位停顿 1 秒）',
          },
          cue: {
            en: 'Eliminate bottom-end bounce; pausing 1 second near optimal-to-long overlap maximizes mechanical tension across titin and myosin heads.',
            zh: '消除底部惯性反弹，在肌节充分拉长位可控停顿1秒，同时激活横桥机械张力与肌联蛋白信号通路。',
          },
        },
        {
          title: {
            en: 'Controlled 3–4s Eccentric Overload Progression',
            zh: '渐进式 3–4 秒离心收缩控制（预防 DOMS 撕裂）',
          },
          dosage: {
            en: '2–3 sets × 6–8 reps',
            zh: '2–3 组 × 6–8 次',
          },
          cue: {
            en: 'Ramp eccentric volume gradually over 2–3 weeks ("repeated-bout effect") to reinforce Z-disc scaffolding and add sarcomeres in series.',
            zh: '利用“重复回合保护效应”，用2–3周循序加大离心时间或负荷，增强Z线稳定性并促进肌节串联增长。',
          },
        },
        {
          title: {
            en: 'Post-Session Active Flush & Hydration/Electrolyte Recovery',
            zh: '练后低负荷主动泵血与电解质恢复',
          },
          dosage: {
            en: '5–8 min light cycling/walking',
            zh: '练后 5–8 分钟低阻力主动循环',
          },
          cue: {
            en: 'Gentle rhythmic contractions clear metabolic byproducts and support sarcoplasmic Ca²⁺ reuptake via SERCA pumps without adding tissue strain.',
            zh: '通过轻柔节律性收缩促进局部微循环代谢，辅助肌浆网SERCA钙泵回摄钙离子，缓解僵硬。',
          },
        },
      ],
    },
  },
  'quadriceps-femoris': {
    regions: ['hip-pelvis', 'knee'],
    searchKeywords: {
      en: [
        'quadriceps',
        'rectus femoris',
        'vastus lateralis',
        'vastus medialis',
        'vmo',
        'vastus intermedius',
        'patellar tendinitis',
        'patellofemoral pain',
        'runner knee',
        'squat',
        'knee extension',
      ],
      zh: [
        '股四头肌',
        '大腿前群',
        '股直肌',
        '股外侧肌',
        '股内侧肌',
        'VMO',
        '股中间肌',
        '髌腱炎',
        '跳跃膝',
        '膝前痛',
        '深蹲',
        '伸膝',
        '髌骨轨迹',
      ],
    },
    fieldCard: {
      palpation: {
        en: 'Seated knee extension lock: trace the central longitudinal cord of rectus femoris up toward the AIIS; palpate the broad vastus lateralis sweep laterally and the teardrop VMO belly just medial-superior to the patella.',
        zh: '坐姿伸膝锁紧时：沿大腿正中向上摸到呈梭形纵行的股直肌并追至髂前下棘；外侧可大面积触及股外侧肌，髌骨内上方摸到如水滴般凸起的股内侧肌斜头（VMO）；下端紧绷白带即髌韧带止于胫骨粗隆。',
      },
      painSignals: [
        {
          en: 'Jumping / deep squat knee-front ache just below the patella points to patellar tendinopathy ("jumper’s knee") from overload.',
          zh: '跳跃落地或深蹲底端时髌骨下极锐痛，典型提示髌腱炎（跳跃膝）负荷过载。',
        },
        {
          en: 'Stair-descent or prolonged sitting pain behind the patella ("movie sign") reflects VMO lag letting the patella drift laterally.',
          zh: '上下楼梯或久坐后髌后磨痛（电影院征），常因股内侧肌斜头（VMO）激活滞后、外侧过紧导致髌骨外移挤压。',
        },
        {
          en: 'Tight rectus femoris pulls the pelvis anteriorly during split squats or kicks, pinching the anterior hip crease.',
          zh: '股直肌长期紧张会在分腿蹲或抬腿时拉扯髂前下棘造成骨盆前倾及髋前侧卡压。',
        },
      ],
      screeningTest: {
        name: {
          en: 'Ely Rectus Femoris Test + Step-Down VMO Control',
          zh: 'Ely 股直肌紧张筛查 + 单腿下台阶控制测试',
        },
        procedure: {
          en: '1) Prone: passively flex the heel toward the glute; 2) Standing on a 15 cm box, lower the opposite heel slowly over 3 seconds.',
          zh: '①俯卧位屈膝将脚跟推向臀部，观察骨盆是否代偿抬离床面；②站立15cm台阶做3秒慢速单腿下踩。',
        },
        positiveSign: {
          en: 'Ipsilateral hip pops upward on heel-to-glute (short rectus femoris) or knee collapses medially / trembles during slow step-down.',
          zh: '俯卧屈膝时同侧臀部翘起提示股直肌过短；单腿下台阶时膝内扣或抖动提示VMO与臀中肌控制不足。',
        },
      },
      prescriptions: [
        {
          title: {
            en: 'Terminal Knee Extension (TKE) / Poliquin Step-Up (VMO Target)',
            zh: '终末伸膝弹力带激活 / Poliquin 垫跟微蹲（靶向 VMO）',
          },
          dosage: {
            en: '3 sets × 12–15 reps / side',
            zh: '每侧 3 组 × 12–15 次',
          },
          cue: {
            en: 'Track knee directly over the 2nd–3rd toe and pause 1s squeezing the teardrop VMO belly at top lockout.',
            zh: '膝盖正对第二三脚趾，蹬直顶端刻意挤压髌骨内上方VMO水滴状肌腹停留1秒。',
          },
        },
        {
          title: {
            en: 'Heel-Elevated Eccentric Squat / Spanish Squat Hold',
            zh: '垫跟慢速离心深蹲 / 西班牙带静蹲（修复髌腱耐受）',
          },
          dosage: {
            en: '3 sets × 30–45s hold or 3s down',
            zh: '3 组 × 30–45 秒等长或 3 秒离心下蹲',
          },
          cue: {
            en: 'Keep torso upright to bias knees forward safely; load patellar tendon steadily without bouncing out of the bottom.',
            zh: '躯干直立安全前移膝盖，在无锐痛范围内平稳加载髌腱并杜绝底部反弹。',
          },
        },
        {
          title: {
            en: 'Couch Stretch + Lateral Quad / ITB Roll',
            zh: '沙发拉伸（股直肌）+ 股外侧肌轻柔松解',
          },
          dosage: {
            en: '60s stretch + 60s roll / side',
            zh: '每侧拉伸 60 秒 + 滚压 60 秒',
          },
          cue: {
            en: 'Tuck pelvis posteriorly (squeeze glute) during couch stretch so tension hits rectus femoris rather than overarching the lower back.',
            zh: '做沙发拉伸时先夹臀骨盆后倾，把拉伸感锁在股直肌前侧而不是塌腰代偿。',
          },
        },
      ],
    },
  },
  'thigh-adductor-lateral': {
    regions: ['hip-pelvis', 'knee'],
    searchKeywords: {
      en: [
        'adductor',
        'groin',
        'gracilis',
        'adductor longus',
        'adductor magnus',
        'pectineus',
        'tfl',
        'iliotibial band',
        'it band',
        'itb syndrome',
        'runner knee',
        'gerdy tubercle',
        'pes anserinus',
        'knee valgus',
      ],
      zh: [
        '大腿内侧',
        '大腿外侧',
        '内收肌',
        '腹股沟痛',
        '长收肌',
        '大收肌',
        '耻骨肌',
        '股薄肌',
        '鹅足炎',
        '阔筋膜张肌',
        'TFL',
        '髂胫束',
        'ITB',
        '跑步膝',
        '膝外侧痛',
        '膝内扣',
        'X型腿',
      ],
    },
    fieldCard: {
      palpation: {
        en: 'Supine hip slightly flexed/abducted: palpate the taut cord of adductor longus just inferior to the pubic tubercle and gracilis running medially down to pes anserinus; laterally palpate TFL distal to ASIS and trace the firm ITB strap down to Gerdy’s tubercle.',
        zh: '仰卧微屈髋外展：内侧在耻骨结节下方即可摸到紧绷如绳的长收肌，沿大腿最内侧向下摸到止于鹅足的股薄肌；外侧在髂前上棘下方触及阔筋膜张肌，顺大腿外侧缘向下直至胫骨外侧髁前方Gerdy结节可摸到坚韧髂胫束带。',
      },
      painSignals: [
        {
          en: 'Lateral knee friction ache during running downhill/5 km+ signals ITB compression over lateral femoral epicondyle ("runner’s knee").',
          zh: '跑步5公里后或下坡时膝关节外侧针刺/摩擦痛，典型提示髂胫束（ITB）外上髁摩擦综合征。',
        },
        {
          en: 'Groin pull / sharp pain during rapid change-of-direction or Copenhagen planks points to adductor longus origin overload.',
          zh: '足球急停变向或侧向跨步时腹股沟/耻骨旁刺痛，多源于长收肌近端起止点拉伤或耻骨炎。',
        },
        {
          en: 'Medial knee pain ~4 cm below joint line stems from pes anserinus bursitis (tight gracilis + semitendinosus + sartorius).',
          zh: '膝关节内下方约4cm处按压痛，常见于股薄肌与半腱肌过度紧张牵拉引发的鹅足滑囊炎。',
        },
      ],
      screeningTest: {
        name: {
          en: 'Ober ITB Tension Test + Squeeze Adductor Pain Provocation',
          zh: 'Ober 髂胫束紧张试验 + 屈膝45°内收挤压测试',
        },
        procedure: {
          en: '1) Sidelying with pelvis stacked vertical, passively extend & lower top leg toward table (Ober); 2) Hook-lying, squeeze fist firmly between knees.',
          zh: '①健侧卧稳定骨盆，患腿屈膝90°微后伸后放松下落观察是否卡在半空；②仰卧屈膝45°夹紧双拳评估腹股沟对称发力与疼痛。',
        },
        positiveSign: {
          en: 'Top knee hovers above horizontal without dropping = tight TFL/ITB; sharp asymmetric groin pain on squeeze = adductor tendinopathy.',
          zh: '上方大腿悬空难以下落提示TFL/髂胫束过紧；夹紧测试时单侧腹股沟刺痛提示内收肌群劳损。',
        },
      },
      prescriptions: [
        {
          title: {
            en: 'Copenhagen Adductor Plank (Short/Long Lever)',
            zh: '哥本哈根内收肌平板支撑（强效防腹股沟拉伤）',
          },
          dosage: {
            en: '2–3 sets × 15–30s / side',
            zh: '每侧 2–3 组 × 15–30 秒',
          },
          cue: {
            en: 'Start with knee-supported short lever before progressing to ankle support; keep pelvis stacked without sagging.',
            zh: '初学者用膝盖支撑（短力臂）起步，逐步过渡到脚踝支撑；保持髋骨盆稳定不塌腰。',
          },
        },
        {
          title: {
            en: 'TFL & Glute-Med Rebalance (Clamshell + Foam Roll Muscle Only)',
            zh: '阔筋膜张肌肌肉滚压 + 臀中肌蚌式外展重平衡',
          },
          dosage: {
            en: '45s TFL roll + 3 × 15 clamshells',
            zh: '滚压 TFL 45 秒 + 蚌式 3 组 × 15 次',
          },
          cue: {
            en: 'Roll the fleshy TFL belly & vastus lateralis rather than hammering directly on the bony lateral knee ITB insertion; strengthen glute medius to offload TFL.',
            zh: '只滚压髋外侧有肉的TFL与股外侧肌，切忌死压膝外侧骨突；配合臀中肌激活让TFL不再代偿绷紧。',
          },
        },
        {
          title: {
            en: '90/90 Adductor Rockback & Isometric Ball Squeeze',
            zh: '跪姿侧伸腿动态滑移 + 坐姿夹球内收激活',
          },
          dosage: {
            en: '2 sets × 10 rockbacks / side',
            zh: '每侧 2 组 × 10 次慢速动态拉伸',
          },
          cue: {
            en: 'Keep spine neutral as hips glide back so stretch distributes safely across adductor magnus and gracilis.',
            zh: '脊柱中立向后坐臀，让内收大肌与股薄肌在全长可控状态下舒展。',
          },
        },
      ],
    },
  },
};
