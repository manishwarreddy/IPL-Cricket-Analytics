import {
  BarChart3,
  BrainCircuit,
  LayoutDashboard,
  MapPin,
  Shield,
  Users,
} from 'lucide-react'
import type { ComponentType } from 'react'
import type { NavPageId } from '../types/overview'

export interface NavItem {
  id: NavPageId
  label: string
  shortDesc: string
  icon: ComponentType<{ className?: string }>
  phaseReady: boolean
}

export const NAV_ITEMS: NavItem[] = [
  {
    id: 'overview',
    label: 'Overview',
    shortDesc: 'League KPIs & trends',
    icon: LayoutDashboard,
    phaseReady: true,
  },
  {
    id: 'teams',
    label: 'Team Analytics',
    shortDesc: 'Franchise comparison',
    icon: Shield,
    phaseReady: true,
  },
  {
    id: 'players',
    label: 'Player Analytics',
    shortDesc: 'Batting & bowling profiles',
    icon: Users,
    phaseReady: true,
  },
  {
    id: 'venue-toss',
    label: 'Venue & Toss Analytics',
    shortDesc: 'Grounds & toss impact',
    icon: MapPin,
    phaseReady: true,
  },
  {
    id: 'predictions',
    label: 'Match Predictions',
    shortDesc: 'Pre-match ML predictor',
    icon: BrainCircuit,
    phaseReady: true,
  },
  {
    id: 'model-performance',
    label: 'Model Performance',
    shortDesc: 'Evaluation & metrics',
    icon: BarChart3,
    phaseReady: true,
  },
]
