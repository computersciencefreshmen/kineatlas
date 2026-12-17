import type { TissueId } from '../types/anatomy';

export interface QuizQuestion {
  id: number;
  tissueId: TissueId;
  prompt: { zh: string; en: string };
  options: { zh: string[]; en: string[] };
  correctIndex: number;
  explanation: { zh: string; en: string };
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    tissueId: 'biceps-brachii',
    prompt: {
      zh: '肱二头肌的主要远端止点位于哪里？（高频起止点考题）',
      en: 'Where is the primary distal bony insertion of the Biceps Brachii?',
    },
    options: {
      zh: ['A. 尺骨鹰嘴', 'B. 桡骨粗隆（及前臂深筋膜）', 'C. 肱骨大结节', 'D. 肩胛骨喙突'],
      en: ['A. Olecranon of ulna', 'B. Radial tuberosity (& bicipital aponeurosis)', 'C. Greater tubercle of humerus', 'D. Coracoid process'],
    },
    correctIndex: 1,
    explanation: {
      zh: '短头起于喙突、长头起于盂上结节，向下共同止于桡骨粗隆及肱二头肌腱膜——因此才能先将桡骨“拧”回旋后位，再完成屈肘。',
      en: 'Both heads converge onto the radial tuberosity and bicipital aponeurosis, allowing it to unwrap the radius into supination before flexing the elbow.',
    },
  },
  {
    id: 2,
    tissueId: 'scapulothoracic-complex',
    prompt: {
      zh: '手臂外展超过 90° 时，推动肩胛骨完成「2:1 肩肱节律上回旋」的力偶主要由哪两组肌肉构成？',
      en: 'Which muscular force couple drives upward scapular rotation during 2:1 scapulohumeral rhythm overhead?',
    },
    options: {
      zh: ['A. 菱形肌 + 胸小肌', 'B. 上/下斜方肌 + 前锯肌', 'C. 背阔肌 + 肩胛提肌', 'D. 胸大肌 + 冈下肌'],
      en: ['A. Rhomboids + Pectoralis Minor', 'B. Upper/Lower Trapezius + Serratus Anterior', 'C. Latissimus Dorsi + Levator Scapulae', 'D. Pectoralis Major + Infraspinatus'],
    },
    correctIndex: 1,
    explanation: {
      zh: '上斜方肌上提锁骨外端、下斜方肌下拉肩胛冈内根、前锯肌抱肋前牵肩胛下角——三者形成上回旋力偶，缺前锯肌或下斜方肌就会出现翼状肩胛。',
      en: 'Upper/lower trapezius and serratus anterior form a synchronized upward-rotation force couple; weak serratus anterior causes medial border scapular winging.',
    },
  },
  {
    id: 3,
    tissueId: 'hip-joint-complex',
    prompt: {
      zh: '单腿站立筛查（Trendelenburg 征）时，发现骨盆向悬空侧（非支撑侧）明显下坠，提示哪块肌肉支撑无力？',
      en: 'During a single-leg Trendelenburg test, the pelvis drops toward the unsupported swing leg. Which stance muscle is weak?',
    },
    options: {
      zh: ['A. 支撑侧髂腰肌', 'B. 支撑侧臀中肌', 'C. 悬空侧股直肌', 'D. 支撑侧腘绳肌'],
      en: ['A. Stance Iliopsoas', 'B. Stance Gluteus Medius', 'C. Swing Rectus Femoris', 'D. Stance Hamstrings'],
    },
    correctIndex: 1,
    explanation: {
      zh: '支撑侧臀中肌充当“第一类杠杆”外展稳姿索：当臀中肌发力不足，骨盆无法维持水平，就会向悬空侧掉胯。',
      en: 'The stance-leg gluteus medius acts as a first-class frontal-plane stabilizer over the femoral head; weakness causes the opposite pelvis to drop.',
    },
  },
  {
    id: 4,
    tissueId: 'quadriceps-femoris',
    prompt: {
      zh: '在负重深蹲「下蹲控制」阶段，股四头肌承担着阻止膝关节失控折叠的作用，此时的收缩形式是？',
      en: 'During the controlled descent (lowering phase) of a squat, how do the quadriceps contract?',
    },
    options: {
      zh: ['A. 向心收缩', 'B. 离心收缩', 'C. 等长收缩', 'D. 等速被动松弛'],
      en: ['A. Concentric', 'B. Eccentric', 'C. Isometric', 'D. Passive relaxation'],
    },
    correctIndex: 1,
    explanation: {
      zh: '下蹲时膝关节屈曲角度增大、股四头肌肌腹被拉长同时产生制动力矩，属于典型的离心制动收缩。',
      en: 'As knee flexion increases under load, the quadriceps generate braking tension while lengthening — a classic eccentric contraction.',
    },
  },
  {
    id: 5,
    tissueId: 'achilles-tendon',
    prompt: {
      zh: '人体最粗壮的跟腱主要由哪两组小腿后群肌肉向下会聚、外旋约 90° 止于跟骨结节？',
      en: 'Which muscles converge to form the Achilles tendon (Tendo calcaneus) inserting into the calcaneus?',
    },
    options: {
      zh: ['A. 胫骨前肌 + 腓骨长肌', 'B. 腓肠肌 + 比目鱼肌（小腿三头肌）', 'C. 股二头肌 + 半腱肌', 'D. 胫骨后肌 + 趾长伸肌'],
      en: ['A. Tibialis Anterior + Fibularis Longus', 'B. Gastrocnemius + Soleus (Triceps Surae)', 'C. Biceps Femoris + Semitendinosus', 'D. Tibialis Posterior + EDL'],
    },
    correctIndex: 1,
    explanation: {
      zh: '双关节的腓肠肌（跨膝）与深层单关节比目鱼肌合称小腿三头肌，共经跟腱止于跟骨结节，在跑跳着地时储存约 35% 弹性势能。',
      en: 'Bi-articular gastrocnemius and uni-articular soleus form the triceps surae, storing and releasing ~35% elastic energy through the Achilles tendon.',
    },
  },
  {
    id: 6,
    tissueId: 'rotator-cuff',
    prompt: {
      zh: '肩袖肌群（SITS 四肌协同下压肱骨头对抗肩峰撞击）不包括以下哪块肌肉？',
      en: 'Which muscle is NOT part of the 4-muscle SITS Rotator Cuff synergy?',
    },
    options: {
      zh: ['A. 冈上肌', 'B. 肩胛下肌', 'C. 三角肌', 'D. 小圆肌'],
      en: ['A. Supraspinatus', 'B. Subscapularis', 'C. Deltoid', 'D. Teres Minor'],
    },
    correctIndex: 2,
    explanation: {
      zh: '肩袖四肌是冈上肌、冈下肌、小圆肌、肩胛下肌（SITS）；三角肌是表层外展大肌，若缺乏肩袖协同下压，三角肌会把肱骨头向上拉撞击肩峰。',
      en: 'The SITS cuff comprises Supraspinatus, Infraspinatus, Teres Minor, and Subscapularis. The deltoid pulls superiorly and causes impingement unless countered by the cuff.',
    },
  },
  {
    id: 7,
    tissueId: 'forearm-pronation',
    prompt: {
      zh: '在屈肘 90° 位进行前臂「旋后（掌心朝上翻拧螺丝）」时，除了旋后肌，力矩最强的旋后原动肌是？',
      en: 'With the elbow flexed to 90°, which muscle acts as the most powerful forearm supinator alongside the supinator?',
    },
    options: {
      zh: ['A. 肱二头肌', 'B. 旋前圆肌', 'C. 肱桡肌', 'D. 肘肌'],
      en: ['A. Biceps Brachii', 'B. Pronator Teres', 'C. Brachioradialis', 'D. Anconeus'],
    },
    correctIndex: 0,
    explanation: {
      zh: '屈肘 90° 时肱二头肌拉向桡骨粗隆的力臂与旋转力矩达到峰值，是发力旋后的最强主力，而旋前圆肌与旋前方肌互为旋前拮抗对。',
      en: 'At 90° elbow flexion, the biceps brachii radial-tuberosity lever produces peak supination torque, opposing the pronator teres.',
    },
  },
  {
    id: 8,
    tissueId: 'ankle-joint-complex',
    prompt: {
      zh: '大脚趾背伸时足弓会自动升高变硬，这种协助蹬伸推进的力学机制叫什么？被拉紧的核心结构是？',
      en: 'During toe-off, hallux dorsiflexion stiffens the medial arch. Which mechanism and structure drive this?',
    },
    options: {
      zh: ['A. 绞盘机制（Windlass）；被拉紧的是足底腱膜/筋膜', 'B. 滑轮机制；被拉紧的是距腓前韧带', 'C. 活塞机制；被拉紧的是胫骨前肌', 'D. 螺旋机制；被拉紧的是比目鱼肌'],
      en: ['A. Windlass mechanism; tensioning the plantar fascia', 'B. Pulley mechanism; tensioning the ATFL', 'C. Piston mechanism; tensioning tibialis anterior', 'D. Helical mechanism; tensioning the soleus'],
    },
    correctIndex: 0,
    explanation: {
      zh: '大脚趾背伸绕过第一跖骨头，把止于跟骨的足底腱膜卷紧，使内侧纵弓在离地蹬伸瞬间锁成刚性推进杠杆。',
      en: 'Dorsiflexing the hallux winds the plantar fascia around the 1st metatarsal head (Windlass mechanism), converting the arch into a rigid propulsion lever.',
    },
  },
  {
    id: 9,
    tissueId: 'quadriceps-femoris',
    prompt: {
      zh: '以下哪一块肌肉属于同时跨越两个关节的“双关节肌”（因此受髋屈伸与膝屈伸角度共同影响）？',
      en: 'Which of the following is a bi-articular muscle crossing two joints?',
    },
    options: {
      zh: ['A. 肱肌', 'B. 股直肌（股四头肌中唯一跨髋、膝双关节的肌头）', 'C. 比目鱼肌', 'D. 股中间肌'],
      en: ['A. Brachialis', 'B. Rectus Femoris', 'C. Soleus', 'D. Vastus Intermedius'],
    },
    correctIndex: 1,
    explanation: {
      zh: '股直肌起于髂前下棘（AIIS），既能屈髋又能伸膝；股内外侧肌与股中间肌仅起于股骨、单跨膝关节。',
      en: 'Rectus femoris originates on the AIIS (hip) and inserts via the patellar tendon onto the tibial tuberosity (knee), making it bi-articular.',
    },
  },
  {
    id: 10,
    tissueId: 'diaphragm',
    prompt: {
      zh: '安静状态下完成正常吸气（占通气量主导、下沉穹顶并扩开下肋桶柄运动）的最主要呼吸肌是？',
      en: 'Which primary muscle drives resting inhalation by descending its dome and expanding the lower ribs?',
    },
    options: {
      zh: ['A. 胸锁乳突肌', 'B. 胸腹膈肌（受 C3–C5 膈神经支配）', 'C. 腹直肌', 'D. 前锯肌'],
      en: ['A. Sternocleidomastoid', 'B. Thoracic Diaphragm (Phrenic nerve C3–C5)', 'C. Rectus Abdominis', 'D. Serratus Anterior'],
    },
    correctIndex: 1,
    explanation: {
      zh: '膈肌由颈髓 C3–C5 膈神经支配，吸气时中心腱下降 1.5–4 cm 并扩开下肋对合区（ZOA），产生胸腔负压与 360° 腹内压底座。',
      en: 'Innervated by the phrenic nerve (C3–C5), the diaphragm dome descends 1.5–4 cm to create negative intrathoracic pressure and stabilize the ZOA.',
    },
  },
  {
    id: 11,
    tissueId: 'biceps-brachii',
    prompt: {
      zh: '肱二头肌由哪条神经支配？其长头肌腱炎在体表哪一骨性沟槽内压痛最明显？',
      en: 'Which nerve innervates the Biceps Brachii, and where does long-head tendinitis localize on palpation?',
    },
    options: {
      zh: ['A. 桡神经；尺骨鹰嘴沟', 'B. 正中神经；腕管内', 'C. 肌皮神经（C5–C6）；肱骨结节间沟', 'D. 腋神经；肩峰下间隙'],
      en: ['A. Radial nerve; olecranon groove', 'B. Median nerve; carpal tunnel', 'C. Musculocutaneous nerve (C5–C6); intertubercular groove', 'D. Axillary nerve; subacromial space'],
    },
    correctIndex: 2,
    explanation: {
      zh: '肱二头肌受肌皮神经（C5–C6）支配；长头腱行经肱骨结节间沟，Speed 试验抗阻前屈旋后可诱发该处局限压痛。',
      en: 'The musculocutaneous nerve (C5–C6) innervates biceps brachii; its long head tendon traverses the intertubercular (bicipital) groove, tender on Speed’s test.',
    },
  },
  {
    id: 12,
    tissueId: 'biceps-brachii',
    prompt: {
      zh: '做「上斜仰卧哑铃弯举」使肩关节处于后伸位时，为什么能更强力地预拉长肱二头肌长头？',
      en: 'Why does shoulder extension during an incline dumbbell curl pre-stretch the long head of biceps brachii?',
    },
    options: {
      zh: ['A. 因为长头止于尺骨冠突', 'B. 因为短头跨越肩关节后侧', 'C. 因为肱肌受肩后伸影响最大', 'D. 因为长头起于肩胛骨盂上结节，肩后伸会拉长其近端跨肩肌段'],
      en: ['A. Because the long head inserts on the ulnar coronoid', 'B. Because the short head crosses posteriorly', 'C. Because brachialis crosses the shoulder joint', 'D. Because the long head originates at the supraglenoid tubercle and crosses the anterior shoulder'],
    },
    correctIndex: 3,
    explanation: {
      zh: '肱二头肌长头起于肩胛骨盂上结节，跨肩前侧下行；肩后伸同时伸肘会拉长双关节肌段，增加近端肌腹初长度张力。',
      en: 'Originating on the supraglenoid tubercle, the long head crosses the anterior shoulder, so shoulder extension pre-lengthens it across both joints.',
    },
  },
  {
    id: 13,
    tissueId: 'pectoralis-major',
    prompt: {
      zh: '胸大肌远端肌纤维向肱骨汇合时发生约 180° 扭转，最终止于何处？',
      en: 'After its ~180° twisted convergence, where does the Pectoralis Major insert?',
    },
    options: {
      zh: ['A. 肱骨大结节嵴（结节间沟外侧唇）', 'B. 肱骨小结节嵴', 'C. 肩胛骨喙突尖端', 'D. 三角肌粗隆上方'],
      en: ['A. Crest of greater tubercle (lateral lip of intertubercular sulcus)', 'B. Crest of lesser tubercle', 'C. Coracoid process', 'D. Superior to deltoid tuberosity'],
    },
    correctIndex: 0,
    explanation: {
      zh: '胸大肌锁骨部、胸肋部及腹部纤维汇合扭转后共同止于肱骨大结节嵴，保证高举过顶时下束纤维不至于被过度撕扯。',
      en: 'The clavicular, sternocostal, and abdominal fibers twist onto the crest of the greater tubercle, equalizing fiber length during overhead elevation.',
    },
  },
  {
    id: 14,
    tissueId: 'pectoralis-major',
    prompt: {
      zh: '关于胸大肌的神经支配与分部功能，下列哪项描述准确？',
      en: 'Which statement accurately describes the innervation and regional actions of Pectoralis Major?',
    },
    options: {
      zh: ['A. 仅由胸长神经支配；全束仅做肩外展', 'B. 由腋神经支配；锁骨部主导伸肩', 'C. 由胸外侧神经（C5–C7）与胸内侧神经（C8–T1）双重支配；全肌强力水平内收与内旋肩关节', 'D. 由副神经支配；胸肋部主导屈肩过顶'],
      en: ['A. Long thoracic nerve only; abducts the humerus', 'B. Axillary nerve; clavicular head extends the arm', 'C. Lateral (C5–C7) & medial (C8–T1) pectoral nerves; horizontal adduction and internal rotation', 'D. Spinal accessory nerve; sternocostal head flexes the arm overhead'],
    },
    correctIndex: 2,
    explanation: {
      zh: '胸大肌受胸外侧神经与胸内侧神经共同支配，主要完成肩水平内收与内旋；其中锁骨部助屈肩，胸肋部则将高举手臂下拉伸展。',
      en: 'Innervated by the lateral and medial pectoral nerves, pectoralis major horizontally adducts and internally rotates the humerus; its clavicular head flexes while the sternocostal head extends from flexion.',
    },
  },
  {
    id: 15,
    tissueId: 'pectoralis-major',
    prompt: {
      zh: '大重量平板卧推最低点最易发生的胸大肌急性损伤，通常发生在哪个肌缩模式与体征表现？',
      en: 'During heavy bench press, when does acute distal Pectoralis Major avulsion most commonly occur and what sign appears?',
    },
    options: {
      zh: ['A. 等长锁定阶段；肘后鹰嘴凹陷', 'B. 向心推起顶点；三角肌轮廓消失', 'C. 自由放松阶段；锁骨上窝隆起', 'D. 离心下放底部外展外旋高张力瞬间；腋前皱襞轮廓消失'],
      en: ['A. Top isometric lockout; olecranon dimple', 'B. Concentric top phase; deltoid flattening', 'C. Passive rest; supraclavicular bulge', 'D. Deep eccentric lowering under abduction/ER; loss of anterior axillary fold'],
    },
    correctIndex: 3,
    explanation: {
      zh: '卧推最底端处于大负荷离心拉伸且肩外展外旋位，扭转止点肌腱承受峰值剪切力，断裂后腋前壁折线消失并伴内收无力。',
      en: 'At the bottom of a heavy bench press, the twisted tendon undergoes peak eccentric tension in abduction/external rotation; rupture obliterates the anterior axillary fold.',
    },
  },
  {
    id: 16,
    tissueId: 'forearm-pronation',
    prompt: {
      zh: '前臂旋前肌群（旋前圆肌、旋前方肌）主要由哪条神经支配？旋前圆肌两头间最易卡压该神经引发什么综合征？',
      en: 'Which nerve innervates the forearm pronators, and what entrapment occurs between the two heads of Pronator Teres?',
    },
    options: {
      zh: ['A. 尺神经；肘管综合征', 'B. 正中神经；旋前圆肌综合征（掌侧前臂痛与桡侧三指半麻木）', 'C. 肌皮神经；胸廓出口综合征', 'D. 腋神经；四边孔综合征'],
      en: ['A. Ulnar nerve; cubital tunnel syndrome', 'B. Median nerve; pronator syndrome (volar ache & radial 3.5-digit paresthesia)', 'C. Musculocutaneous nerve; thoracic outlet syndrome', 'D. Axillary nerve; quadrilateral space syndrome'],
    },
    correctIndex: 1,
    explanation: {
      zh: '旋前圆肌与旋前方肌均受正中神经支配；正中神经穿行旋前圆肌肱骨头与尺骨头之间，过度紧张可诱发旋前圆肌综合征。',
      en: 'The median nerve innervates both pronator teres and pronator quadratus and passes between the two heads of pronator teres, where compression causes pronator syndrome.',
    },
  },
  {
    id: 17,
    tissueId: 'forearm-pronation',
    prompt: {
      zh: '前臂完成约 170° 旋前与旋后动作时，两根前臂骨的真实运动关系是怎样的？',
      en: 'During forearm pronation and supination (~170° total arc), how do the radius and ulna move relative to each other?',
    },
    options: {
      zh: ['A. 尺骨围绕桡骨向内侧大幅摆动', 'B. 尺骨保持相对稳定为轴，桡骨远端斜向交叉跨过尺骨翻转（旋前）或回正平行（旋后）', 'C. 两根骨头同步绕肱骨长轴做球窝旋转', 'D. 仅腕骨在桡骨远端滑动，桡尺骨完全不动'],
      en: ['A. The ulna swings medially across a fixed radius', 'B. The ulna stays relatively fixed as the distal radius pivots diagonally across it (pronation) or parallel (supination)', 'C. Both bones spin together inside a ball-and-socket elbow', 'D. Only the carpals glide while both forearm bones remain fixed'],
    },
    correctIndex: 1,
    explanation: {
      zh: '近侧与远侧桡尺关节构成单轴车轴关节，旋转轴由肱骨小头连向尺骨头，使桡骨携带手掌绕稳定的尺骨翻腕旋转。',
      en: 'The proximal and distal radioulnar joints form a uniaxial pivot around an oblique axis from capitulum to ulnar head, swinging the radius over a stationary ulna.',
    },
  },
  {
    id: 18,
    tissueId: 'deltoid-shoulder',
    prompt: {
      zh: '肱骨外科颈骨折或肩关节下脱位伤及腋神经（C5–C6）后，三角肌麻痹会引起哪种典型体征？',
      en: 'What classic clinical presentation results from Axillary nerve (C5–C6) injury to the Deltoid after a humeral surgical neck fracture?',
    },
    options: {
      zh: ['A. 翼状肩胛与耸肩无力', 'B. 猿手畸形与拇指对掌丧失', 'C. 大力水手征与旋后无力', 'D. “方肩畸形”（肩外侧轮廓扁平）伴三角肌外侧“徽章区”感觉减退'],
      en: ['A. Medial scapular winging and shrug weakness', 'B. Ape-hand deformity and loss of thumb opposition', 'C. Popeye bulge and weak supination', 'D. Flattened "square shoulder" contour with regimental-badge sensory loss'],
    },
    correctIndex: 3,
    explanation: {
      zh: '腋神经绕肱骨外科颈后方穿四边孔支配三角肌与小圆肌，损伤后三角肌萎缩塌陷形成“方肩畸形”，并伴肩外侧皮肤感觉减退。',
      en: 'The axillary nerve winds around the surgical neck of the humerus; palsy causes deltoid atrophy ("square shoulder") and numbness over the lateral regimental badge area.',
    },
  },
  {
    id: 19,
    tissueId: 'deltoid-shoulder',
    prompt: {
      zh: '训练三角肌中束时，为什么推荐沿「肩胛平面（前倾约 30°）」做侧平举而非纯冠状面外展？',
      en: 'Why are lateral raises often performed in the scapular plane (~30° anterior) rather than pure coronal abduction?',
    },
    options: {
      zh: ['A. 顺应关节盂朝向，在最大化多羽状中束外展力矩的同时减少肩峰下结构撞击挤压', 'B. 这样可以把阻力全部转移到胸大肌锁骨部', 'C. 这样可以让肱三头肌接管肩外展动作', 'D. 纯冠状面无法激活三角肌中束'],
      en: ['A. Aligning with the glenoid orientation maximizes lateral deltoid leverage while sparing the subacromial space', 'B. It shifts 100% of the load to the clavicular pectoralis major', 'C. It lets the triceps brachii perform shoulder abduction', 'D. Lateral deltoid fibers cannot fire in the coronal plane'],
    },
    correctIndex: 0,
    explanation: {
      zh: '肩胛骨贴附胸廓后外侧自然前倾约 30°，沿肩胛平面外展可使肱骨头顺滑对合关节盂中心并留出更大肩峰下间隙。',
      en: 'Because the scapula sits ~30° anterior to the frontal plane, scapular-plane elevation aligns the humeral head within the glenoid and clears the subacromial arch.',
    },
  },
  {
    id: 20,
    tissueId: 'deltoid-shoulder',
    prompt: {
      zh: '三角肌三束共同止于肱骨何处？其中前束与后束在矢状面和水平面上的动作关系是？',
      en: 'Where do all three heads of the Deltoid insert, and how do the anterior and posterior heads oppose each other?',
    },
    options: {
      zh: ['A. 止于肱骨大结节；前束伸肩外旋，后束屈肩内旋', 'B. 止于桡骨粗隆；前束旋前，后束旋后', 'C. 止于肱骨干外侧三角肌粗隆；前束屈肩/内旋/水平内收，后束伸肩/外旋/水平外展', 'D. 止于喙突；两束共同内收手臂'],
      en: ['A. Greater tubercle; anterior extends/ER, posterior flexes/IR', 'B. Radial tuberosity; anterior pronates, posterior supinates', 'C. Deltoid tuberosity of humerus; anterior flexes/IR, posterior extends/ER', 'D. Coracoid process; both adduct the arm'],
    },
    correctIndex: 2,
    explanation: {
      zh: '三角肌三束会聚止于肱骨体中段外侧的三角肌粗隆；前束与后束分别位于肩轴前后，在屈伸、内外旋及水平内收/外展上互为拮抗。',
      en: 'All three deltoid heads insert on the deltoid tuberosity; anterior fibers flex and internally rotate, whereas posterior fibers extend and externally rotate.',
    },
  },
  {
    id: 21,
    tissueId: 'scapulothoracic-complex',
    prompt: {
      zh: '推墙俯卧撑或手臂前伸下放时，肩胛骨内侧缘像翅膀一样向后翘起（翼状肩胛），最可能是哪块肌肉及其支配神经受损？',
      en: 'Medial-border scapular winging during a wall push-up points to weakness in which muscle and nerve?',
    },
    options: {
      zh: ['A. 前锯肌；胸长神经（C5–C7）', 'B. 胸小肌；胸内侧神经', 'C. 菱形肌；肩胛背神经', 'D. 冈下肌；肩胛上神经'],
      en: ['A. Serratus anterior; long thoracic nerve (C5–C7)', 'B. Pectoralis minor; medial pectoral nerve', 'C. Rhomboids; dorsal scapular nerve', 'D. Infraspinatus; suprascapular nerve'],
    },
    correctIndex: 0,
    explanation: {
      zh: '前锯肌止于肩胛骨内侧缘前面及下角，负责将肩胛骨紧贴胸廓；胸长神经（C5–C7）受损后推墙抗阻时内侧缘明显翘起。',
      en: 'Serratus anterior holds the medial scapular border flush against the ribcage; long thoracic nerve palsy produces classic medial winging under anterior load.',
    },
  },
  {
    id: 22,
    tissueId: 'scapulothoracic-complex',
    prompt: {
      zh: '完成 180° 完整过顶举臂时，按照 2:1 肩肱节律分配，盂肱关节与肩胛胸壁关节大约各贡献多少度？斜方肌由哪条脑神经支配？',
      en: 'In 180° full overhead elevation under 2:1 scapulohumeral rhythm, how are the angles split, and which cranial nerve innervates Trapezius?',
    },
    options: {
      zh: ['A. 90° 盂肱 + 90° 肩胛；副神经（CN XI）', 'B. 150° 盂肱 + 30° 肩胛；腋神经', 'C. 60° 盂肱 + 120° 肩胛；胸长神经', 'D. 约 120° 盂肱外展 + 约 60° 肩胛上回旋；副神经（CN XI）'],
      en: ['A. 90° GH + 90° ST; Spinal accessory nerve (CN XI)', 'B. 150° GH + 30° ST; Axillary nerve', 'C. 60° GH + 120° ST; Long thoracic nerve', 'D. ~120° glenohumeral + ~60° scapular upward rotation; Spinal accessory nerve (CN XI)'],
    },
    correctIndex: 3,
    explanation: {
      zh: '0°–180° 举臂由约 120° 盂肱外展与 60° 肩胛上回旋协同完成（整体 2:1）；斜方肌由第 XI 对脑神经（副神经）支配。',
      en: 'Full 180° arm elevation combines ~120° glenohumeral abduction and ~60° scapular upward rotation (2:1 ratio), with the trapezius innervated by CN XI.',
    },
  },
  {
    id: 23,
    tissueId: 'rotator-cuff',
    prompt: {
      zh: '临床检查肩峰下撞击综合征时，屈肩屈肘 90° 并被动强力内旋肱骨以诱发疼痛弧痛，该经典检查称为？',
      en: 'Which classic impingement test passively forces internal rotation at 90° shoulder and elbow flexion to reproduce subacromial pain?',
    },
    options: {
      zh: ['A. Trendelenburg 试验', 'B. Thompson 挤压试验', 'C. Hawkins-Kennedy 撞击试验（常伴 60°–120° 疼痛弧）', 'D. Ober 髂胫束试验'],
      en: ['A. Trendelenburg test', 'B. Thompson squeeze test', 'C. Hawkins-Kennedy test (associated with 60°–120° painful arc)', 'D. Ober test'],
    },
    correctIndex: 2,
    explanation: {
      zh: 'Hawkins-Kennedy 试验将肱骨大结节及冈上肌腱推压至喙肩弓下方，若诱发肩峰外侧锐痛，提示 60°–120° 疼痛弧撞击。',
      en: 'The Hawkins-Kennedy test drives the greater tubercle and supraspinatus tendon beneath the coracoacromial arch, reproducing subacromial impingement pain.',
    },
  },
  {
    id: 24,
    tissueId: 'rotator-cuff',
    prompt: {
      zh: '肩袖中最容易发生退变磨损与撕裂的肌肉是哪一块？其血供最薄弱的“危险区”位于何处？',
      en: 'Which rotator cuff muscle is most frequently torn, and where is its critical hypovascular zone?',
    },
    options: {
      zh: ['A. 小圆肌；肱骨外科颈处', 'B. 肩胛下肌；小结节止点远端', 'C. 冈下肌；肩胛冈内侧缘', 'D. 冈上肌（启动 0°–15° 外展）；距大结节止点近端约 1 cm 处'],
      en: ['A. Teres minor; surgical neck of humerus', 'B. Subscapularis; distal to lesser tubercle', 'C. Infraspinatus; medial scapular spine', 'D. Supraspinatus (initiates 0°–15° abduction); ~1 cm proximal to greater tubercle insertion'],
    },
    correctIndex: 3,
    explanation: {
      zh: '冈上肌腱穿过狭窄肩峰下间隙并启动 0°–15° 外展，其止点近端约 1 cm 处存在相对乏血管区（临界区），最易磨损撕裂。',
      en: 'Supraspinatus initiates 0°–15° abduction through the narrow subacromial outlet and has a critical hypovascular zone ~1 cm proximal to its greater tubercle insertion.',
    },
  },
  {
    id: 25,
    tissueId: 'rotator-cuff',
    prompt: {
      zh: '在肩袖四肌中，哪一块肌腱独自止于肱骨「小结节」并主导肩内旋？冈上/冈下肌共同由哪条神经支配？',
      en: 'Which single rotator cuff muscle inserts on the lesser tubercle to internally rotate the humerus, and what nerve innervates supra/infraspinatus?',
    },
    options: {
      zh: ['A. 肩胛下肌；肩胛上神经（C5–C6）', 'B. 冈下肌；腋神经', 'C. 小圆肌；肩胛上神经', 'D. 冈上肌；肌皮神经'],
      en: ['A. Subscapularis; suprascapular nerve (C5–C6)', 'B. Infraspinatus; axillary nerve', 'C. Teres minor; suprascapular nerve', 'D. Supraspinatus; musculocutaneous nerve'],
    },
    correctIndex: 0,
    explanation: {
      zh: '冈上肌、冈下肌、小圆肌（S-I-T）依次止于大结节上中下压迹且主要协同外展/外旋，唯有肩胛下肌止于前方小结节司内旋；冈上/冈下肌受肩胛上神经支配。',
      en: 'Subscapularis uniquely inserts on the lesser tubercle for internal rotation, while S-I-T attach to the greater tubercle; suprascapular nerve innervates supra- and infraspinatus.',
    },
  },
  {
    id: 26,
    tissueId: 'hamstrings',
    prompt: {
      zh: '腘绳肌中哪一块肌头的起止点与神经支配较为特殊，不起于坐骨结节、而是受腓总神经支配并止于腓骨头？',
      en: 'Which hamstring head is unique for NOT originating on the ischial tuberosity and being innervated by the common fibular nerve?',
    },
    options: {
      zh: ['A. 半腱肌', 'B. 半膜肌', 'C. 股二头肌长头', 'D. 股二头肌短头（起于股骨粗线外侧唇，受腓总神经支配）'],
      en: ['A. Semitendinosus', 'B. Semimembranosus', 'C. Biceps femoris long head', 'D. Biceps femoris short head (linea aspera origin, common fibular nerve)'],
    },
    correctIndex: 3,
    explanation: {
      zh: '半腱肌、半膜肌与股二头肌长头均起于坐骨结节并受坐骨神经胫神经支支配，唯独股二头肌短头单跨膝关节、起于股骨粗线并受腓总神经支配。',
      en: 'Unlike the other three tibial-innervated heads from the ischial tuberosity, the biceps femoris short head originates on the linea aspera and is innervated by the common fibular nerve.',
    },
  },
  {
    id: 27,
    tissueId: 'hamstrings',
    prompt: {
      zh: '短跑冲刺中，腘绳肌急性拉伤最常发生在步态周期的哪一瞬间、以哪种收缩形式撕裂？',
      en: 'During sprint running, when and under what contraction type does acute hamstring strain most commonly occur?',
    },
    options: {
      zh: ['A. 摆动末期减速控制小腿前摆与屈髋时，承受峰值离心张力', 'B. 站立支撑中期的等长缓冲瞬间', 'C. 腾空初期主动屈膝折叠的向心收缩瞬间', 'D. 脚跟触地后的被动放松阶段'],
      en: ['A. Terminal swing phase under peak eccentric braking tension', 'B. Mid-stance isometric stabilization', 'C. Early swing concentric knee flexion', 'D. Post-heel-strike passive relaxation'],
    },
    correctIndex: 0,
    explanation: {
      zh: '冲刺摆动末期髋关节深度屈曲同时膝关节快速伸展，将跨双关节的腘绳肌拉至极限长度并要求其剧烈离心制动减速，因此股二头肌长头最易撕裂。',
      en: 'In terminal swing, simultaneous hip flexion and knee extension stretch the bi-articular hamstrings maximally while they contract eccentrically to decelerate the shank.',
    },
  },
  {
    id: 28,
    tissueId: 'hamstrings',
    prompt: {
      zh: '关于腘绳肌的近远端跨关节协同关系，下列哪项描述准确？',
      en: 'Which statement accurately describes the bi-articular synergy and tibial insertion of the Hamstrings?',
    },
    options: {
      zh: ['A. 全部止于胫骨粗隆，仅负责伸膝', 'B. 近端协助伸髋与骨盆后倾，远端屈膝；外侧股二头肌止腓骨头并外旋小腿，内侧半腱/半膜肌内旋小腿', 'C. 仅能屈膝，无法在髋关节产生力矩', 'D. 全部穿过腕管并受闭孔神经支配'],
      en: ['A. All insert on the tibial tuberosity for knee extension', 'B. Proximally extend the hip and posteriorly tilt the pelvis; distally flex the knee with lateral vs medial tibial rotation', 'C. Act solely at the knee with zero hip torque', 'D. Innervated exclusively by the obturator nerve'],
    },
    correctIndex: 1,
    explanation: {
      zh: '跨坐骨结节的腘绳肌是强力的伸髋与屈膝双关节肌，且外侧股二头肌外旋小腿、内侧半腱半膜肌内旋小腿，膝关节微屈时旋转控制尤为关键。',
      en: 'The ischial hamstrings extend the hip and flex the knee while dividing tibial rotation control laterally (biceps femoris) and medially (semitendinosus/semimembranosus).',
    },
  },
  {
    id: 29,
    tissueId: 'quadriceps-femoris',
    prompt: {
      zh: '股内侧斜肌（VMO）在膝关节最后 15°–30° 伸膝锁定中起关键作用，其主要力学职责是？',
      en: 'What is the primary mechanical role of the Vastus Medialis Obliquus (VMO) during terminal knee extension?',
    },
    options: {
      zh: ['A. 将髌骨向内侧牵拉稳定，对抗股外侧肌与髂胫束的向外滑脱趋势', 'B. 将髌骨强力向外上方拉出股骨滑车沟', 'C. 负责后伸髋关节并内收大腿', 'D. 直接屈曲踝关节完成跖屈'],
      en: ['A. Pulling the patella medially to counter lateral tracking forces from vastus lateralis and the IT band', 'B. Pulling the patella laterally out of the trochlear groove', 'C. Extending the hip and adducting the thigh', 'D. Plantarflexing the ankle joint'],
    },
    correctIndex: 0,
    explanation: {
      zh: '因股骨存在生理 Q 角，股四头肌合力天然偏外侧；VMO 斜行纤维向内上方牵拉髌骨，是防止髌股关节外侧偏轨磨痛的核心稳姿肌。',
      en: 'Because the anatomical Q-angle creates a net lateral vector on the patella, the oblique VMO fibers pull medially to center patellar tracking in the trochlear groove.',
    },
  },
  {
    id: 30,
    tissueId: 'quadriceps-femoris',
    prompt: {
      zh: '股四头肌四个头共同受哪条神经支配？经髌骨与髌韧带最终止于何处？',
      en: 'Which nerve innervates all four heads of the Quadriceps Femoris, and where does the patellar tendon insert?',
    },
    options: {
      zh: ['A. 坐骨神经；腓骨头', 'B. 闭孔神经；股骨大转子', 'C. 股神经（L2–L4）；胫骨粗隆', 'D. 臀上神经；髂前上棘'],
      en: ['A. Sciatic nerve; fibular head', 'B. Obturator nerve; greater trochanter', 'C. Femoral nerve (L2–L4); tibial tuberosity', 'D. Superior gluteal nerve; ASIS'],
    },
    correctIndex: 2,
    explanation: {
      zh: '股四头肌全束由腰丛发出的股神经（L2–L4）支配，四头汇入股四头肌腱包绕髌骨后延为髌韧带，共同止于胫骨粗隆完成伸膝。',
      en: 'All four heads are innervated by the femoral nerve (L2–L4) and converge through the patella and patellar tendon onto the tibial tuberosity.',
    },
  },
  {
    id: 31,
    tissueId: 'thigh-adductor-lateral',
    prompt: {
      zh: '大腿内收肌群中具有“双重神经支配”的肌肉是哪一块？其远端肌腱裂孔（收肌腱裂孔）供哪条重要血管穿过进入腘窝？',
      en: 'Which thigh adductor has dual innervation, and which major vessel passes through its adductor hiatus?',
    },
    options: {
      zh: ['A. 长收肌；股深静脉', 'B. 大收肌（内收部闭孔神经 + 坐骨部胫神经）；股动脉/股静脉移行成为腘动静脉', 'C. 耻骨肌；髂外动脉', 'D. 股薄肌；坐骨神经'],
      en: ['A. Adductor longus; profunda femoris vein', 'B. Adductor magnus (obturator + tibial nerves); femoral vessels transitioning into popliteal vessels', 'C. Pectineus; external iliac artery', 'D. Gracilis; sciatic nerve'],
    },
    correctIndex: 1,
    explanation: {
      zh: '大收肌内收部受闭孔神经支配、坐骨部受胫神经支配，其下方形成的收肌腱裂孔是股动脉穿入腘窝移行为腘动脉的解剖通道。',
      en: 'Adductor magnus is innervated by both the obturator and tibial nerves, and its adductor hiatus transmits the femoral vessels into the popliteal fossa.',
    },
  },
  {
    id: 32,
    tissueId: 'thigh-adductor-lateral',
    prompt: {
      zh: '阔筋膜张肌（TFL）移行延续为髂胫束（ITB）止于胫骨外侧髁 Gerdy 结节，临床评估 ITB 紧张缩短常用的经典筛查是？',
      en: 'Which clinical screening test evaluates tightness of the Tensor Fasciae Latae (TFL) and Iliotibial Band (ITB) inserting at Gerdy’s tubercle?',
    },
    options: {
      zh: ['A. Thomas 试验', 'B. Speed 试验', 'C. Ober 试验（侧卧位上方伸髋后放腿，若大腿悬空不能内收落下即为阳性）', 'D. Lachman 试验'],
      en: ['A. Thomas test', 'B. Speed’s test', 'C. Ober test (hip remains abducted in side-lying)', 'D. Lachman test'],
    },
    correctIndex: 2,
    explanation: {
      zh: 'Ober 试验在侧卧伸髋位松开下肢，若 TFL/髂胫束过紧则会拉住大腿使其悬停于水平位上方无法自然内收贴床，跑者膝外侧摩擦痛常呈阳性。',
      en: 'In the Ober test, a tight TFL/IT band prevents the extended leg from adducting toward the table in side-lying, often accompanying lateral knee friction pain.',
    },
  },
  {
    id: 33,
    tissueId: 'thigh-adductor-lateral',
    prompt: {
      zh: '胫骨近端内侧著名的“鹅足（Pes Anserinus）”由哪三块跨髋膝双关节肌肉的远端肌腱共同汇合构成？',
      en: 'Which three muscles converge distally to form the Pes Anserinus on the proximal medial tibia?',
    },
    options: {
      zh: ['A. 缝匠肌、股薄肌、半腱肌（S-G-S 口诀）', 'B. 股直肌、股内侧肌、长收肌', 'C. 股二头肌、阔筋膜张肌、臀中肌', 'D. 耻骨肌、短收肌、半膜肌'],
      en: ['A. Sartorius, Gracilis, and Semitendinosus (S-G-S)', 'B. Rectus femoris, Vastus medialis, Adductor longus', 'C. Biceps femoris, TFL, Gluteus medius', 'D. Pectineus, Adductor brevis, Semimembranosus'],
    },
    correctIndex: 0,
    explanation: {
      zh: '由前向后依次为缝匠肌（股神经）、股薄肌（闭孔神经）和半腱肌（胫神经），三肌跨越前、内、后三群共同止于胫骨内侧面形成鹅足稳膝。',
      en: 'Sartorius (femoral), gracilis (obturator), and semitendinosus (tibial) converge on the anteromedial tibia as the pes anserinus to resist valgus and external rotation.',
    },
  },
  {
    id: 34,
    tissueId: 'hip-joint-complex',
    prompt: {
      zh: '关于主要屈髋肌「髂腰肌」的起点、止点与过紧代偿效应，下列哪项准确？',
      en: 'Which statement accurately describes the Iliopsoas attachment and postural compensation when chronically tight?',
    },
    options: {
      zh: ['A. 止于股骨大转子；过紧会导致骨盆后倾变平', 'B. 腰大肌起于 T12–L5 椎体横突与椎间盘，与髂肌会合止于股骨小转子；过紧易牵拉骨盆前倾并加深腰椎前凸', 'C. 起于坐骨结节；主要完成伸髋与外展', 'D. 仅跨膝关节并受闭孔神经支配'],
      en: ['A. Inserts on greater trochanter; flattens lumbar curve', 'B. Inserts on lesser trochanter of femur; tightness pulls the pelvis into anterior tilt and increases lumbar lordosis', 'C. Originates on ischial tuberosity; extends the hip', 'D. Crosses only the knee under obturator innervation'],
    },
    correctIndex: 1,
    explanation: {
      zh: '髂腰肌跨腰椎与髋关节前侧止于股骨小转子，是强力屈髋原动肌；久坐缩短时会前拉腰椎及骨盆，诱发骨盆前倾和下背紧绷。',
      en: 'Attaching from the lumbar spine and iliac fossa to the lesser trochanter, a tight iliopsoas pulls the lumbar spine anteriorly into excessive lordosis and anterior pelvic tilt.',
    },
  },
  {
    id: 35,
    tissueId: 'hip-joint-complex',
    prompt: {
      zh: '在硬拉锁定与冲刺蹬伸时爆发伸髋、外旋股骨的最强力肌群「臀大肌」，由哪条神经支配？其大部纤维最终移行止于何处？',
      en: 'Which nerve innervates Gluteus Maximus, and where do most of its superficial fibers insert?',
    },
    options: {
      zh: ['A. 臀上神经；股骨小转子', 'B. 股神经；髂前下棘', 'C. 闭孔神经；胫骨粗隆', 'D. 臀下神经（L5–S2）；约 3/4 移行入髂胫束，深部止于股骨臀肌粗隆'],
      en: ['A. Superior gluteal nerve; lesser trochanter', 'B. Femoral nerve; AIIS', 'C. Obturator nerve; tibial tuberosity', 'D. Inferior gluteal nerve (L5–S2); iliotibial tract and gluteal tuberosity'],
    },
    correctIndex: 3,
    explanation: {
      zh: '臀大肌独自受臀下神经（L5–S2）支配（区别于臀中/小肌的臀上神经），浅层主要并入髂胫束稳定膝外侧，深层止于臀肌粗隆主导伸髋外旋。',
      en: 'Unlike gluteus medius/minimus (superior gluteal), gluteus maximus is innervated by the inferior gluteal nerve and inserts into both the IT tract and gluteal tuberosity.',
    },
  },
  {
    id: 36,
    tissueId: 'core-spine',
    prompt: {
      zh: '大重量深蹲与硬拉时，深层核心肌肉如何像“天然举重腰带”一样通过胸腰筋膜维持腰椎刚性？',
      en: 'How does the deep core act as a natural weightlifting belt via the thoracolumbar fascia during heavy squats and deadlifts?',
    },
    options: {
      zh: ['A. 腹横肌（TrA）水平环抱收缩升高腹内压（IAP），向后拉紧胸腰筋膜中后层形成环向箍紧张力', 'B. 仅靠腹直肌用力屈曲腰椎把背部弓起', 'C. 完全屏住吸气并彻底放松盆底肌和腹壁', 'D. 仅靠斜方肌上束耸肩来固定腰椎'],
      en: ['A. Transversus abdominis tightens circumferentially to raise IAP and tension the thoracolumbar fascia', 'B. Rectus abdominis flexes the lumbar spine forward under load', 'C. Pelvic floor and abdominal wall relax completely during breath-hold', 'D. Upper trapezius shrugs to stabilize L4–L5 segments'],
    },
    correctIndex: 0,
    explanation: {
      zh: '腹横肌与膈肌、盆底肌共同构成封闭气缸提升腹内压（IAP），并通过拉紧胸腰筋膜环箍提供抗剪切与抗屈曲保护。',
      en: 'Circumferential contraction of transversus abdominis raises intra-abdominal pressure (IAP) and tensions the thoracolumbar fascia to brace the lumbar spine.',
    },
  },
  {
    id: 37,
    tissueId: 'core-spine',
    prompt: {
      zh: '在脊柱深层背肌中，紧贴椎骨棘突与横突之间、跨越 1–4 个椎节并负责节段间抗旋转微调与本体感觉反馈的最关键稳定肌是？',
      en: 'Which deep segmental spinal muscle spans 1–4 vertebrae between transverse and spinous processes to provide intervertebral stability?',
    },
    options: {
      zh: ['A. 竖脊肌最长肌表层束', 'B. 多裂肌（Multifidus）', 'C. 胸大肌锁骨部', 'D. 前锯肌'],
      en: ['A. Superficial longissimus', 'B. Multifidus', 'C. Clavicular pectoralis major', 'D. Serratus anterior'],
    },
    correctIndex: 1,
    explanation: {
      zh: '多裂肌在腰骶段最为发达，富含肌梭并跨短节段斜向拉稳相邻椎体，慢性腰痛人群常出现腰段多裂肌萎缩与激活延迟。',
      en: 'The multifidus is thickest in the lumbar region, packed with muscle spindles to control intersegmental shear and rotation across adjacent vertebrae.',
    },
  },
  {
    id: 38,
    tissueId: 'core-spine',
    prompt: {
      zh: '完成“躯干向右侧旋转（如向右挥拍或转身出拳）”时，两侧腹斜肌的正确协同配合组合是？',
      en: 'To rotate the trunk to the RIGHT (e.g., right-sided swing or punch), which oblique pair works synergistically?',
    },
    options: {
      zh: ['A. 左侧腹外斜肌 + 右侧腹内斜肌', 'B. 右侧腹外斜肌 + 左侧腹内斜肌', 'C. 双侧腹直肌单独收缩', 'D. 左侧腹外斜肌 + 左侧腹内斜肌'],
      en: ['A. Left external oblique + Right internal oblique', 'B. Right external oblique + Left internal oblique', 'C. Bilateral rectus abdominis alone', 'D. Left external oblique + Left internal oblique'],
    },
    correctIndex: 0,
    explanation: {
      zh: '腹外斜肌向对侧旋转躯干、腹内斜肌向同侧旋转躯干；因此向右转体由左侧腹外斜肌与右侧腹内斜肌沿斜向力线协同发力。',
      en: 'External obliques rotate the trunk contralaterally while internal obliques rotate ipsilaterally, so right rotation pairs the left external with the right internal oblique.',
    },
  },
  {
    id: 39,
    tissueId: 'achilles-tendon',
    prompt: {
      zh: '跟腱腱病与急性断裂最常发生在跟骨止点上方约 2–6 cm 处，其解剖学原因及快速初筛检查分别是？',
      en: 'Why do Achilles tendinopathy and rupture cluster 2–6 cm above the calcaneal insertion, and which test screens for complete rupture?',
    },
    options: {
      zh: ['A. 该处骨膜附着最厚；Lachman 试验', 'B. 该处神经末梢最密；Ober 试验', 'C. 该处为血供交界“少血管分水岭区”且承受扭转剪切力；Thompson 小腿肚挤压试验', 'D. 该处肌腹最粗大；Hawkins 试验'],
      en: ['A. Thickest periosteum; Lachman test', 'B. Highest nerve density; Ober test', 'C. Hypovascular watershed zone with torsional shear; Thompson calf-squeeze test', 'D. Largest muscle belly; Hawkins test'],
    },
    correctIndex: 2,
    explanation: {
      zh: '距跟骨止点上方 2–6 cm 处血管吻合稀疏形成少血管分水岭，最易退变断裂；俯卧挤压小腿三头肌若足部无被动跖屈即 Thompson 试验阳性。',
      en: 'The 2–6 cm zone above the calcaneus is a hypovascular watershed subject to fiber torsion; loss of passive plantarflexion on the Thompson calf-squeeze test indicates rupture.',
    },
  },
  {
    id: 40,
    tissueId: 'achilles-tendon',
    prompt: {
      zh: '在健身房做“坐姿屈膝提踵”时，为什么比“站姿直膝提踵”更能孤立刺激深层的比目鱼肌？',
      en: 'Why does a seated bent-knee calf raise isolate the Soleus better than a standing straight-knee calf raise?',
    },
    options: {
      zh: ['A. 屈膝使单关节比目鱼肌直接止于髌骨上缘', 'B. 屈膝直接拉断腓肠肌远端与跟腱的连接', 'C. 坐姿完全消除了重力对足踝的所有力矩', 'D. 屈膝使跨膝双关节的腓肠肌处于“主动不足”缩短松弛位，而仅跨踝的比目鱼肌仍保持最佳初长度'],
      en: ['A. Knee flexion attaches the soleus onto the patella', 'B. Knee flexion disconnects the gastrocnemius from the Achilles', 'C. Sitting eliminates all ankle torque', 'D. Knee flexion places bi-articular gastrocnemius into active insufficiency while uni-articular soleus retains optimal length'],
    },
    correctIndex: 3,
    explanation: {
      zh: '腓肠肌起自股骨内外侧髁上方跨过膝关节，屈膝 90° 时肌节缩短难以发力（主动不足），于是跖屈负荷主要由仅跨踝的比目鱼肌承担。',
      en: 'Flexing the knee slackens the bi-articular gastrocnemius (active insufficiency across two joints), shifting plantarflexion demand onto the uni-articular soleus.',
    },
  },
  {
    id: 41,
    tissueId: 'ankle-joint-complex',
    prompt: {
      zh: '篮球落地踩脚发生常见“足内翻扭伤”时，外侧韧带复合体中最先受损撕裂的韧带是？外翻对抗保护踝关节的主力肌群是？',
      en: 'During a common lateral ankle inversion sprain, which ligament is injured first, and which muscles actively evert the foot to protect it?',
    },
    options: {
      zh: ['A. 内侧三角韧带；胫骨前肌', 'B. 距腓前韧带（ATFL，在跖屈内翻位最紧张）；腓骨长肌与腓骨短肌（腓浅神经支配）', 'C. 跟腓韧带；比目鱼肌', 'D. 足底腱膜；踇长屈肌'],
      en: ['A. Medial deltoid ligament; tibialis anterior', 'B. Anterior talofibular ligament (ATFL); fibularis longus and brevis (superficial fibular nerve)', 'C. Calcaneofibular ligament; soleus', 'D. Plantar fascia; flexor hallucis longus'],
    },
    correctIndex: 1,
    explanation: {
      zh: '足在跖屈位内翻扭转时距腓前韧带（ATFL）张力最高、首当其冲撕裂；外侧腓骨长短肌快速离心/向心外翻是动态防崴脚的第一道防线。',
      en: 'In plantarflexion-inversion, the ATFL absorbs the highest load and tears first, while the fibularis longus and brevis provide dynamic eversion restraint.',
    },
  },
  {
    id: 42,
    tissueId: 'ankle-joint-complex',
    prompt: {
      zh: '位于小腿后深层、肌腱绕过内踝后下方止于舟骨粗隆及多块跗骨，被称为“足内侧纵弓核心悬吊索”的肌肉是？',
      en: 'Which deep posterior leg muscle courses behind the medial malleolus to suspend the medial longitudinal arch via the navicular tuberosity?',
    },
    options: {
      zh: ['A. 腓骨长肌', 'B. 胫骨前肌', 'C. 胫骨后肌（完成跖屈 + 足内翻，并承托足弓防止扁平足塌陷）', 'D. 趾长伸肌'],
      en: ['A. Fibularis longus', 'B. Tibialis anterior', 'C. Tibialis posterior (plantarflexion + inversion & medial arch suspension)', 'D. Extensor digitorum longus'],
    },
    correctIndex: 2,
    explanation: {
      zh: '胫骨后肌经内踝后方“Tom, Dick, And Very Nervous Harry”最前侧通道下行止于舟骨粗隆，既是强力内翻跖屈肌，也是对抗功能性扁平足的关键动力支索。',
      en: 'Passing directly behind the medial malleolus to insert on the navicular and tarsals, tibialis posterior dynamically inverts the calcaneus and locks the medial arch.',
    },
  },
  {
    id: 43,
    tissueId: 'diaphragm',
    prompt: {
      zh: '胸腹膈肌有三大裂孔供主干管道穿行，按由上到下（T8 → T10 → T12）顺序排列正确的组合是？',
      en: 'Ordered superior to inferior (T8 → T10 → T12), which structures traverse the three major diaphragmatic openings?',
    },
    options: {
      zh: ['A. T8 主动脉、T10 下腔静脉、T12 食管', 'B. T8 食管、T10 主动脉、T12 下腔静脉', 'C. T8 气管、T10 胸导管、T12 奇静脉', 'D. T8 下腔静脉（中心腱内）、T10 食管与迷走神经、T12 腹主动脉与胸导管'],
      en: ['A. T8 Aorta, T10 IVC, T12 Esophagus', 'B. T8 Esophagus, T10 Aorta, T12 IVC', 'C. T8 Trachea, T10 Thoracic duct, T12 Azygos vein', 'D. T8 Inferior vena cava (central tendon), T10 Esophagus & vagus nerves, T12 Aorta & thoracic duct'],
    },
    correctIndex: 3,
    explanation: {
      zh: '经典“8-10-12 原则”：T8 下腔静脉穿中心腱（吸气扩张促进静脉回流）、T10 食管穿右脚肌环、T12 降主动脉紧贴脊柱后方穿过主动脉裂孔。',
      en: 'By the 8-10-12 rule: T8 transmits the IVC through the central tendon, T10 transmits the esophagus/vagus, and T12 transmits the aorta behind the crura.',
    },
  },
  {
    id: 44,
    tissueId: 'diaphragm',
    prompt: {
      zh: '关于膈肌“对合区（Zone of Apposition, ZOA）”在运动核心稳定性中的力学意义，下列哪项正确？',
      en: 'What is the biomechanical significance of the Diaphragm’s Zone of Apposition (ZOA) for breathing and core stability?',
    },
    options: {
      zh: ['A. 当胸廓呈良好呼气位（下肋适度内收下沉）维持高大 ZOA 时，膈肌如同活塞能高效扩肋并协同建立 360° 腹内压', 'B. 挺胸过度仰肋（“剪刀式”肋骨外翻）能最大化 ZOA 与呼吸效率', 'C. ZOA 越小，胸锁乳突肌越不需要代偿', 'D. ZOA 仅存在于吸气末，呼气时完全消失'],
      en: ['A. Keeping lower ribs stacked down maintains a tall ZOA cylinder so the diaphragm works like a piston for 360° IAP', 'B. Excessive rib flare maximizes ZOA and diaphragmatic leverage', 'C. Smaller ZOA reduces accessory neck muscle overuse', 'D. The ZOA exists only at peak inhalation and disappears on exhalation'],
    },
    correctIndex: 0,
    explanation: {
      zh: '下肋骨与骨盆保持垂直对位（Stacking）可维持膈肌圆柱贴壁对合区（ZOA）高度，使膈肌垂直下降增压并减少胸锁乳突肌与斜角肌代偿性耸肩吸气。',
      en: 'Stacking the ribcage over the pelvis preserves the cylindrical ZOA so the diaphragm descends like a piston, building 360° IAP without neck accessory muscle overuse.',
    },
  },
  {
    id: 45,
    tissueId: 'cardiac-myocardium',
    prompt: {
      zh: '心肌纤维并非简单平行排列，而是呈内外双螺旋带状缠绕心室；这种“螺旋心肌带”结构如何提升泵血效率？',
      en: 'How does the helical myocardial fiber architecture enhance left-ventricular pumping efficiency?',
    },
    options: {
      zh: ['A. 仅靠心室上下直线缩短即可射血 95%', 'B. 抑制心室舒张充盈以防止心肌拉伸', 'C. 收缩期产生心尖与心底反向扭转（拧毛巾效应）以获得 60%–70% 射血分数，舒张早期弹性解旋产生负压抽吸回流', 'D. 让左心室与右心室完全各自独立不同步跳动'],
      en: ['A. Simple linear shortening ejects 95% of stroke volume', 'B. It blocks diastolic ventricular filling', 'C. Systolic wringing torsion drives ~60–70% ejection fraction, while early diastolic untwisting creates suction recoil', 'D. It forces left and right ventricles to contract out of phase'],
    },
    correctIndex: 2,
    explanation: {
      zh: '心内膜下右旋与心外膜下左旋螺旋肌层反向拧转，仅凭 15% 肌节缩短即可放大为 ~60%–70% 射血分数，并在舒张期迅速解旋形成弹性抽吸力。',
      en: 'Counter-wound subendocardial and subepicardial helices wring the ventricle like a towel during systole (~60–70% EF from ~15% fiber shortening) and recoil in early diastole.',
    },
  },
  {
    id: 46,
    tissueId: 'cardiac-myocardium',
    prompt: {
      zh: '心肌细胞端端相连的特殊结构「闰盘（Intercalated Discs）」中，同时保证“力学拉不断”和“电信号瞬间同步扩散”的两种连接分别是？',
      en: 'Within cardiac Intercalated Discs, which two junctions respectively provide mechanical anchoring and rapid electrical coupling?',
    },
    options: {
      zh: ['A. 仅靠神经肌肉接头释放乙酰胆碱连接', 'B. 紧密连接抗摩擦 + 弹性蛋白锚定', 'C. 桥粒/黏着带抵抗高压搏动牵拉，缝隙连接（Gap junctions）允许动作电位离子流瞬间跨胞传导形成功能合胞体', 'D. 肌节 Z 盘直接穿透细胞膜融合成骨骼肌纤维'],
      en: ['A. Neuromuscular junctions releasing acetylcholine', 'B. Tight junctions + elastin filaments', 'C. Desmosomes/fascia adherens for mechanical anchoring, and gap junctions for rapid ionic spread as a functional syncytium', 'D. Z-discs fusing across membranes into multinucleated skeletal fibers'],
    },
    correctIndex: 2,
    explanation: {
      zh: '闰盘中的桥粒防止心肌细胞在搏动高压下扯裂，缝隙连接则让去极化离子波毫秒级传遍全心房或全心室，实现“全或无”同步收缩。',
      en: 'Desmosomes anchor adjacent cardiomyocytes against high systolic tension while gap junctions pass action potentials rapidly, uniting the myocardium into a functional syncytium.',
    },
  },
  {
    id: 47,
    tissueId: 'cardiac-myocardium',
    prompt: {
      zh: '运动生理听诊第一心音（S1，“咚”）与第二心音（S2，“哒”）分别主要由心脏哪些瓣膜瞬间关闭产生？',
      en: 'Which valve closures primarily produce the first (S1, "lub") and second (S2, "dub") heart sounds?',
    },
    options: {
      zh: ['A. S1 主动脉瓣关闭；S2 二尖瓣关闭', 'B. S1 三尖瓣开放；S2 肺动脉瓣开放', 'C. S1 与 S2 全部来自冠状动脉血流', 'D. S1 为收缩期开始时房室瓣（二尖瓣+三尖瓣）关闭；S2 为舒张期开始时半月瓣（主动脉瓣+肺动脉瓣）关闭'],
      en: ['A. S1 aortic valve closure; S2 mitral closure', 'B. S1 tricuspid opening; S2 pulmonic opening', 'C. Both S1 and S2 stem from coronary flow', 'D. S1 is AV valve (mitral + tricuspid) closure at systole onset; S2 is semilunar (aortic + pulmonic) closure at diastole onset'],
    },
    correctIndex: 3,
    explanation: {
      zh: '心室等容收缩压升高冲关二尖瓣与三尖瓣产生 S1；射血结束心室压骤降，主动脉与肺动脉血流倒冲关闭半月瓣产生清脆 S2，保证单向泵血。',
      en: 'Rising ventricular pressure snaps the mitral and tricuspid valves shut to mark systole onset (S1), while backpressure closes the aortic and pulmonic valves at diastole onset (S2).',
    },
  },
  {
    id: 48,
    tissueId: 'sarcomere',
    prompt: {
      zh: '根据肌丝滑行理论（Sliding Filament Theory），当骨骼肌向心收缩缩短时，单个肌节（两条 Z 线之间）各带区长度如何变化？',
      en: 'During concentric shortening under the Sliding Filament Theory, how do the bands within a single Sarcomere (Z-disc to Z-disc) change?',
    },
    options: {
      zh: ['A. 粗细肌丝自身缩短，A 带变窄而 H 带不变', 'B. 肌球蛋白与肌动蛋白本身长度不变；A 带宽度恒定，而 I 带与 H 带明显变窄、两侧 Z 线彼此靠拢', 'C. I 带与 H 带显著拉宽，Z 线互相远离', 'D. A 带与 I 带同时消失，仅剩 M 线拉长'],
      en: ['A. Filaments themselves shorten; A-band narrows while H-zone stays fixed', 'B. Filament lengths stay constant; A-band width remains unchanged while I-band and H-zone narrow as Z-discs pull closer', 'C. Both I-band and H-zone widen as Z-discs separate', 'D. A-band and I-band vanish while M-line elongates'],
    },
    correctIndex: 1,
    explanation: {
      zh: '收缩时细肌丝（肌动蛋白）被牵拉滑向粗肌丝（肌球蛋白）中央，两者自身长度均不缩短，故粗肌丝决定的 A 带宽度不变，仅 I 带与 H 带变窄。',
      en: 'Thin actin filaments slide over thick myosin filaments without changing filament length, keeping the A-band constant while narrowing the I-band and H-zone.',
    },
  },
  {
    id: 49,
    tissueId: 'sarcomere',
    prompt: {
      zh: '在兴奋-收缩耦联与横桥周期中，Ca²⁺ 与 ATP 各自扮演的核心触发与供能角色分别是？',
      en: 'In excitation-contraction coupling and the cross-bridge cycle, what are the distinct roles of Ca²⁺ and ATP?',
    },
    options: {
      zh: ['A. Ca²⁺ 直接水解提供机械冲程能量；ATP 负责把肌动蛋白溶解', 'B. 肌浆网释放 Ca²⁺ 结合肌钙蛋白（Troponin）移开原肌球蛋白暴露结合位点；ATP 既为肌球蛋白头摆动供能，也负责让横桥解离', 'C. ATP 促使钙离子永久锁死在 Z 线上导致僵直', 'D. 原肌球蛋白主动分解 ATP 产生收缩拉力'],
      en: ['A. Ca²⁺ hydrolyzes for the power stroke; ATP dissolves actin', 'B. SR-released Ca²⁺ binds troponin to shift tropomyosin and uncover actin sites; ATP powers the myosin head and enables cross-bridge detachment', 'C. ATP permanently locks Ca²⁺ onto Z-discs', 'D. Tropomyosin directly hydrolyzes ATP to pull Z-discs'],
    },
    correctIndex: 1,
    explanation: {
      zh: 'Ca²⁺ 结合肌钙蛋白 C 亚基解除原肌球蛋白空间阻断后横桥才能结合；新 ATP 结合肌球蛋白头是横桥从肌动蛋白脱离复位的前提（缺 ATP 即尸僵）。',
      en: 'Ca²⁺ binds troponin to move tropomyosin off actin-binding sites, while fresh ATP binding detaches the myosin head and ATP hydrolysis re-cocks it for the next power stroke.',
    },
  },
  {
    id: 50,
    tissueId: 'sarcomere',
    prompt: {
      zh: '关于肌节“长度-张力关系曲线”与离心收缩时的超高张力机制，下列哪项表述最准确？',
      en: 'Which statement best describes the sarcomere length-tension curve and why eccentric contractions produce greater peak force?',
    },
    options: {
      zh: ['A. 肌节越短（小于 1.5 μm）主动横桥张力越大', 'B. 肌节被拉长到 3.6 μm 完全无重叠时主动横桥力达到最大', 'C. 主动横桥张力在最佳肌节初长度（约 2.0–2.2 μm）最大；离心拉长时除横桥外，巨大弹性蛋白「肌联蛋白（Titin）」的被动弹簧张力大幅叠加', 'D. 离心收缩时肌联蛋白会彻底解体不参与力学贡献'],
      en: ['A. Active cross-bridge tension peaks below 1.5 μm', 'B. Active force peaks at 3.6 μm with zero overlap', 'C. Active tension peaks at ~2.0–2.2 μm optimal overlap; during eccentric lengthening, passive spring tension from Titin adds substantially to total force', 'D. Titin dissociates completely during eccentric loading'],
    },
    correctIndex: 2,
    explanation: {
      zh: '人体骨骼肌肌节在 ~2.0–2.2 μm 平台期能形成最多有效横桥；离心拉伸时横桥力学抗拉叠加粗肌丝与 Z 线间巨型弹簧蛋白 Titin 的弹性回弹，输出更高总张力。',
      en: 'Cross-bridge overlap peaks on the ~2.0–2.2 μm plateau, and eccentric lengthening stacks giant elastic Titin spring resistance onto strained cross-bridges for higher peak force.',
    },
  },
];
