import { useState } from 'react';
import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import type { TrainingTelemetrySnapshot } from '../../game/features/trainingTelemetry';
import { useI18n } from '../../i18n/I18nProvider';

interface TrainingTelemetryCardProps {
  telemetry: TrainingTelemetrySnapshot;
  onReset: () => void;
}

export function TrainingTelemetryCard({ telemetry, onReset }: TrainingTelemetryCardProps) {
  const [collapsed, setCollapsed] = useState(false);
  const { locale, t, tx, tr } = useI18n();
  const bucketLabel = (bucket: TrainingTelemetrySnapshot['buckets'][number]) =>
    bucket.key === 'other' ? tr('Khác', 'Other') : tx(bucket.label);
  const numFmt = locale === 'en' ? 'en-US' : 'vi-VN';

  return (
    <section
      className={`training-dps-card font-display${collapsed ? ' collapsed' : ''}`}
      aria-label={t('telemetry.title')}
    >
      <div className="training-dps-header">
        <span className="training-dps-title">{tr('PHÒNG TẬP · DPS', 'TRAINING · DPS')}</span>
        <div className="training-dps-actions">
          <button
            type="button"
            className="training-dps-icon-btn"
            onClick={onReset}
            title={tr('Reset bảng đo DPS và hồi đầy Dummy', 'Reset DPS meter and refill Dummy')}
          >
            <RotateCcw size={12} />
          </button>
          <button
            type="button"
            className="training-dps-icon-btn"
            onClick={() => setCollapsed((prev) => !prev)}
            title={collapsed ? tr('Mở rộng bảng đo DPS', 'Expand DPS meter') : tr('Thu gọn bảng đo DPS', 'Collapse DPS meter')}
          >
            {collapsed ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
          </button>
        </div>
      </div>

      {collapsed ? (
        <div className="training-dps-compact">
          <span>
            {t('telemetry.dps')} <b>{telemetry.currentDps.toLocaleString(numFmt)}</b>
          </span>
          <span className="training-dps-sep">·</span>
          <span>
            {t('telemetry.peakDps')} <b>{telemetry.peakDps.toLocaleString(numFmt)}</b>
          </span>
        </div>
      ) : (
        <>
          <div className="training-dps-grid">
            <div className="training-dps-metric">
              <span className="training-dps-label">DPS (3s)</span>
              <strong className="training-dps-value accent">
                {telemetry.currentDps.toLocaleString(numFmt)}
              </strong>
            </div>
            <div className="training-dps-metric">
              <span className="training-dps-label">{t('telemetry.peakDps')}</span>
              <strong className="training-dps-value gold">
                {telemetry.peakDps.toLocaleString(numFmt)}
              </strong>
            </div>
            <div className={`training-dps-metric${telemetry.isBurstIdle ? ' idle' : ''}`}>
              <span className="training-dps-label">
                {tr(
                  `Chuỗi (${telemetry.comboHits} đòn${telemetry.isBurstIdle ? ' · vừa xong' : ''})`,
                  `Burst (${telemetry.comboHits} hits${telemetry.isBurstIdle ? ' · done' : ''})`
                )}
              </span>
              <strong className="training-dps-value">
                {telemetry.comboDamage.toLocaleString(numFmt)}
              </strong>
            </div>
            <div className="training-dps-metric">
              <span className="training-dps-label">{t('telemetry.lastHit')}</span>
              <strong className="training-dps-value">
                {telemetry.lastHitDamage.toLocaleString(numFmt)}
              </strong>
            </div>
          </div>

          <div className="training-dps-bar" aria-label={tr('Tỉ lệ sát thương theo kỹ năng', 'Damage share by skill')}>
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
                    title={`${bucketLabel(bucket)}: ${bucket.damage.toLocaleString(numFmt)} (${bucket.sharePct}%)`}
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
                <span className="training-dps-legend-label">{bucketLabel(bucket)}</span>
                <b>{bucket.sharePct}%</b>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
