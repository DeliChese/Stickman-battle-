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

interface PostMatchSummaryChartProps {
  summary?: MatchSummarySnapshot | null;
  heroName?: string;
}

const fmt = (val: number): string => Math.round(val).toLocaleString('vi-VN');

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
  if (!active || !payload?.length || !payload[0]?.payload) return null;
  const item = payload[0].payload;
  return (
    <div className="pm-tooltip">
      <div className="pm-tooltip-title">
        <span className="pm-swatch" style={{ background: item.color }} />
        <span>{item.label}</span>
      </div>
      <div className="pm-tooltip-row">
        <span>DPS kỹ năng</span>
        <strong>{fmt(item.dps)}/s</strong>
      </div>
      <div className="pm-tooltip-row">
        <span>Tổng sát thương</span>
        <strong>{fmt(item.damage)}</strong>
      </div>
      <div className="pm-tooltip-row">
        <span>Tỉ trọng</span>
        <strong>{item.sharePct.toFixed(1)}%</strong>
      </div>
      <div className="pm-tooltip-row">
        <span>Số lần trúng</span>
        <strong>{fmt(item.hits)}</strong>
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
  if (!active || !payload?.length) return null;
  return (
    <div className="pm-tooltip">
      <div className="pm-tooltip-title">Mốc thời gian {label}</div>
      {payload.map((entry) => (
        <div key={String(entry.dataKey)} className="pm-tooltip-row">
          <span className="pm-tooltip-key">
            <span className="pm-swatch" style={{ background: entry.color ?? '#94a3b8' }} />
            {entry.name}
          </span>
          <strong>{fmt(Number(entry.value ?? 0))}</strong>
        </div>
      ))}
    </div>
  );
};

export const PostMatchSummaryChart: React.FC<PostMatchSummaryChartProps> = ({
  summary,
  heroName,
}) => {
  if (!summary) return null;

  const hasData = summary.totalDamageDealt > 0 || summary.healingReceived > 0;
  const activeSkills = summary.skillBreakdown.filter((item) => item.damage > 0);
  const chartSkills = activeSkills.length > 0 ? activeSkills : summary.skillBreakdown.slice(0, 3);
  const topSkill = activeSkills[0] ?? null;

  return (
    <section
      className="pm-summary"
      aria-label="Thống kê sát thương, DPS theo kỹ năng và hồi phục sau trận"
    >
      <div className="pm-summary-head">
        <div>
          <h3 className="pm-summary-title font-display">
            THỐNG KÊ CHIẾN ĐẤU
            {summary.partyDamage ? (
              <span className="pm-summary-hero">
                {summary.partyDamage.map(member => ` · ${member.name} ${fmt(member.damage)}`)}
              </span>
            ) : heroName ? <span className="pm-summary-hero"> · {heroName.toUpperCase()}</span> : null}
          </h3>
        </div>
        <div className="pm-summary-meta">
          {topSkill ? `Nguồn chính: ${topSkill.label} (${topSkill.sharePct.toFixed(0)}%)` : 'Chưa phát sinh sát thương'}
        </div>
      </div>

      <div className="pm-kpi-strip">
        <div className="pm-kpi">
          <span className="pm-kpi-label">Tổng sát thương</span>
          <strong className="pm-kpi-value pm-kpi-amber">{fmt(summary.totalDamageDealt)}</strong>
        </div>
        <div className="pm-kpi">
          <span className="pm-kpi-label">DPS trung bình</span>
          <strong className="pm-kpi-value pm-kpi-sky">{fmt(summary.overallDps)}/s</strong>
        </div>
        <div className="pm-kpi">
          <span className="pm-kpi-label">Hồi phục nhận</span>
          <strong className="pm-kpi-value pm-kpi-emerald">{fmt(summary.healingReceived)}</strong>
        </div>
        <div className="pm-kpi">
          <span className="pm-kpi-label">Thời lượng</span>
          <strong className="pm-kpi-value">{formatMatchDuration(summary.durationSec)}</strong>
        </div>
      </div>

      {!hasData ? (
        <div className="pm-empty">
          Trận đấu kết thúc trước khi ghi nhận sát thương hoặc hồi phục.
        </div>
      ) : (
        <div className="pm-charts-grid">
          <div className="pm-chart-panel">
            <div className="pm-chart-head">
              <span className="pm-chart-title">DPS theo kỹ năng</span>
              <span className="pm-chart-sub">Đỉnh 1 đòn: {fmt(summary.peakBurstDamage)}</span>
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
                    {fmt(entry.dps)}/s · {entry.sharePct.toFixed(0)}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pm-chart-panel pm-chart-panel--divider">
            <div className="pm-chart-head">
              <span className="pm-chart-title">Diễn biến sát thương & hồi phục</span>
              <span className="pm-chart-sub">Tích lũy theo thời gian</span>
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
                    name="Tổng sát thương"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    fill="url(#pmDamageGrad)"
                    isAnimationActive={false}
                  />
                  <Area
                    type="monotone"
                    dataKey="healingTotal"
                    name="Hồi phục nhận"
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
                <span className="pm-legend-label">Sát thương gây ra</span>
                <span className="pm-legend-val">{fmt(summary.totalDamageDealt)}</span>
              </span>
              <span className="pm-legend-item">
                <span className="pm-swatch" style={{ background: '#34d399' }} />
                <span className="pm-legend-label">Hồi phục nhận</span>
                <span className="pm-legend-val">{fmt(summary.healingReceived)}</span>
              </span>
              {summary.damageTaken > 0 ? (
                <span className="pm-legend-item">
                  <span className="pm-swatch" style={{ background: '#94a3b8' }} />
                  <span className="pm-legend-label">Sát thương chịu</span>
                  <span className="pm-legend-val">{fmt(summary.damageTaken)}</span>
                </span>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
