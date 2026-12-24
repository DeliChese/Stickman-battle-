import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  formatMatchDuration,
  type MatchSummarySnapshot,
  type SkillDamageBreakdownItem,
} from '../game/features/matchSummary';
import { useI18n } from '../i18n/I18nProvider';

interface PostMatchSummaryChartProps {
  summary?: MatchSummarySnapshot | null;
  heroName?: string;
}

const fmt = (val: number, locale: 'vi' | 'en' = 'vi'): string =>
  Math.round(val).toLocaleString(locale === 'en' ? 'en-US' : 'vi-VN');

const fmtCompact = (val: number): string => {
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 10_000) return `${(val / 1_000).toFixed(0)}k`;
  if (val >= 1_000) return `${(val / 1_000).toFixed(1)}k`;
  return String(Math.round(val));
};

interface SkillTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: SkillDamageBreakdownItem }>;
}

const SkillDpsTooltip: React.FC<SkillTooltipProps> = ({ active, payload }) => {
  const { locale, tx } = useI18n();
  if (!active || !payload?.length || !payload[0]?.payload) return null;
  const item = payload[0].payload;
  const isEn = locale === 'en';
  return (
    <div className="pm-tooltip">
      <div className="pm-tooltip-title">
        <span className="pm-swatch" style={{ background: item.color }} />
        <span>{tx(item.label)}</span>
      </div>
      <div className="pm-tooltip-row">
        <span>{isEn ? 'Skill DPS' : 'DPS kỹ năng'}</span>
        <strong>{fmt(item.dps, locale)}/s</strong>
      </div>
      <div className="pm-tooltip-row">
        <span>{isEn ? 'Total Damage' : 'Tổng sát thương'}</span>
        <strong>{fmt(item.damage, locale)}</strong>
      </div>
      <div className="pm-tooltip-row">
        <span>{isEn ? 'Share' : 'Tỉ trọng'}</span>
        <strong>{item.sharePct.toFixed(1)}%</strong>
      </div>
      <div className="pm-tooltip-row">
        <span>{isEn ? 'Hits' : 'Số lần trúng'}</span>
        <strong>{fmt(item.hits, locale)}</strong>
      </div>
    </div>
  );
};

interface TimelineTooltipProps {
  active?: boolean;
  label?: string;
  payload?: Array<{
    dataKey?: string;
    value?: number;
    color?: string;
    name?: string;
  }>;
}

const TimelineTooltip: React.FC<TimelineTooltipProps> = ({ active, label, payload }) => {
  const { locale, tx } = useI18n();
  if (!active || !payload?.length) return null;
  const isEn = locale === 'en';
  return (
    <div className="pm-tooltip">
      <div className="pm-tooltip-title">{isEn ? `Timestamp ${label}` : `Mốc thời gian ${label}`}</div>
      {payload.map((entry) => (
        <div key={String(entry.dataKey)} className="pm-tooltip-row">
          <span className="pm-tooltip-key">
            <span className="pm-swatch" style={{ background: entry.color ?? '#94a3b8' }} />
            {tx(String(entry.name ?? ''))}
          </span>
          <strong>{fmt(Number(entry.value ?? 0), locale)}</strong>
        </div>
      ))}
    </div>
  );
};

export const PostMatchSummaryChart: React.FC<PostMatchSummaryChartProps> = ({
  summary,
  heroName,
}) => {
  const { locale, tx } = useI18n();
  if (!summary) return null;

  const isEn = locale === 'en';
  const hasData = summary.totalDamageDealt > 0 || summary.healingReceived > 0;
  const activeSkills = summary.skillBreakdown.filter((item) => item.damage > 0);
  const chartSkills = (activeSkills.length > 0 ? activeSkills : summary.skillBreakdown.slice(0, 3)).map((item) => ({
    ...item,
    label: tx(item.label),
  }));
  const topSkill = activeSkills[0] ?? null;

  return (
    <section
      className="pm-summary"
      aria-label={
        isEn
          ? 'Post-match damage, skill DPS, and healing statistics'
          : 'Thống kê sát thương, DPS theo kỹ năng và hồi phục sau trận'
      }
    >
      <div className="pm-summary-head">
        <div>
          <h3 className="pm-summary-title font-display">
            {isEn ? 'COMBAT STATISTICS' : 'THỐNG KÊ CHIẾN ĐẤU'}
            {summary.partyDamage ? (
              <span className="pm-summary-hero">
                {summary.partyDamage.map((member) => ` · ${member.name} ${fmt(member.damage, locale)}`)}
              </span>
            ) : heroName ? (
              <span className="pm-summary-hero"> · {heroName.toUpperCase()}</span>
            ) : null}
          </h3>
        </div>
        <div className="pm-summary-meta">
          {topSkill
            ? isEn
              ? `Top source: ${tx(topSkill.label)} (${topSkill.sharePct.toFixed(0)}%)`
              : `Nguồn chính: ${topSkill.label} (${topSkill.sharePct.toFixed(0)}%)`
            : isEn
            ? 'No damage recorded'
            : 'Chưa phát sinh sát thương'}
        </div>
      </div>

      <div className="pm-kpi-strip">
        <div className="pm-kpi">
          <span className="pm-kpi-label">{isEn ? 'Total Damage' : 'Tổng sát thương'}</span>
          <strong className="pm-kpi-value pm-kpi-amber">{fmt(summary.totalDamageDealt, locale)}</strong>
        </div>
        <div className="pm-kpi">
          <span className="pm-kpi-label">{isEn ? 'Average DPS' : 'DPS trung bình'}</span>
          <strong className="pm-kpi-value pm-kpi-sky">{fmt(summary.overallDps, locale)}/s</strong>
        </div>
        <div className="pm-kpi">
          <span className="pm-kpi-label">{isEn ? 'Healing Received' : 'Hồi phục nhận'}</span>
          <strong className="pm-kpi-value pm-kpi-emerald">{fmt(summary.healingReceived, locale)}</strong>
        </div>
        <div className="pm-kpi">
          <span className="pm-kpi-label">{isEn ? 'Duration' : 'Thời lượng'}</span>
          <strong className="pm-kpi-value">{formatMatchDuration(summary.durationSec)}</strong>
        </div>
      </div>

      {!hasData ? (
        <div className="pm-empty">
          {isEn
            ? 'The match ended before any damage or healing was recorded.'
            : 'Trận đấu kết thúc trước khi ghi nhận sát thương hoặc hồi phục.'}
        </div>
      ) : (
        <div className="pm-charts-grid">
          <div className="pm-chart-panel">
            <div className="pm-chart-head">
              <span className="pm-chart-title">{isEn ? 'DPS by Skill' : 'DPS theo kỹ năng'}</span>
              <span className="pm-chart-sub">
                {isEn
                  ? `Peak single hit: ${fmt(summary.peakBurstDamage, locale)}`
                  : `Đỉnh 1 đòn: ${fmt(summary.peakBurstDamage, locale)}`}
              </span>
            </div>
            <div className="pm-chart-box">
              <ResponsiveContainer width="100%" height={156}>
                <BarChart
                  data={chartSkills}
                  layout="vertical"
                  margin={{ top: 4, right: 18, left: 4, bottom: 2 }}
                  barCategoryGap="26%"
                >
                  <CartesianGrid stroke="rgba(148,163,184,0.12)" horizontal={false} />
                  <XAxis
                    type="number"
                    tickFormatter={fmtCompact}
                    stroke="#64748b"
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    axisLine={{ stroke: 'rgba(148,163,184,0.2)' }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={132}
                    stroke="#64748b"
                    tick={{ fill: '#e2e8f0', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(148,163,184,0.08)' }}
                    content={<SkillDpsTooltip />}
                  />
                  <Bar dataKey="dps" name="DPS" radius={[0, 6, 6, 0]} maxBarSize={22} isAnimationActive={false}>
                    {chartSkills.map((entry) => (
                      <Cell key={entry.key} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="pm-skill-legend">
              {chartSkills.map((entry) => (
                <div key={entry.key} className="pm-legend-item">
                  <span className="pm-swatch" style={{ background: entry.color }} />
                  <span className="pm-legend-label">{entry.label}</span>
                  <span className="pm-legend-val">
                    {fmt(entry.dps, locale)}/s · {entry.sharePct.toFixed(0)}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pm-chart-panel pm-chart-panel--divider">
            <div className="pm-chart-head">
              <span className="pm-chart-title">
                {isEn ? 'Damage & Healing Timeline' : 'Diễn biến sát thương & hồi phục'}
              </span>
              <span className="pm-chart-sub">{isEn ? 'Cumulative over time' : 'Tích lũy theo thời gian'}</span>
            </div>
            <div className="pm-chart-box">
              <ResponsiveContainer width="100%" height={156}>
                <AreaChart
                  data={summary.timeline}
                  margin={{ top: 8, right: 20, left: 2, bottom: 2 }}
                >
                  <defs>
                    <linearGradient id="pmDamageGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.34} />
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="pmHealGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#34d399" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#34d399" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(148,163,184,0.12)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    stroke="#64748b"
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    axisLine={{ stroke: 'rgba(148,163,184,0.2)' }}
                    tickLine={false}
                    minTickGap={18}
                  />
                  <YAxis
                    tickFormatter={fmtCompact}
                    stroke="#64748b"
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={46}
                  />
                  <Tooltip content={<TimelineTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="damageTotal"
                    name={isEn ? 'Total Damage' : 'Tổng sát thương'}
                    stroke="#f59e0b"
                    strokeWidth={2}
                    fill="url(#pmDamageGrad)"
                    isAnimationActive={false}
                  />
                  <Area
                    type="monotone"
                    dataKey="healingTotal"
                    name={isEn ? 'Healing Received' : 'Hồi phục nhận'}
                    stroke="#34d399"
                    strokeWidth={2}
                    fill="url(#pmHealGrad)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="pm-area-legend">
              <span className="pm-legend-item">
                <span className="pm-swatch" style={{ background: '#f59e0b' }} />
                <span className="pm-legend-label">{isEn ? 'Damage Dealt' : 'Sát thương gây ra'}</span>
                <span className="pm-legend-val">{fmt(summary.totalDamageDealt, locale)}</span>
              </span>
              <span className="pm-legend-item">
                <span className="pm-swatch" style={{ background: '#34d399' }} />
                <span className="pm-legend-label">{isEn ? 'Healing Received' : 'Hồi phục nhận'}</span>
                <span className="pm-legend-val">{fmt(summary.healingReceived, locale)}</span>
              </span>
              {summary.damageTaken > 0 ? (
                <span className="pm-legend-item">
                  <span className="pm-swatch" style={{ background: '#94a3b8' }} />
                  <span className="pm-legend-label">{isEn ? 'Damage Taken' : 'Sát thương chịu'}</span>
                  <span className="pm-legend-val">{fmt(summary.damageTaken, locale)}</span>
                </span>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
