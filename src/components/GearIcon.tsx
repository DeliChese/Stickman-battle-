import {
  Castle,
  Clock,
  Crosshair,
  Crown,
  Feather,
  Flame,
  Gem,
  Heart,
  Droplet,
  Footprints,
  Leaf,
  Moon,
  Orbit,
  Rainbow,
  Shield,
  Skull,
  Snowflake,
  Sun,
  Sword,
  Swords,
  Wind,
  Zap,
} from 'lucide-react';
import { GearIconKey } from '../game/features/gearTypes';
import './rainbowGear.css';

export function GearGlyph({
  icon,
  size = 16,
  color = '#f8fafc',
}: {
  icon: GearIconKey;
  size?: number;
  color?: string;
}) {
  switch (icon) {
    case 'sword':
      return <Sword size={size} color={color} />;
    case 'swords':
      return <Swords size={size} color={color} />;
    case 'flame':
      return <Flame size={size} color={color} />;
    case 'skull':
      return <Skull size={size} color={color} />;
    case 'crosshair':
      return <Crosshair size={size} color={color} />;
    case 'shield':
      return <Shield size={size} color={color} />;
    case 'heart':
      return <Heart size={size} color={color} />;
    case 'castle':
      return <Castle size={size} color={color} />;
    case 'wind':
      return <Wind size={size} color={color} />;
    case 'zap':
      return <Zap size={size} color={color} />;
    case 'feather':
      return <Feather size={size} color={color} />;
    case 'clock':
      return <Clock size={size} color={color} />;
    case 'gem':
      return <Gem size={size} color={color} />;
    case 'snowflake':
      return <Snowflake size={size} color={color} />;
    case 'sun':
      return <Sun size={size} color={color} />;
    case 'orbit':
      return <Orbit size={size} color={color} />;
    case 'crown':
      return <Crown size={size} color={color} />;
    case 'moon':
      return <Moon size={size} color={color} />;
    case 'leaf':
      return <Leaf size={size} color={color} />;
    case 'droplet':
      return <Droplet size={size} color={color} />;
    case 'footprints':
      return <Footprints size={size} color={color} />;
    case 'prism':
      return <Gem size={size} color={color} className="rainbow-gear-glyph" />;
    case 'rainbow':
      return <Rainbow size={size} color={color} className="rainbow-gear-glyph" />;
    default:
      return <Gem size={size} color={color} />;
  }
}
