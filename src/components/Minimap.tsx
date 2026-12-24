import { MinimapSnapshot } from '../game/features/minimap';
import { useI18n } from '../i18n/I18nProvider';

export function Minimap({ map, onToggle }: { map: MinimapSnapshot; onToggle: () => void }) {
  const { tr } = useI18n();
  if (!map.visible) return <button className="minimap-reopen" onClick={onToggle}>{tr('BẢN ĐỒ [M]', 'MAP [M]')}</button>;
  const width = map.right - map.left;
  const height = map.bottom - map.top;
  return <aside className="minimap" aria-label={tr('Bản đồ chiến trường', 'Battlefield minimap')}>
    <header>
      <span>{tr(`BẢN ĐỒ · ${map.enemies.length} ĐỊCH`, `MAP · ${map.enemies.length} FOES`)}</span>
      <button onClick={onToggle} aria-label={tr('Đóng bản đồ (M)', 'Close minimap (M)')}>[M] ×</button>
    </header>
    <svg viewBox={`${map.left} ${map.top} ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label={tr('Vị trí, hướng nhìn của địch và vùng camera', 'Enemy positions, sightlines, and camera bounds')}>
      <defs><clipPath id="minimap-bounds"><rect x={map.left} y={map.top} width={width} height={height} /></clipPath></defs>
      <g clipPath="url(#minimap-bounds)">
        {map.surfaces.map((s, i) => <line key={i} x1={s.x} x2={s.x + s.width} y1={s.y} y2={s.y} stroke="#64748b" strokeWidth="10" />)}
        {map.camera && <rect {...map.camera} fill="#7dd3fc" fillOpacity="0.06" stroke="#7dd3fc" strokeOpacity="0.55" strokeWidth="8" />}
        {map.enemies.map((enemy) => <g key={enemy.id}>
          <title>{`${enemy.boss ? 'Boss' : tr('Địch', 'Enemy')} · ${(enemy.x / 50).toFixed(1)}m`}</title>
          <path d={`M ${enemy.x} ${enemy.y} l ${enemy.facing * enemy.vision} -100 v 200 Z`} fill={enemy.boss ? '#fbbf24' : '#fb7185'} fillOpacity="0.18" />
          <ellipse cx={enemy.x} cy={enemy.y} rx={enemy.boss ? 48 : 32} ry={enemy.boss ? 22 : 16} fill={enemy.boss ? '#fbbf24' : '#fb7185'} />
        </g>)}
        {map.ally && (
          <g>
            <title>{`${tr('Đồng đội', 'Ally')}${map.ally.downed ? tr(' (GỤC NGÃ)', ' (DOWNED)') : ''} · ${(map.ally.x / 50).toFixed(1)}m`}</title>
            <ellipse cx={map.ally.x} cy={map.ally.y} rx="38" ry="19" fill={map.ally.downed ? '#f59e0b' : '#34d399'} stroke="#022c22" strokeWidth="6" />
          </g>
        )}
        <ellipse
          cx={map.player.x}
          cy={map.player.y}
          rx="40"
          ry="20"
          fill={map.player.stealthed ? '#fb7185' : '#67e8f9'}
          fillOpacity={map.player.stealthed ? '0.35' : '1'}
          stroke={map.player.stealthed ? '#fda4af' : '#fff'}
          strokeDasharray={map.player.stealthed ? '12 8' : undefined}
          strokeWidth="6"
        />
      </g>
    </svg>
    <footer>
      <span>{tr('● BẠN', '● YOU')}</span>
      {map.ally && <span style={{ color: '#34d399' }}>{tr('● ĐỒNG ĐỘI', '● ALLY')}</span>}
      <span>{tr('● ĐỊCH · QUẠT = HƯỚNG NHÌN', '● FOE · CONE = SIGHTLINE')}</span>
    </footer>
  </aside>;
}
