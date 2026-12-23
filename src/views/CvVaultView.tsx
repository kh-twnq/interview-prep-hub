import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Cpu,
  FileUser,
  HelpCircle,
} from 'lucide-react';
import { CV_STORIES } from '../data';
import type { useProgressStore } from '../data/store';

interface CvVaultViewProps {
  store: ReturnType<typeof useProgressStore>;
}

export const CvVaultView: React.FC<CvVaultViewProps> = ({ store }) => {
  const [companyFilter, setCompanyFilter] = useState<string>('all');
  const [openQa, setOpenQa] = useState<Record<string, boolean>>({});

  const companies = useMemo(() => {
    const set = new Set<string>();
    CV_STORIES.forEach((s) => set.add(s.company));
    return Array.from(set);
  }, []);

  const filtered = useMemo(
    () => CV_STORIES.filter((s) => companyFilter === 'all' || s.company === companyFilter),
    [companyFilter],
  );

  const reviewedCount = store.state.reviewedCvIds.length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Kho Bảo Vệ CV &amp; Kịch Bản STAR 90 Giây</h1>
          <p className="page-subtitle">
            Tech Lead thường dành 40–50% buổi phỏng vấn để đào sâu từng gạch đầu dòng trên CV. Luyện trôi chảy 8 câu chuyện thật của bạn để chuyển mọi câu hỏi về sân nhà.
          </p>
        </div>
        <span className="pill pill-basic" style={{ fontSize: 13, padding: '6px 13px' }}>
          <FileUser size={15} /> Đã luyện trôi chảy: {reviewedCount} / {CV_STORIES.length}
        </span>
      </div>

      {/* Company Filter */}
      <div className="chip-row">
        <button
          className={`chip ${companyFilter === 'all' ? 'active' : ''}`}
          onClick={() => setCompanyFilter('all')}
        >
          Tất cả ({CV_STORIES.length})
        </button>
        {companies.map((c) => (
          <button
            key={c}
            className={`chip ${companyFilter === c ? 'active' : ''}`}
            onClick={() => setCompanyFilter(c)}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Story Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {filtered.map((story) => {
          const reviewed = store.state.reviewedCvIds.includes(story.id);
          return (
            <article
              key={story.id}
              className="card"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 16,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                <div>
                  <div className="chip-row" style={{ marginBottom: 6 }}>
                    <span className="pill pill-primary">{story.company}</span>
                    <span className="pill">{story.period}</span>
                    <span className="pill">{story.role}</span>
                  </div>
                  <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>{story.headline}</h2>
                  <div className="chip-row" style={{ marginTop: 8 }}>
                    {story.tags.map((t) => (
                      <span key={t} className="pill">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                <button
                  className={`btn btn-sm ${reviewed ? 'btn-emerald' : ''}`}
                  onClick={() => store.toggleReviewedCv(story.id)}
                >
                  {reviewed ? <CheckCircle2 size={15} /> : <Circle size={15} />}
                  {reviewed ? 'Đã luyện trôi chảy' : 'Đánh dấu đã luyện'}
                </button>
              </div>

              {/* 2x2 STAR Grid */}
              <div className="grid-2">
                <div className="card" style={{ padding: 14, background: 'var(--surface-2)' }}>
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-subtle)' }}>S — SITUATION (BỐI CẢNH)</div>
                  <div style={{ fontSize: 13.8, marginTop: 5 }}>{story.star.situation}</div>
                </div>
                <div className="card" style={{ padding: 14, background: 'var(--surface-2)' }}>
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-subtle)' }}>T — TASK (NHIỆM VỤ)</div>
                  <div style={{ fontSize: 13.8, marginTop: 5 }}>{story.star.task}</div>
                </div>
                <div className="card" style={{ padding: 14, background: 'var(--surface-2)' }}>
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-subtle)' }}>A — ACTION (CÁCH LÀM CỐT LÕI)</div>
                  <div style={{ fontSize: 13.8, marginTop: 5 }}>{story.star.action}</div>
                </div>
                <div className="card" style={{ padding: 14, background: 'var(--emerald-soft)', borderColor: 'var(--emerald-border)' }}>
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--emerald)' }}>R — RESULT (KẾT QUẢ ĐO ĐƯỢC)</div>
                  <div style={{ fontSize: 13.8, marginTop: 5, fontWeight: 600 }}>{story.star.result}</div>
                </div>
              </div>

              {/* Tech Deep Dive */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 800, color: 'var(--text-subtle)', textTransform: 'uppercase', marginBottom: 6 }}>
                  <Cpu size={14} /> Cơ chế kỹ thuật cần nhắc rõ khi giải thích
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {story.techDeepDive.map((item, idx) => (
                    <li key={idx} style={{ fontSize: 13.5 }}>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Tough Follow-ups Accordion */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 800, color: 'var(--rose)', textTransform: 'uppercase', marginBottom: 8 }}>
                  <HelpCircle size={14} /> Câu hỏi xoáy từ Tech Lead (nhấn từng câu để tự thử sức rồi xem đáp án)
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {story.hardFollowUps.map((qa, qIdx) => {
                    const key = `${story.id}-${qIdx}`;
                    const isOpen = Boolean(openQa[key]);
                    return (
                      <div
                        key={key}
                        style={{
                          border: '1px solid var(--border)',
                          borderRadius: 10,
                          overflow: 'hidden',
                          background: 'var(--surface)',
                        }}
                      >
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => setOpenQa((prev) => ({ ...prev, [key]: !prev[key] }))}
                          style={{
                            width: '100%',
                            padding: '11px 14px',
                            border: 'none',
                            background: isOpen ? 'var(--primary-soft)' : 'var(--surface-2)',
                            color: 'var(--text)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 10,
                            textAlign: 'left',
                            fontWeight: 600,
                            fontSize: 13.8,
                          }}
                        >
                          <span>{qa.question}</span>
                          {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </button>
                        {isOpen && (
                          <div
                            style={{
                              padding: '12px 15px',
                              fontSize: 13.6,
                              borderTop: '1px solid var(--border)',
                              background: 'var(--surface)',
                            }}
                          >
                            {qa.answer}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
