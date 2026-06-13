import './Icon.css'
import {
  AlertTriangle,
  BarChart3,
  Calendar,
  Check,
  Clock,
  CreditCard,
  Eye,
  EyeOff,
  FileText,
  FolderOpen,
  Inbox,
  Info,
  Link2,
  Mail,
  MessageCircle,
  Minus,
  Palette,
  Pencil,
  Phone,
  Plug,
  Printer,
  QrCode,
  Rocket,
  Search,
  Send,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Type,
  User,
  Users,
  Wifi,
  X,
  Zap,
  Circle,
  Image,
  RefreshCw,
  LayoutTemplate,
  FileSpreadsheet,
  Code2,
  Download,
  Lock,
  Crown,
  Globe,
  Bell,
  History,
} from 'lucide-react'

const ICONS = {
  zap: Zap,
  palette: Palette,
  'bar-chart': BarChart3,
  link: Link2,
  folder: FolderOpen,
  'file-text': FileText,
  printer: Printer,
  users: Users,
  pencil: Pencil,
  'message-circle': MessageCircle,
  'qr-code': QrCode,
  calendar: Calendar,
  tag: Tag,
  sparkles: Sparkles,
  rocket: Rocket,
  'credit-card': CreditCard,
  plug: Plug,
  user: User,
  mail: Mail,
  phone: Phone,
  wifi: Wifi,
  type: Type,
  search: Search,
  star: Star,
  clock: Clock,
  inbox: Inbox,
  trash: Trash2,
  'alert-triangle': AlertTriangle,
  eye: Eye,
  'eye-off': EyeOff,
  check: Check,
  x: X,
  info: Info,
  minus: Minus,
  send: Send,
  circle: Circle,
  image: Image,
  refresh: RefreshCw,
  layout: LayoutTemplate,
  spreadsheet: FileSpreadsheet,
  code: Code2,
  download: Download,
  lock: Lock,
  crown: Crown,
  globe: Globe,
  bell: Bell,
  history: History,
}

/** @param {{ name: keyof typeof ICONS, size?: number, className?: string, strokeWidth?: number }} props */
export function Icon({ name, size = 20, className = '', strokeWidth = 2, ...rest }) {
  const Comp = ICONS[name]
  if (!Comp) return null
  return (
    <Comp
      size={size}
      className={`icon ${className}`.trim()}
      strokeWidth={strokeWidth}
      aria-hidden
      {...rest}
    />
  )
}

export function FeatureIcon({ name }) {
  return (
    <span className="feature-icon-wrap">
      <Icon name={name} size={22} strokeWidth={1.75} />
    </span>
  )
}
