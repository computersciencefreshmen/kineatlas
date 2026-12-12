import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Gift,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { TISSUE_MAP } from '../../data/tissues';
import type { Lang, TissueId } from '../../types/anatomy';

interface ExamQuizSectionProps {
  lang: Lang;
  onOpenStudio: (id?: TissueId) => void;
  onOpenCheatSheet: () => void;
}

interface QuizQuestion {
  id: number;
  tissueId: TissueId;
  prompt: { zh: string; en: string };
  options: { zh: string[]; en: string[] };
  correctIndex: number;
  explanation: { zh: string; en: string };
}

const QUIZ_QUESTIONS: QuizQuestion[] = [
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
];

export function ExamQuizSection({
  lang,
  onOpenStudio,
  onOpenCheatSheet,
}: ExamQuizSectionProps) {
  const { user, openAuthModal } = useAuth();
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [finished, setFinished] = useState(false);

  const isZh = lang === 'zh';
  const currentQ = QUIZ_QUESTIONS[currentIdx];
  const chosenIndex = answers[currentQ.id];
  const hasAnsweredCurrent = chosenIndex !== undefined;

  const answeredCount = Object.keys(answers).length;
  const correctCount = QUIZ_QUESTIONS.filter(
    (q) => answers[q.id] === q.correctIndex,
  ).length;
  const wrongQuestions = QUIZ_QUESTIONS.filter(
    (q) => answers[q.id] !== undefined && answers[q.id] !== q.correctIndex,
  );

  const handleSelectOption = (idx: number) => {
    setAnswers((prev) => ({ ...prev, [currentQ.id]: idx }));
  };

  const handleNext = () => {
    if (currentIdx < QUIZ_QUESTIONS.length - 1) {
      setCurrentIdx((prev) => prev + 1);
    } else {
      setFinished(true);
    }
  };

  const handleRestart = () => {
    setAnswers({});
    setCurrentIdx(0);
    setFinished(false);
  };

  return (
    <section
      id="exam-quiz"
      className="scroll-mt-16 border-b border-[#E7E1DD] bg-[#FAF8F5] py-14 sm:py-16"
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#BB4D4D]">
              <ClipboardCheck className="h-3.5 w-3.5" />
              {isZh ? '免费期末考点自测 · 错题直连动图' : 'FREE EXAM SELF-CHECK · INSTANT RIG LINKS'}
            </span>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#211D1B] sm:text-3xl">
              {isZh
                ? '10 道《运动解剖学》高频必考题速测'
                : '10-Question Sports Anatomy Self-Check'}
            </h2>
            <p className="mt-1.5 text-xs text-[#5E5853] sm:text-sm">
              {isZh
                ? '免登录直接测，每道错题可直接跳去对应 60fps 肌肉动图看起止点原理；测完可领可打印 A4 期末速记 PDF。'
                : 'Test origin, insertion, force couples, and contraction types with zero login — missed questions link directly to live biomechanical rigs.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenCheatSheet}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E1DD] bg-white px-4 py-2 text-xs font-bold text-[#211D1B] shadow-sm transition hover:border-[#BB4D4D]/40 hover:text-[#BB4D4D]"
          >
            <FileText className="h-3.5 w-3.5 text-[#2E8B57]" />
            <span>{isZh ? '查看 / 打印 A4 速记 PDF' : 'Open A4 Cheat Sheet'}</span>
          </button>
        </div>

        <div className="mt-6 rounded-3xl border border-[#E7E1DD] bg-white p-5 shadow-sm sm:p-7">
          {!finished ? (
            <>
              {/* Progress Bar */}
              <div className="flex items-center justify-between gap-4">
                <span className="font-mono text-xs font-bold text-[#BB4D4D]">
                  {isZh
                    ? `第 ${currentIdx + 1} / ${QUIZ_QUESTIONS.length} 题`
                    : `Question ${currentIdx + 1} of ${QUIZ_QUESTIONS.length}`}
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#F8F7F6]">
                  <div
                    className="h-full rounded-full bg-[#BB4D4D] transition-all duration-300"
                    style={{
                      width: `${((currentIdx + 1) / QUIZ_QUESTIONS.length) * 100}%`,
                    }}
                  />
                </div>
                <span className="font-mono text-[11px] text-[#8E8781]">
                  {isZh ? `已对 ${correctCount}/${answeredCount}` : `${correctCount}/${answeredCount} right`}
                </span>
              </div>

              <h3 className="mt-5 text-base font-extrabold leading-snug text-[#211D1B] sm:text-lg">
                {currentQ.prompt[lang]}
              </h3>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {currentQ.options[lang].map((optText, idx) => {
                  const isChosen = chosenIndex === idx;
                  const isCorrect = currentQ.correctIndex === idx;
                  let styleClass =
                    'border-[#E7E1DD] bg-[#FAF8F5] text-[#211D1B] hover:border-[#BB4D4D]/45 hover:bg-white';

                  if (hasAnsweredCurrent) {
                    if (isCorrect) {
                      styleClass = 'border-[#2E8B57] bg-[#EAF6EF] text-[#1E6B4B]';
                    } else if (isChosen) {
                      styleClass = 'border-[#BB4D4D] bg-[#F9ECEC] text-[#A33D3D]';
                    } else {
                      styleClass = 'border-[#E7E1DD] bg-white text-[#8E8781] opacity-75';
                    }
                  }

                  return (
                    <button
                      key={optText}
                      type="button"
                      onClick={() => handleSelectOption(idx)}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-left text-xs font-semibold transition sm:text-sm ${styleClass}`}
                    >
                      <span>{optText}</span>
                      {hasAnsweredCurrent && isCorrect && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2E8B57]" />
                      )}
                      {hasAnsweredCurrent && isChosen && !isCorrect && (
                        <XCircle className="h-4 w-4 shrink-0 text-[#BB4D4D]" />
                      )}
                    </button>
                  );
                })}
              </div>

              {hasAnsweredCurrent && (
                <div className="mt-4 rounded-2xl border border-[#E7E1DD] bg-[#FAF8F5] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`text-xs font-bold ${
                        chosenIndex === currentQ.correctIndex
                          ? 'text-[#2E8B57]'
                          : 'text-[#BB4D4D]'
                      }`}
                    >
                      {chosenIndex === currentQ.correctIndex
                        ? isZh
                          ? '✓ 回答正确'
                          : '✓ Correct'
                        : isZh
                          ? '✗ 再看一眼力学机制'
                          : '✗ Review the biomechanics'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenStudio(currentQ.tissueId)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#BB4D4D] hover:underline"
                    >
                      <span>
                        {isZh
                          ? `去「${TISSUE_MAP[currentQ.tissueId]?.name.zh}」动图看原理 →`
                          : `Inspect in ${TISSUE_MAP[currentQ.tissueId]?.name.en} Studio →`}
                      </span>
                    </button>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#5E5853]">
                    {currentQ.explanation[lang]}
                  </p>
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E7E1DD] pt-4">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((p) => Math.max(0, p - 1))}
                  className="rounded-full border border-[#E7E1DD] bg-white px-4 py-2 text-xs font-semibold text-[#5E5853] transition hover:text-[#211D1B] disabled:opacity-40"
                >
                  {isZh ? '上一题' : 'Previous'}
                </button>

                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#211D1B] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#BB4D4D]"
                >
                  <span>
                    {currentIdx === QUIZ_QUESTIONS.length - 1
                      ? isZh
                        ? '查看总分与错题本'
                        : 'Finish & See Score'
                      : hasAnsweredCurrent
                        ? isZh
                          ? '下一题'
                          : 'Next Question'
                        : isZh
                          ? '跳过看下一题'
                          : 'Skip'}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7E1DD] pb-4">
                <div>
                  <div className="font-mono text-xs font-bold uppercase tracking-wider text-[#BB4D4D]">
                    {isZh ? '自测成绩单' : 'QUIZ SCORE SUMMARY'}
                  </div>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-mono text-4xl font-extrabold text-[#211D1B]">
                      {correctCount * 10}
                    </span>
                    <span className="text-sm text-[#8E8781]">/ 100 分</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleRestart}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E1DD] bg-white px-4 py-2 text-xs font-semibold text-[#5E5853] hover:text-[#211D1B]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{isZh ? '再测一次' : 'Retake Quiz'}</span>
                </button>
              </div>

              {wrongQuestions.length > 0 ? (
                <div className="space-y-2.5">
                  <div className="text-xs font-bold text-[#211D1B]">
                    {isZh
                      ? `需重点复盘的错题（${wrongQuestions.length} 题，点击直接跳进对应动图）：`
                      : `Missed Questions (${wrongQuestions.length} — click to inspect the live rig):`}
                  </div>
                  {wrongQuestions.map((wq) => (
                    <div
                      key={wq.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E7E1DD] bg-[#FAF8F5] px-3.5 py-2.5"
                    >
                      <div className="min-w-0 flex-1 text-xs text-[#211D1B]">
                        <span className="font-mono font-bold text-[#BB4D4D]">Q{wq.id}.</span>{' '}
                        {wq.prompt[lang]}
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenStudio(wq.tissueId)}
                        className="shrink-0 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-[#BB4D4D] ring-1 ring-[#BB4D4D]/30 hover:bg-[#BB4D4D] hover:text-white"
                      >
                        {TISSUE_MAP[wq.tissueId]?.name[lang]} →
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-[#2E8B57]/30 bg-[#EAF6EF] px-4 py-3 text-xs font-semibold text-[#1E6B4B]">
                  {isZh
                    ? '全部答对！你已经掌握这 10 道运动解剖高频必考考点，可直接免费导出 A4 速记 PDF 考前再过一遍。'
                    : 'Perfect score! Export the free printable A4 Cheat Sheet below for final review.'}
                </div>
              )}

              {/* Value-exchange Registration CTA */}
              <div className="rounded-2xl border border-[#BB4D4D]/30 bg-[#F9ECEC]/70 p-4 sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#BB4D4D] shadow-sm">
                      <Gift className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-sm font-extrabold text-[#211D1B]">
                        {user
                          ? isZh
                            ? '您已登录！可直接免费打印 A4《运动解剖期末速记 PDF》或拖全站 16 组动图'
                            : 'Signed in! Export your free A4 Cheat Sheet or scrub all 16 live rigs'
                          : isZh
                            ? '免费注册（10 秒）→ 秒送 3 天全站 16 组 Pro 动态模型 + 错题复盘'
                            : 'Free 10s Sign Up → Instant 3-Day Pro Trial Across All 16 Rigs'}
                      </div>
                      <p className="mt-0.5 text-xs text-[#5E5853]">
                        {isZh
                          ? '无需绑卡，注册后 13 组 Pro 关节与肌群动图全部可拖；A4 期末速记 PDF 免注册即可直接打印保存。'
                          : 'No card required — unlock all 13 Pro rigs for 3 days. Printable A4 study PDF is free to print directly.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={onOpenCheatSheet}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#E7E1DD] bg-white px-4 py-2 text-xs font-bold text-[#211D1B] transition hover:border-[#BB4D4D]/40 hover:text-[#BB4D4D]"
                    >
                      <FileText className="h-3.5 w-3.5 text-[#2E8B57]" />
                      <span>{isZh ? '免费打印 A4 PDF' : 'Free A4 PDF'}</span>
                    </button>
                    {!user && (
                      <button
                        type="button"
                        onClick={() => openAuthModal('register')}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#BB4D4D] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#A33D3D]"
                      >
                        <Gift className="h-3.5 w-3.5" />
                        <span>{isZh ? '免费注册领 3 天全站 Pro' : 'Claim Free 3-Day Pro'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
