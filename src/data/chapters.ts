import type { ChapterSpec } from '../types/anatomy';

export const CHAPTERS: ChapterSpec[] = [
  {
    id: 1,
    code: '01',
    title: {
      en: 'Anatomy Basics',
      zh: '解剖基础与微观收缩',
    },
    subtitle: {
      en: 'Planes of motion, origin/insertion logic, fiber architecture & sarcomere cross-bridges',
      zh: '运动平面、起止点逻辑、肌纤维排列与肌节横桥滑行机制',
    },
    videoCount: 1,
    plateCount: 1,
    featuredTissueId: 'sarcomere',
    region: {
      en: 'Foundations & Micro',
      zh: '基础与微观层',
    },
  },
  {
    id: 2,
    code: '02',
    title: {
      en: 'Spine & Breathing',
      zh: '脊柱、胸腔与呼吸',
    },
    subtitle: {
      en: 'Thoracic cage mechanics, diaphragmatic dome excursion & involuntary cardiac pump',
      zh: '胸廓呼吸杠杆、膈肌穹顶升降及心肌螺旋泵血节律',
    },
    videoCount: 2,
    plateCount: 2,
    featuredTissueId: 'diaphragm',
    region: {
      en: 'Thorax & Vital Pump',
      zh: '胸腔与内脏引擎',
    },
  },
  {
    id: 3,
    code: '03',
    title: {
      en: 'Neck & Cervical',
      zh: '颈部与颈椎链',
    },
    subtitle: {
      en: 'Sternocleidomastoid tension lines, deep cervical flexors & head balance',
      zh: '胸锁乳突肌力线、深层颈屈肌与头颅中轴平衡',
    },
    videoCount: 0,
    plateCount: 0,
    featuredTissueId: 'core-spine',
    region: {
      en: 'Cervical Axis',
      zh: '颈椎轴线',
    },
    comingSoon: true,
  },
  {
    id: 4,
    code: '04',
    title: {
      en: 'Abdomen & Core',
      zh: '腹部与核心稳定',
    },
    subtitle: {
      en: 'Rectus segmentation, oblique crossovers & 360° transversus intra-abdominal bracing',
      zh: '腹直肌腱划体积、斜肌交叉力线与360°腹横肌液压支撑',
    },
    videoCount: 1,
    plateCount: 1,
    featuredTissueId: 'core-spine',
    region: {
      en: 'Trunk Cylinder',
      zh: '躯干核心柱',
    },
  },
  {
    id: 5,
    code: '05',
    title: {
      en: 'Shoulder Complex',
      zh: '肩部复合体',
    },
    subtitle: {
      en: '2:1 scapulothoracic rhythm, 4-muscle rotator cuff centering & three-headed deltoid wrapping',
      zh: '2:1 肩胛胸壁节律、肩袖四肌下压对位与三角肌三束立体包覆',
    },
    videoCount: 3,
    plateCount: 3,
    featuredTissueId: 'deltoid-shoulder',
    region: {
      en: 'Shoulder Girdle',
      zh: '肩带关节群',
    },
  },
  {
    id: 6,
    code: '06',
    title: {
      en: 'Chest & Upper Back',
      zh: '胸部与上背部',
    },
    subtitle: {
      en: 'Twisted pectoralis major insertion, serratus protraction & trapezius-latissimus balance',
      zh: '胸大肌180°扭转止点、前锯肌贴肋牵引与背阔肌力学对抗',
    },
    videoCount: 1,
    plateCount: 1,
    featuredTissueId: 'pectoralis-major',
    region: {
      en: 'Upper Torso',
      zh: '上躯干前后链',
    },
  },
  {
    id: 7,
    code: '07',
    title: {
      en: 'Upper Arm',
      zh: '上臂屈伸肌群',
    },
    subtitle: {
      en: 'Biceps supination-flexion coupling, brachialis leverage & three-headed triceps arc',
      zh: '肱二头肌旋后屈肘耦合、肱肌深层杠杆与肱三头肌伸展弧线',
    },
    videoCount: 1,
    plateCount: 1,
    featuredTissueId: 'biceps-brachii',
    region: {
      en: 'Brachium',
      zh: '上臂区域',
    },
  },
  {
    id: 8,
    code: '08',
    title: {
      en: 'Forearm & Rotation',
      zh: '前臂与旋转机制',
    },
    subtitle: {
      en: 'Radius-over-ulna diagonal crossover, pronator teres torque & brachioradialis wedge',
      zh: '桡骨斜跨尺骨轴线、旋前圆肌扭矩与肱桡肌肘窝楔形结构',
    },
    videoCount: 1,
    plateCount: 1,
    featuredTissueId: 'forearm-pronation',
    region: {
      en: 'Antebrachium',
      zh: '前臂区域',
    },
  },
  {
    id: 9,
    code: '09',
    title: {
      en: 'Hand & Wrist',
      zh: '手部与腕关节',
    },
    subtitle: {
      en: 'Extrinsic tendon pulleys, retinacular tunnels, thenar opposition & lumbrical precision',
      zh: '外在肌腱滑车、腕横韧带通道、大鱼际对掌与蚓状肌精细操控',
    },
    videoCount: 0,
    plateCount: 0,
    featuredTissueId: 'forearm-pronation',
    region: {
      en: 'Distal Upper Limb',
      zh: '远端上肢',
    },
    comingSoon: true,
  },
  {
    id: 10,
    code: '10',
    title: {
      en: 'Pelvis & Hip',
      zh: '骨盆与髋关节',
    },
    subtitle: {
      en: 'Hip-hinge gluteus maximus vs. iliopsoas balance & single-leg Trendelenburg stabilization',
      zh: '伸髋铰链臀大肌与髂腰肌制衡、骨盆倾角及单腿支撑臀中肌防坠稳定',
    },
    videoCount: 1,
    plateCount: 1,
    featuredTissueId: 'hip-joint-complex',
    region: {
      en: 'Pelvic Girdle',
      zh: '骨盆带',
    },
  },
  {
    id: 11,
    code: '11',
    title: {
      en: 'Thigh & Knee',
      zh: '大腿与膝关节',
    },
    subtitle: {
      en: 'Bi-articular hamstring cables, quadriceps patellar pulley & screw-home knee locking',
      zh: '双关节腘绳肌缆索、股四头肌髌骨滑车与膝终末螺旋锁定',
    },
    videoCount: 3,
    plateCount: 3,
    featuredTissueId: 'hamstrings',
    region: {
      en: 'Femur & Knee',
      zh: '大腿与膝区',
    },
  },
  {
    id: 12,
    code: '12',
    title: {
      en: 'Lower Leg & Achilles',
      zh: '小腿与跟腱弹簧',
    },
    subtitle: {
      en: 'Gastrocnemius-soleus convergence, Achilles elastic recoil & anterior shin dorsiflexors',
      zh: '腓肠肌-比目鱼肌会聚、跟腱弹性储能与胫骨前肌背屈控制',
    },
    videoCount: 1,
    plateCount: 1,
    featuredTissueId: 'achilles-tendon',
    region: {
      en: 'Crus & Ankle',
      zh: '小腿与踝区',
    },
  },
  {
    id: 13,
    code: '13',
    title: {
      en: 'Foot Arches & Ankle',
      zh: '踝足复合体与足弓',
    },
    subtitle: {
      en: 'Talocrural dorsiflexion, subtalar fibularis control & plantar fascia windlass arch stiffening',
      zh: '距小腿背屈跖屈、距下关节腓骨肌防崴脚控制与足底筋膜绞盘抬弓',
    },
    videoCount: 1,
    plateCount: 1,
    featuredTissueId: 'ankle-joint-complex',
    region: {
      en: 'Pedal Foundation',
      zh: '足部支撑基座',
    },
  },
  {
    id: 14,
    code: '14',
    title: {
      en: 'Jaw & Mastication',
      zh: '下颌与咀嚼肌群',
    },
    subtitle: {
      en: 'Temporomandibular hinge-glide, masseter leverage & temporalis fan contraction',
      zh: '颞下颌关节铰链滑动、咬肌高力矩杠杆与颞肌扇形收紧',
    },
    videoCount: 0,
    plateCount: 0,
    featuredTissueId: 'sarcomere',
    region: {
      en: 'Mandibular Complex',
      zh: '下颌区',
    },
    comingSoon: true,
  },
  {
    id: 15,
    code: '15',
    title: {
      en: 'Face & Cranium',
      zh: '面部表情与颅骨',
    },
    subtitle: {
      en: 'Dermal insertion expression rings, orbicularis sphincters & cranial bony landmarks',
      zh: '止于皮肤的表情肌环、口眼轮匝肌与颅骨表面标志',
    },
    videoCount: 0,
    plateCount: 0,
    featuredTissueId: 'sarcomere',
    region: {
      en: 'Craniofacial',
      zh: '头面部',
    },
    comingSoon: true,
  },
];
