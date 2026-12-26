import { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  FileText,
  Gift,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { QUIZ_QUESTIONS } from '../../data/examQuiz';
import { TISSUE_MAP } from '../../data/tissues';
import type { Lang, TissueId } from '../../types/anatomy';
import { isAndroidNative } from '../../utils/platform';

interface ExamQuizSectionProps {
  lang: Lang;
  nativeMode?: boolean;
  onOpenStudio: (id?: TissueId) => void;
  onOpenCheatSheet: () => void;
}

const QUIZ_STORAGE_KEY = 'anatoflow_exam_quiz_v1';

interface StoredQuizState {
  answers: Record<number, number>;
  currentIdx: number;
  finished: boolean;
}

function loadStoredQuizState(): StoredQuizState {
  const fallback: StoredQuizState = { answers: {}, currentIdx: 0, finished: false };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(QUIZ_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<StoredQuizState>;
    const validIds = new Set(QUIZ_QUESTIONS.map((q) => q.id));
    const answers: Record<number, number> = {};
    if (parsed.answers && typeof parsed.answers === 'object') {
      for (const [k, v] of Object.entries(parsed.answers)) {
        const qid = Number(k);
        if (
          Number.isInteger(qid) &&
          validIds.has(qid) &&
          typeof v === 'number' &&
          Number.isInteger(v) &&
          v >= 0 &&
          v <= 3
        ) {
          answers[qid] = v;
        }
      }
    }
    const rawIdx =
      typeof parsed.currentIdx === 'number' && Number.isFinite(parsed.currentIdx)
        ? Math.floor(parsed.currentIdx)
        : 0;
    const currentIdx = Math.min(QUIZ_QUESTIONS.length - 1, Math.max(0, rawIdx));
    const finished = Boolean(parsed.finished) && Object.keys(answers).length > 0;
    return { answers, currentIdx, finished };
  } catch {
    return fallback;
  }
}

export function ExamQuizSection({
  lang,
  nativeMode = false,
  onOpenStudio,
  onOpenCheatSheet,
}: ExamQuizSectionProps) {
  const { user, openAuthModal } = useAuth();
  const [initialQuiz] = useState<StoredQuizState>(loadStoredQuizState);
  const [currentIdx, setCurrentIdx] = useState(initialQuiz.currentIdx);
  const [answers, setAnswers] = useState<Record<number, number>>(initialQuiz.answers);
  const [finished, setFinished] = useState(initialQuiz.finished);
  const [showAllNav, setShowAllNav] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const payload: StoredQuizState = { answers, currentIdx, finished };
      window.localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota or privacy-mode errors
    }
  }, [answers, currentIdx, finished]);

  const isZh = lang === 'zh';
  const androidNative = isAndroidNative();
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
  const scorePercent = Math.round((correctCount / QUIZ_QUESTIONS.length) * 100);
  const isFullQuizCompleted = answeredCount === QUIZ_QUESTIONS.length;
  const isPerfectFullRun = isFullQuizCompleted && wrongQuestions.length === 0;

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

  const handleRetryMissed = () => {
    if (wrongQuestions.length === 0) return;
    const wrongIds = new Set(wrongQuestions.map((q) => q.id));
    setAnswers((prev) => {
      const next: Record<number, number> = {};
      for (const [k, v] of Object.entries(prev)) {
        const qid = Number(k);
        if (!wrongIds.has(qid)) {
          next[qid] = v;
        }
      }
      return next;
    });
    const firstWrongIdx = QUIZ_QUESTIONS.findIndex((q) => wrongIds.has(q.id));
    setCurrentIdx(firstWrongIdx >= 0 ? firstWrongIdx : 0);
    setFinished(false);
  };

  const handleRestart = () => {
    setAnswers({});
    setCurrentIdx(0);
    setFinished(false);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(QUIZ_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
    }
  };

  return (
    <section
      id="exam-quiz"
      className={`scroll-mt-16 border-b border-[#E7E1DD] bg-[#FAF8F5] ${
        nativeMode ? 'py-5 sm:py-10' : 'py-14 sm:py-16'
      }`}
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
                ? '50 道《运动解剖学》高频必考题速测'
                : '50-Question Sports Anatomy Self-Check'}
            </h2>
            <p className="mt-1.5 text-xs text-[#5E5853] sm:text-sm">
              {isZh
                ? androidNative
                  ? '免登录直接测，每道错题可直接跳去对应 60fps 肌肉动图看起止点原理；测完可打开或分享 16 组起止点速记手册。'
                  : '免登录直接测，每道错题可直接跳去对应 60fps 肌肉动图看起止点原理；测完可领可打印 A4 期末速记 PDF。'
                : 'Test origin, insertion, force couples, and contraction types with zero login — missed questions link directly to live biomechanical rigs.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenCheatSheet}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#E7E1DD] bg-white px-4 py-2 text-xs font-bold text-[#211D1B] shadow-sm transition hover:border-[#BB4D4D]/40 hover:text-[#BB4D4D]"
          >
            <FileText className="h-3.5 w-3.5 text-[#2E8B57]" />
            <span>
              {isZh
                ? androidNative
                  ? '查看 / 分享速记手册'
                  : '查看 / 打印 A4 速记 PDF'
                : androidNative
                  ? 'Open Study Reference'
                  : 'Open A4 Cheat Sheet'}
            </span>
          </button>
        </div>

        <div className="mt-6 rounded-3xl border border-[#E7E1DD] bg-white p-5 shadow-sm sm:p-7">
          {!finished ? (
            <>
              {/* Progress Bar */}
              <div className="flex items-center justify-between gap-3 sm:gap-4">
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
                <span className="font-mono text-[11px] font-medium text-[#6E6761] tabular-nums">
                  {isZh ? `已对 ${correctCount}/${answeredCount}` : `${correctCount}/${answeredCount} right`}
                </span>
              </div>

              {/* Compact 1-50 Question Jump Navigator */}
              <div className="mt-3.5 rounded-2xl border border-[#E7E1DD] bg-[#FAF8F5] px-3 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-[#6E6761]">
                    <span className="font-mono font-semibold text-[#5E5853]">
                      {isZh
                        ? `题号跳转（1–${QUIZ_QUESTIONS.length}）`
                        : `Quick Jump (1–${QUIZ_QUESTIONS.length})`}
                    </span>
                    <span className="hidden items-center gap-1 sm:inline-flex">
                      <span className="inline-block h-2 w-2 rounded-full bg-[#2E8B57]" />
                      {isZh ? '正确' : 'Correct'}
                    </span>
                    <span className="hidden items-center gap-1 sm:inline-flex">
                      <span className="inline-block h-2 w-2 rounded-full bg-[#BB4D4D]" />
                      {isZh ? '错误' : 'Missed'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAllNav((v) => !v)}
                    aria-expanded={showAllNav}
                    className="inline-flex min-h-[28px] shrink-0 items-center gap-1 rounded-full border border-[#E7E1DD] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#5E5853] transition hover:border-[#BB4D4D]/40 hover:text-[#BB4D4D]"
                  >
                    <span>
                      {showAllNav
                        ? isZh
                          ? '收起面板'
                          : 'Compact strip'
                        : isZh
                          ? '展开全 50 题'
                          : 'Expand all 50'}
                    </span>
                    {showAllNav ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>

                <div
                  className={`mt-2 gap-1.5 ${
                    showAllNav
                      ? 'grid grid-cols-5 sm:grid-cols-10 md:grid-cols-[repeat(17,minmax(0,1fr))]'
                      : 'no-scrollbar flex items-center overflow-x-auto pb-0.5'
                  }`}
                  role="navigation"
                  aria-label={isZh ? '题目跳转导航' : 'Question jump navigator'}
                >
                  {QUIZ_QUESTIONS.map((q, idx) => {
                    const ans = answers[q.id];
                    const isAnswered = ans !== undefined;
                    const isRight = isAnswered && ans === q.correctIndex;
                    const isCurrent = idx === currentIdx;

                    let pillStyle =
                      'border-[#E7E1DD] bg-white text-[#5E5853] hover:border-[#BB4D4D]/45 hover:text-[#211D1B]';
                    if (isAnswered) {
                      pillStyle = isRight
                        ? 'border-[#2E8B57]/40 bg-[#EAF6EF] text-[#1E6B4B]'
                        : 'border-[#BB4D4D]/40 bg-[#F9ECEC] text-[#A33D3D]';
                    }
                    if (isCurrent) {
                      pillStyle =
                        'border-[#211D1B] bg-[#211D1B] text-white shadow-sm ring-2 ring-[#BB4D4D]/30';
                    }

                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setCurrentIdx(idx)}
                        aria-current={isCurrent ? 'step' : undefined}
                        aria-label={
                          isZh
                            ? `跳转到第 ${q.id} 题`
                            : `Jump to question ${q.id}`
                        }
                        className={`inline-flex h-7 items-center justify-center rounded-lg border font-mono text-[11px] font-bold tabular-nums transition ${
                          showAllNav ? 'w-full min-w-0' : 'min-w-[28px] shrink-0'
                        } ${pillStyle}`}
                      >
                        {q.id}
                      </button>
                    );
                  })}
                </div>
              </div>

              <h3 className="mt-5 text-base font-extrabold leading-snug text-[#211D1B] sm:text-lg">
                {currentQ.prompt[lang]}
              </h3>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {currentQ.options[lang].map((optText, idx) => {
                  const optionLetter = ['A', 'B', 'C', 'D'][idx] ?? String(idx + 1);
                  const isChosen = chosenIndex === idx;
                  const isCorrect = currentQ.correctIndex === idx;
                  let styleClass =
                    'border-[#E7E1DD] bg-[#FAF8F5] text-[#211D1B] hover:border-[#BB4D4D]/45 hover:bg-white';
                  let badgeClass =
                    'border-[#E7E1DD] bg-white text-[#5E5853]';

                  if (hasAnsweredCurrent) {
                    if (isCorrect) {
                      styleClass = 'border-[#2E8B57] bg-[#EAF6EF] text-[#1E6B4B]';
                      badgeClass = 'border-[#2E8B57] bg-[#2E8B57] text-white';
                    } else if (isChosen) {
                      styleClass = 'border-[#BB4D4D] bg-[#F9ECEC] text-[#A33D3D]';
                      badgeClass = 'border-[#BB4D4D] bg-[#BB4D4D] text-white';
                    } else {
                      styleClass = 'border-[#E7E1DD] bg-white text-[#6E6761]';
                      badgeClass = 'border-[#E7E1DD] bg-[#F8F7F6] text-[#6E6761]';
                    }
                  }

                  return (
                    <button
                      key={optText}
                      type="button"
                      onClick={() => handleSelectOption(idx)}
                      className={`flex min-h-[44px] items-center justify-between gap-2.5 rounded-xl border px-3.5 py-3 text-left text-xs font-semibold transition sm:text-sm ${styleClass}`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border font-mono text-[11px] font-bold transition ${badgeClass}`}
                        >
                          {optionLetter}
                        </span>
                        <span className="leading-snug">{optText}</span>
                      </span>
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
                  className="min-h-[40px] rounded-full border border-[#E7E1DD] bg-white px-4 py-2 text-xs font-semibold text-[#5E5853] transition hover:text-[#211D1B] disabled:opacity-40"
                >
                  {isZh ? '上一题' : 'Previous'}
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  {answeredCount > 0 && currentIdx < QUIZ_QUESTIONS.length - 1 && (
                    <button
                      type="button"
                      onClick={() => setFinished(true)}
                      className="min-h-[40px] rounded-full border border-[#BB4D4D]/35 bg-[#F9ECEC]/60 px-4 py-2 text-xs font-bold text-[#BB4D4D] transition hover:bg-[#BB4D4D] hover:text-white"
                    >
                      {isZh ? '交卷看成绩与错题本' : 'Finish & Review Score'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#211D1B] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#BB4D4D]"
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
              </div>
            </>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7E1DD] pb-4">
                <div>
                  <div className="font-mono text-xs font-bold uppercase tracking-wider text-[#BB4D4D]">
                    {isZh ? '自测成绩单' : 'QUIZ SCORE SUMMARY'}
                  </div>
                  <div className="mt-1 flex flex-wrap items-baseline gap-2">
                    <span className="font-mono text-4xl font-extrabold text-[#211D1B]">
                      {scorePercent}
                    </span>
                    <span className="text-sm font-medium text-[#6E6761]">
                      {isZh ? '/ 100 分' : '/ 100'}
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#5E5853] sm:ml-2">
                      {isZh
                        ? `（答对 ${correctCount} / ${QUIZ_QUESTIONS.length} 题 · 已作答 ${answeredCount} 题）`
                        : `(${correctCount} / ${QUIZ_QUESTIONS.length} correct · ${answeredCount} answered)`}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {!isFullQuizCompleted && (
                    <button
                      type="button"
                      onClick={() => setFinished(false)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#211D1B] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#BB4D4D]"
                    >
                      <span>{isZh ? '继续作答' : 'Resume Quiz'}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {wrongQuestions.length > 0 && (
                    <button
                      type="button"
                      onClick={handleRetryMissed}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#BB4D4D]/40 bg-[#F9ECEC] px-4 py-2 text-xs font-bold text-[#BB4D4D] transition hover:bg-[#BB4D4D] hover:text-white"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>
                        {isZh
                          ? `只重做错题（${wrongQuestions.length}题）`
                          : `Retry Missed (${wrongQuestions.length})`}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#E7E1DD] bg-white px-4 py-2 text-xs font-semibold text-[#5E5853] hover:text-[#211D1B]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{isZh ? '再测一次' : 'Retake Quiz'}</span>
                  </button>
                </div>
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
                        className="inline-flex min-h-[34px] shrink-0 items-center rounded-full bg-white px-3 py-1 text-[11px] font-bold text-[#BB4D4D] ring-1 ring-[#BB4D4D]/30 hover:bg-[#BB4D4D] hover:text-white"
                      >
                        {TISSUE_MAP[wq.tissueId]?.name[lang]} →
                      </button>
                    </div>
                  ))}
                </div>
              ) : isPerfectFullRun ? (
                <div className="rounded-2xl border border-[#2E8B57]/30 bg-[#EAF6EF] px-4 py-3 text-xs font-semibold text-[#1E6B4B]">
                  {isZh
                    ? androidNative
                      ? '全部答对！你已经掌握这 50 道运动解剖高频必考考点，可直接免费打开或分享《运动解剖速记参考手册》考前再过一遍。'
                      : '全部答对！你已经掌握这 50 道运动解剖高频必考考点，可直接免费导出 A4 速记 PDF 考前再过一遍。'
                    : androidNative
                      ? 'Perfect score across all 50 questions! Open the free Study Reference below for final review.'
                      : 'Perfect score across all 50 questions! Export the free printable A4 Cheat Sheet below for final review.'}
                </div>
              ) : (
                <div className="rounded-2xl border border-[#C99A49]/40 bg-[#FAF8F5] px-4 py-3 text-xs font-semibold text-[#5E5853]">
                  {isZh
                    ? androidNative
                      ? `已完成 ${answeredCount} / ${QUIZ_QUESTIONS.length} 题，当前全部答对（答对 ${correctCount} 题）；可继续作答完整 50 题或查看错题/打开速记参考手册。`
                      : `已完成 ${answeredCount} / ${QUIZ_QUESTIONS.length} 题，当前全部答对（答对 ${correctCount} 题）；可继续作答完整 50 题或查看错题/导出 A4 速记 PDF。`
                    : androidNative
                      ? `Answered ${answeredCount} of ${QUIZ_QUESTIONS.length} (${correctCount} correct). Resume to complete all 50 questions or open the Study Reference.`
                      : `Answered ${answeredCount} of ${QUIZ_QUESTIONS.length} (${correctCount} correct). Resume to complete all 50 questions or export the A4 Cheat Sheet.`}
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
                            ? androidNative
                              ? '您已登录！可直接免费查看/分享《运动解剖速记参考》或拖全站 16 组动图'
                              : '您已登录！可直接免费打印 A4《运动解剖期末速记 PDF》或拖全站 16 组动图'
                            : androidNative
                              ? 'Signed in! Open your free Study Reference or scrub all 16 live rigs'
                              : 'Signed in! Export your free A4 Cheat Sheet or scrub all 16 live rigs'
                          : isZh
                            ? '免费注册（10 秒）→ 秒送 3 天全站 16 组 Pro 动态模型 + 错题复盘'
                            : 'Free 10s Sign Up → Instant 3-Day Pro Trial Across All 16 Rigs'}
                      </div>
                      <p className="mt-0.5 text-xs text-[#5E5853]">
                        {isZh
                          ? androidNative
                            ? '无需绑卡，注册后 13 组 Pro 关节与肌群动图全部可拖；速记参考手册免注册即可直接查看与分享。'
                            : '无需绑卡，注册后 13 组 Pro 关节与肌群动图全部可拖；A4 期末速记 PDF 免注册即可直接打印保存。'
                          : androidNative
                            ? 'No card required — unlock all 13 Pro rigs for 3 days. Study Reference guide is free to open and share directly.'
                            : 'No card required — unlock all 13 Pro rigs for 3 days. Printable A4 study PDF is free to print directly.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={onOpenCheatSheet}
                      className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border border-[#E7E1DD] bg-white px-4 py-2 text-xs font-bold text-[#211D1B] transition hover:border-[#BB4D4D]/40 hover:text-[#BB4D4D]"
                    >
                      <FileText className="h-3.5 w-3.5 text-[#2E8B57]" />
                      <span>
                        {isZh
                          ? androidNative
                            ? '查看 / 分享速记手册'
                            : '免费打印 A4 PDF'
                          : androidNative
                            ? 'Study Reference'
                            : 'Free A4 PDF'}
                      </span>
                    </button>
                    {!user && (
                      <button
                        type="button"
                        onClick={() => openAuthModal('register')}
                        className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full bg-[#BB4D4D] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#A33D3D]"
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
