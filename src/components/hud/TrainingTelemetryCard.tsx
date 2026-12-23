import { useState } from 'react';
import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import type { TrainingTelemetrySnapshot } from '../../game/features/trainingTelemetry';

interface TrainingTelemetryCardProps {
  telemetry: TrainingTelemetrySnapshot;
  onReset: () => void;
}

export function TrainingTelemetryCard({ telemetry, onReset }: TrainingTelemetryCardProps) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <section
      className={`training-dps-card font-display${collapsed ? ' collapsed' : ''}`}
      aria-label="Bảng đo DPS Phòng Tập"
    >
      <div className="training-dps-header">
        <span className="training-dps-title">PHÒNG TẬP · DPS</span>
        <div className="training-dps-actions">
          <button
            type="button"
            className="training-dps-icon-btn"
            onClick={onReset}
            title="Reset bảng đo DPS và hồi đầy Dummy"
          >
            <RotateCcw size={12} />
          </button>
          <button
            type="button"
            className="training-dps-icon-btn"
            onClick={() => setCollapsed((prev) => !prev)}
            title={collapsed ? 'Mở rộng bảng đo DPS' : 'Thu gọn bảng đo DPS'}
          >
            {collapsed ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
          </button>
        </div>
      </div>

      {collapsed ? (
        <div className="training-dps-compact">
          <span>
            DPS <b>{telemetry.currentDps.toLocaleString('vi-VN')}</b>
          </span>
          <span className="training-dps-sep">·</span>
          <span>
            Peak <b>{telemetry.peakDps.toLocaleString('vi-VN')}</b>
          </span>
        </div>
      ) : (
        <>
          <div className="training-dps-grid">
            <div className="training-dps-metric">
              <span className="training-dps-label">DPS (3s)</span>
              <strong className="training-dps-value accent">
                {telemetry.currentDps.toLocaleString('vi-VN')}
              </strong>
            </div>
            <div className="training-dps-metric">
              <span className="training-dps-label">Đỉnh (Peak)</span>
              <strong className="training-dps-value gold">
                {telemetry.peakDps.toLocaleString('vi-VN')}
              </strong>
            </div>
            <div className={`training-dps-metric${telemetry.isBurstIdle ? ' idle' : ''}`}>
              <span className="training-dps-label">
                Chuỗi ({telemetry.comboHits} đòn{telemetry.isBurstIdle ? ' · vừa xong' : ''})
              </span>
              <strong className="training-dps-value">
                {telemetry.comboDamage.toLocaleString('vi-VN')}
              </strong>
            </div>
            <div className="training-dps-metric">
              <span className="training-dps-label">Đòn cuối</span>
              <strong className="training-dps-value">
                {telemetry.lastHitDamage.toLocaleString('vi-VN')}
              </strong>
            </div>
          </div>

          <div className="training-dps-bar" aria-label="Tỉ lệ sát thương theo kỹ năng">
            {telemetry.totalDamage > 0 ? (
              telemetry.buckets.map((bucket) =>
                bucket.sharePct > 0 ? (
                  <div
                    key={bucket.key}
                    className="training-dps-bar-seg"
                    style={{
                      width: `${bucket.sharePct}%`,
                      background: bucket.color,
                    }}
                    title={`${bucket.label}: ${bucket.damage.toLocaleString('vi-VN')} (${bucket.sharePct}%)`}
                  />
                ) : null
              )
            ) : (
              <div className="training-dps-bar-empty" />
            )}
          </div>

          <div className="training-dps-legend">
            {telemetry.buckets.map((bucket) => (
              <div key={bucket.key} className="training-dps-legend-item">
                <span className="training-dps-dot" style={{ background: bucket.color }} />
                <span className="training-dps-legend-label">{bucket.label}</span>
                <b>{bucket.sharePct}%</b>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
