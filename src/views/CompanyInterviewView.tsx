import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  CheckSquare,
  Eye,
  EyeOff,
  Globe,
  MapPin,
  MessageSquare,
  Search,
  ShieldCheck,
  Square,
  XCircle,
} from 'lucide-react';
import { COMPANY_PACKS, LEVEL_META, TIER_META, TRACK_MAP } from '../data';
import { SpringCodeBlock } from '../components/SpringCodeBlock';
import type { CompanyInterviewPack } from '../data/types';
import type { useProgressStore } from '../data/store';
import { getTrackProgress } from '../utils/keyGrader';

interface CompanyInterviewViewProps {
  store: ReturnType<typeof useProgressStore>;
  initialCompanyId?: string;
  onOpenTrack: (trackId: string) => void;
}

type CompanyTab = 'brief' | 'mcq' | 'open';

export const CompanyInterviewView: React.FC<CompanyInterviewViewProps> = ({
  store,
  initialCompanyId,
  onOpenTrack,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(initialCompanyId || null);
  const [tierFilter, setTierFilter] = useState<'all' | CompanyInterviewPack['priorityTier']>('all');
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<CompanyTab>('brief');

  // MCQ state inside company room
  const [mcqIdx, setMcqIdx] = useState(0);
  const [mcqSelected, setMcqSelected] = useState<number[]>([]);
  const [mcqChecked, setMcqChecked] = useState(false);
  const [mcqResults, setMcqResults] = useState<Record<string, boolean>>({});
  const [mcqFinished, setMcqFinished] = useState(false);

  // Open-ended reveal & notes state
  const [revealedOpen, setRevealedOpen] = useState<Record<string, boolean>>({});
  const [draftAnswers, setDraftAnswers] = useState<Record<string, string>>({});

  useEffect(() => {
    if (initialCompanyId && COMPANY_PACKS.some((c) => c.id === initialCompanyId)) {
      setSelectedId(initialCompanyId);
      setActiveTab('brief');
      resetMcq();
    }
  }, [initialCompanyId]);

  const resetMcq = () => {
    setMcqIdx(0);
    setMcqSelected([]);
    setMcqChecked(false);
    setMcqResults({});
    setMcqFinished(false);
  };

  const selectedCompany = useMemo(
    () => COMPANY_PACKS.find((c) => c.id === selectedId) || null,
    [selectedId],
  );

  const filteredCompanies = useMemo(() => {
    const q = search.trim().toLowerCase();
    return COMPANY_PACKS.filter((c) => {
      if (tierFilter !== 'all' && c.priorityTier !== tierFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.role.toLowerCase().includes(q) ||
        c.stackTags.some((s) => s.toLowerCase().includes(q)) ||
        c.jdSummary.toLowerCase().includes(q)
      );
    });
  }, [tierFilter, search]);

  // COMPANY MOCK INTERVIEW ROOM
  if (selectedCompany) {
    const tier = TIER_META[selectedCompany.priorityTier];
    const bestMcq = store.state.companyBestMcq[selectedCompany.id];
    const checkedKeys = store.state.companyCheckedOpen[selectedCompany.id] || [];
    const totalCheckItems = selectedCompany.openQuestions.reduce(
      (acc, q) => acc + q.checklist.length,
      0,
    );

    const currentMcq = selectedCompany.mcqs[mcqIdx];
    const isMulti =
      currentMcq && (currentMcq.multiSelect || currentMcq.correctIndices.length > 1);

    const handleToggleOpt = (optIdx: number) => {
      if (mcqChecked || !currentMcq) return;
      if (!isMulti) {
        setMcqSelected([optIdx]);
        return;
      }
      setMcqSelected((prev) =>
        prev.includes(optIdx) ? prev.filter((x) => x !== optIdx) : [...prev, optIdx],
      );
    };

    const handleCheckMcq = () => {
      if (!currentMcq || mcqSelected.length === 0) return;
      const a = [...mcqSelected].sort((x, y) => x - y);
      const b = [...currentMcq.correctIndices].sort((x, y) => x - y);
      const ok = a.length === b.length && a.every((v, i) => v === b[i]);
      const nextResults = { ...mcqResults, [currentMcq.id]: ok };
      setMcqResults(nextResults);
      setMcqChecked(true);
    };

    const handleNextMcq = () => {
      if (mcqIdx + 1 >= selectedCompany.mcqs.length) {
        const score = Object.values(mcqResults).filter(Boolean).length;
        store.recordCompanyMcq(selectedCompany.id, score, selectedCompany.mcqs.length);
        setMcqFinished(true);
      } else {
        setMcqIdx((i) => i + 1);
        setMcqSelected([]);
        setMcqChecked(false);
      }
    };

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <button
            className="btn btn-sm"
            onClick={() => {
              setSelectedId(null);
              resetMcq();
            }}
          >
            <ArrowLeft size={15} /> Danh sách 10 công ty
          </button>
          <div className="chip-row">
            <span className={`pill ${tier.pillClass}`}>{tier.label}</span>
            <span className="pill pill-primary">Độ khớp profile: {selectedCompany.fitScore}%</span>
          </div>
        </div>

        {/* Company Header Banner */}
        <div className="card" style={{ background: 'var(--surface-2)' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 16 }}>
            <div style={{ flex: 1, minWidth: 260 }}>
              <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700 }}>{selectedCompany.name}</h1>
              <div style={{ fontSize: 14.5, fontWeight: 600, color: 'var(--text-muted)', marginTop: 3 }}>
                {selectedCompany.role}
              </div>
              <div className="chip-row" style={{ marginTop: 10 }}>
                <span className="pill">
                  <MapPin size={12} /> {selectedCompany.location}
                </span>
                <span className="pill">
                  <Globe size={12} /> Ngôn ngữ PV: {selectedCompany.interviewLanguage}
                </span>
                <span className="pill">DSA: {selectedCompany.dsaWeight}</span>
              </div>
              <div className="chip-row" style={{ marginTop: 8 }}>
                {selectedCompany.stackTags.map((s) => (
                  <span key={s} className="pill pill-primary">
                    {s}
                  </span>
                ))}
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                gap: 6,
                padding: '12px 16px',
                borderRadius: 12,
                background: 'var(--surface-2)',
                border: '1px solid var(--border)',
                minWidth: 210,
              }}
            >
              <div style={{ fontSize: 12.5, fontWeight: 700 }}>
                Vòng 1 (Test JD):{' '}
                <strong style={{ color: 'var(--emerald)' }}>
                  {bestMcq ? `${bestMcq.score}/${bestMcq.total} điểm cao nhất` : 'Chưa làm'}
                </strong>
              </div>
              <div style={{ fontSize: 12.5, fontWeight: 700 }}>
                Vòng 2 (Tự chấm rubric):{' '}
                <strong style={{ color: 'var(--primary)' }}>
                  {checkedKeys.length}/{totalCheckItems} tiêu chí
                </strong>
              </div>
            </div>
          </div>
        </div>

        {/* 3 Mode Tabs */}
        <div className="chip-row" style={{ borderBottom: '1px solid var(--border)', paddingBottom: 12 }}>
          <button
            className={`btn btn-sm ${activeTab === 'brief' ? 'btn-primary' : ''}`}
            onClick={() => setActiveTab('brief')}
          >
            <Briefcase size={15} /> Hồ sơ JD &amp; Chiến thuật
          </button>
          <button
            className={`btn btn-sm ${activeTab === 'mcq' ? 'btn-primary' : ''}`}
            onClick={() => setActiveTab('mcq')}
          >
            <ShieldCheck size={15} /> Vòng 1: Test Trắc Nghiệm JD ({selectedCompany.mcqs.length} câu)
          </button>
          <button
            className={`btn btn-sm ${activeTab === 'open' ? 'btn-primary' : ''}`}
            onClick={() => setActiveTab('open')}
          >
            <MessageSquare size={15} /> Vòng 2: Hỏi Xoáy Đáp Xoay ({selectedCompany.openQuestions.length} câu sâu)
          </button>
        </div>

        {/* TAB 1: BRIEF */}
        {activeTab === 'brief' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card">
              <h3 style={{ margin: '0 0 6px', fontSize: 16.5, fontWeight: 800 }}>
                Bài toán &amp; Yêu cầu đặc thù theo JD
              </h3>
              <p style={{ margin: 0, fontSize: 14, color: 'var(--text)' }}>{selectedCompany.jdSummary}</p>
            </div>

            <div className="grid-2">
              <div className="tip-box" style={{ marginTop: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--emerald)', marginBottom: 8 }}>
                  Lợi thế khớp JD của Ngô Hoàng Khắc Tường
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {selectedCompany.whyYouFit.map((item, i) => (
                    <li key={i} style={{ fontSize: 13.5 }}>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="trap-box" style={{ marginTop: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--rose)', marginBottom: 8 }}>
                  Điểm dễ bị hỏi xoáy cần chuẩn bị phòng thủ
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {selectedCompany.watchOuts.map((item, i) => (
                    <li key={i} style={{ fontSize: 13.5 }}>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="card">
              <h3 style={{ margin: '0 0 10px', fontSize: 15.5, fontWeight: 800 }}>
                Chủ đề kiến thức trọng tâm cần ôn kỹ trước buổi phỏng vấn này
              </h3>
              <div className="chip-row">
                {selectedCompany.focusTracks.map((tid) => {
                  const t = TRACK_MAP[tid];
                  if (!t) return null;
                  const prog = getTrackProgress(t, store.state);
                  return (
                    <button
                      key={tid}
                      className="btn btn-sm"
                      onClick={() => onOpenTrack(tid)}
                    >
                      <BookOpen size={14} /> Chặng {t.order}: {t.shortTitle} ({prog.passedCount}/{prog.total} bài
                      {prog.quizPassed ? ' · Pass ✓' : ''}) →
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: COMPANY MCQ ROUND */}
        {activeTab === 'mcq' && (
          <div style={{ maxWidth: 860 }}>
            {mcqFinished ? (
              <div className="card" style={{ textAlign: 'center', padding: 30 }}>
                <CheckCircle2 size={42} color="var(--emerald)" aria-hidden="true" />
                <h2 style={{ margin: '10px 0 4px' }}>Hoàn thành Vòng 1 — {selectedCompany.name}</h2>
                <div className="tabular" style={{ fontSize: 38, fontWeight: 700, color: 'var(--primary)' }}>
                  {Object.values(mcqResults).filter(Boolean).length} / {selectedCompany.mcqs.length}
                </div>
                <p style={{ color: 'var(--text-muted)' }}>
                  Điểm cao nhất đã được lưu. Chuyển sang Vòng 2 để luyện trả lời câu hỏi sâu từ Tech Lead.
                </p>
                <div className="chip-row" style={{ justifyContent: 'center', marginTop: 14 }}>
                  <button className="btn" onClick={resetMcq}>
                    Làm lại Vòng 1
                  </button>
                  <button className="btn btn-primary" onClick={() => setActiveTab('open')}>
                    Vào Vòng 2: Hỏi Xoáy Đáp Xoay <ArrowRight size={15} />
                  </button>
                </div>
              </div>
            ) : (
              currentMcq && (
                <div className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 15 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div className="chip-row">
                      <span className="pill pill-primary">
                        Câu {mcqIdx + 1} / {selectedCompany.mcqs.length}
                      </span>
                      <span className={`pill ${LEVEL_META[currentMcq.level].pillClass}`}>
                        {LEVEL_META[currentMcq.level].label}
                      </span>
                      {isMulti && (
                        <span className="pill">Chọn {currentMcq.correctIndices.length} đáp án</span>
                      )}
                    </div>
                  </div>

                  <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, lineHeight: 1.4 }}>
                    {currentMcq.question}
                  </h3>

                  {currentMcq.code && (
                    <SpringCodeBlock code={currentMcq.code} lang="java" label="Đoạn mã đề bài" compact />
                  )}

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                    {currentMcq.options.map((opt, idx) => {
                      const isSel = mcqSelected.includes(idx);
                      const isOk = currentMcq.correctIndices.includes(idx);
                      let cls = 'quiz-opt';
                      if (mcqChecked) {
                        if (isOk) cls += ' correct';
                        else if (isSel && !isOk) cls += ' wrong';
                      } else if (isSel) {
                        cls += ' selected';
                      }
                      return (
                        <button
                          key={idx}
                          className={cls}
                          disabled={mcqChecked}
                          onClick={() => handleToggleOpt(idx)}
                        >
                          <span className="opt-letter">{String.fromCharCode(65 + idx)}</span>
                          <span style={{ flex: 1 }}>{opt}</span>
                          {mcqChecked && isOk && <CheckCircle2 size={18} color="var(--emerald)" aria-hidden="true" />}
                          {mcqChecked && isSel && !isOk && <XCircle size={18} color="var(--rose)" aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>

                  {mcqChecked && (
                    <div role="status" aria-live="polite" className={mcqResults[currentMcq.id] ? 'tip-box' : 'trap-box'}>
                      <div style={{ fontWeight: 800, marginBottom: 4 }}>
                        {mcqResults[currentMcq.id] ? 'Chính xác!' : 'Chưa đúng — xem phân tích:'}
                      </div>
                      <div style={{ fontSize: 13.8 }}>{currentMcq.explanation}</div>
                      {currentMcq.trapNote && (
                        <div style={{ fontSize: 13, marginTop: 6, color: 'var(--rose)' }}>
                          <AlertTriangle size={14} style={{ verticalAlign: '-2px', marginRight: 5 }} />
                          {currentMcq.trapNote}
                        </div>
                      )}
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    {!mcqChecked ? (
                      <button
                        className="btn btn-primary"
                        disabled={mcqSelected.length === 0}
                        onClick={handleCheckMcq}
                      >
                        Kiểm tra đáp án
                      </button>
                    ) : (
                      <button className="btn btn-emerald" onClick={handleNextMcq}>
                        {mcqIdx + 1 >= selectedCompany.mcqs.length ? 'Hoàn thành Vòng 1' : 'Câu tiếp theo'}{' '}
                        <ArrowRight size={15} />
                      </button>
                    )}
                  </div>
                </div>
              )
            )}
          </div>
        )}

        {/* TAB 3: OPEN-ENDED DEEP DIVE */}
        {activeTab === 'open' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {selectedCompany.openQuestions.map((oq, qIdx) => {
              const isRevealed = Boolean(revealedOpen[oq.id]);
              return (
                <div key={oq.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
                    <div>
                      <div className="chip-row" style={{ marginBottom: 6 }}>
                        <span className="pill pill-primary">Câu hỏi sâu #{qIdx + 1}</span>
                        <span className={`pill ${LEVEL_META[oq.level].pillClass}`}>
                          {LEVEL_META[oq.level].label}
                        </span>
                      </div>
                      <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>{oq.title}</h3>
                    </div>
                    <button
                      className={`btn btn-sm ${isRevealed ? '' : 'btn-primary'}`}
                      onClick={() =>
                        setRevealedOpen((prev) => ({ ...prev, [oq.id]: !prev[oq.id] }))
                      }
                    >
                      {isRevealed ? <EyeOff size={15} /> : <Eye size={15} />}
                      {isRevealed ? 'Ẩn đáp án mẫu' : 'Xem đáp án chuẩn 4 bước'}
                    </button>
                  </div>

                  <div
                    style={{
                      padding: '13px 16px',
                      borderRadius: 11,
                      background: 'var(--surface-2)',
                      border: '1px solid var(--border)',
                      fontSize: 14.5,
                      fontWeight: 600,
                    }}
                  >
                    {oq.prompt}
                  </div>

                  <div>
                    <div style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--amber)', marginBottom: 6 }}>
                      Các câu hỏi xoáy tiếp theo (Tech Lead sẽ đào sâu):
                    </div>
                    <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {oq.followUps.map((f, i) => (
                        <li key={i} style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <label
                      htmlFor={`open-draft-${oq.id}`}
                      style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-subtle)', marginBottom: 5 }}
                    >
                      Nháp dàn ý trả lời của bạn trước khi đối chiếu:
                    </label>
                    <textarea
                      id={`open-draft-${oq.id}`}
                      name={`open-draft-${oq.id}`}
                      rows={3}
                      value={draftAnswers[oq.id] || ''}
                      onChange={(e) =>
                        setDraftAnswers((prev) => ({ ...prev, [oq.id]: e.target.value }))
                      }
                      placeholder="Gạch đầu dòng nhanh: 1. Bản chất -> 2. Cơ chế -> 3. Trade-off -> 4. Neo vào dự án Quapp / AstaVet..."
                      style={{
                        width: '100%',
                        borderRadius: 10,
                        border: '1px solid var(--border)',
                        background: 'var(--surface)',
                        color: 'var(--text)',
                        padding: '10px 13px',
                        fontFamily: 'inherit',
                        fontSize: 13.5,
                        resize: 'vertical',
                      }}
                    />
                  </div>

                  {isRevealed && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <div className="grid-2">
                        <div className="card" style={{ padding: 14, background: 'var(--surface-2)' }}>
                          <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-subtle)' }}>1. BẢN CHẤT</div>
                          <div style={{ fontSize: 13.8, marginTop: 4 }}>{oq.modelAnswer.essence}</div>
                        </div>
                        <div className="card" style={{ padding: 14, background: 'var(--surface-2)' }}>
                          <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-subtle)' }}>2. CƠ CHẾ BÊN TRONG</div>
                          <div style={{ fontSize: 13.8, marginTop: 4 }}>{oq.modelAnswer.mechanism}</div>
                        </div>
                        <div className="card" style={{ padding: 14, background: 'var(--surface-2)' }}>
                          <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-subtle)' }}>3. TRADE-OFF &amp; RỦI RO</div>
                          <div style={{ fontSize: 13.8, marginTop: 4 }}>{oq.modelAnswer.tradeoff}</div>
                        </div>
                        <div className="card" style={{ padding: 14, background: 'var(--emerald-soft)', borderColor: 'var(--emerald-border)' }}>
                          <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--emerald)' }}>4. NEO VÀO DỰ ÁN CV TƯỜNG</div>
                          <div style={{ fontSize: 13.8, marginTop: 4 }}>{oq.modelAnswer.cvAnchor}</div>
                        </div>
                      </div>

                      <div style={{ padding: '12px 15px', borderRadius: 10, border: '1px solid var(--border)' }}>
                        <div style={{ fontSize: 12.5, fontWeight: 800, marginBottom: 8 }}>
                          Rubric tự chấm (tích chọn những ý bạn đã nói trúng):
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                          {oq.checklist.map((item, cIdx) => {
                            const key = `${oq.id}:${cIdx}`;
                            const checked = checkedKeys.includes(key);
                            return (
                              <button
                                key={key}
                                onClick={() => store.toggleCompanyOpenCheck(selectedCompany.id, key)}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 9,
                                  background: 'transparent',
                                  border: 'none',
                                  textAlign: 'left',
                                  color: checked ? 'var(--emerald)' : 'var(--text)',
                                  fontWeight: checked ? 700 : 500,
                                  fontSize: 13.5,
                                  padding: '2px 0',
                                }}
                              >
                                {checked ? <CheckSquare size={17} /> : <Square size={17} />}
                                <span>{item}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // COMPANY DIRECTORY
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Phỏng Vấn Mô Phỏng Theo Từng Công Ty ({COMPANY_PACKS.length} JD)</h1>
          <p className="page-subtitle">
            Thiết kế riêng theo 10 công ty mục tiêu trong danh sách ứng tuyển của Tường — gồm Hồ sơ JD, Vòng 1 Test trắc nghiệm &amp; Vòng 2 Hỏi xoáy Tech Lead
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
        <div className="chip-row">
          {(['all', 'tier1', 'tier2', 'stretch'] as const).map((t) => (
            <button
              key={t}
              className={`chip ${tierFilter === t ? 'active' : ''}`}
              onClick={() => setTierFilter(t)}
            >
              {t === 'all' ? `Tất cả (${COMPANY_PACKS.length})` : TIER_META[t].label}
            </button>
          ))}
        </div>

        <div style={{ position: 'relative', flex: '0 1 300px', width: '100%' }}>
          <Search
            size={16}
            aria-hidden="true"
            style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-subtle)' }}
          />
          <input
            id="company-search"
            name="company-search"
            type="search"
            aria-label="Tìm công ty, vị trí hoặc công nghệ"
            className="search-input"
            placeholder="Tìm công ty, vị trí hoặc stack..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="grid-2">
        {filteredCompanies.map((comp) => {
          const tier = TIER_META[comp.priorityTier];
          const best = store.state.companyBestMcq[comp.id];
          const checkedCount = (store.state.companyCheckedOpen[comp.id] || []).length;
          const totalChecks = comp.openQuestions.reduce((acc, q) => acc + q.checklist.length, 0);

          return (
            <button
              key={comp.id}
              type="button"
              className="card card-hover card-btn"
              style={{ gap: 12 }}
              onClick={() => {
                setSelectedId(comp.id);
                setActiveTab('brief');
                resetMcq();
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, width: '100%' }}>
                <div>
                  <div style={{ fontSize: 17, fontWeight: 700 }}>{comp.name}</div>
                  <div style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--text-muted)' }}>{comp.role}</div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 5 }}>
                  <span className={`pill ${tier.pillClass}`}>{tier.shortLabel}</span>
                  <span className="pill pill-primary tabular">{comp.fitScore}% Fit</span>
                </div>
              </div>

              <p style={{ margin: 0, fontSize: 13.3, color: 'var(--text-muted)' }}>{comp.jdSummary}</p>

              <div className="chip-row">
                <span className="pill">
                  <Globe size={12} aria-hidden="true" /> {comp.interviewLanguage}
                </span>
                <span className="pill">DSA: {comp.dsaWeight}</span>
              </div>

              <div className="chip-row">
                {comp.stackTags.slice(0, 5).map((s) => (
                  <span key={s} className="pill">
                    {s}
                  </span>
                ))}
              </div>

              <div
                className="tabular"
                style={{
                  marginTop: 'auto',
                  paddingTop: 12,
                  borderTop: '1px solid var(--border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: 12.5,
                  width: '100%',
                }}
              >
                <div style={{ color: 'var(--text-subtle)' }}>
                  Test JD: <strong>{best ? `${best.score}/${best.total}` : 'Chưa làm'}</strong> · Rubric:{' '}
                  <strong>
                    {checkedCount}/{totalChecks}
                  </strong>
                </div>
                <span style={{ color: 'var(--primary)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  Vào luyện <ArrowRight size={14} aria-hidden="true" />
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
