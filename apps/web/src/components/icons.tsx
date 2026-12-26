import {
  IconActivity,
  IconAlertCircle,
  IconAlertTriangle,
  IconArrowLeft,
  IconArrowRight,
  IconArrowUpRight,
  IconBan,
  IconBolt,
  IconBook,
  IconBrandGithub,
  IconCalendar,
  IconChartBar,
  IconCheck,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconChevronUp,
  IconCircleCheck,
  IconCirclePlus,
  IconCircleX,
  IconClipboardText,
  IconClock,
  IconCopy,
  IconDeviceDesktop,
  IconDownload,
  IconExternalLink,
  IconEye,
  IconEyeOff,
  IconInfinity,
  IconInfoCircle,
  IconKey,
  IconKeyboard,
  IconLayoutDashboard,
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarLeftExpand,
  IconLink,
  IconLinkOff,
  IconLoader2,
  IconLock,
  IconLogout,
  IconMenu2,
  IconMinus,
  IconMoon,
  IconPlus,
  IconQrcode,
  IconRefresh,
  IconRotate,
  IconSearch,
  IconServer,
  IconSettings,
  IconShare,
  IconShield,
  IconShieldCheck,
  IconSparkles,
  IconSquare,
  IconStar,
  IconSun,
  IconTerminal2,
  IconTrash,
  IconTrendingDown,
  IconTrendingUp,
  IconUser,
  IconUserCheck,
  IconUsers,
  IconUserX,
  IconWifiOff,
  IconWorld,
  IconX,
  IconZoomCancel,
  type Icon as TablerIcon,
} from "@tabler/icons-react";
import type { CSSProperties } from "react";

// App icon set: Tabler outline icons — the same set the desktop app uses — exported under the names
// the UI uses. Swap an icon here and every screen picks it up.

export interface AppIconProps {
  size?: number | string;
  /** Stroke width in px (Tabler's default is 2). */
  strokeWidth?: number | string;
  color?: string;
  className?: string;
  style?: CSSProperties;
  fill?: string;
}

export type AppIcon = (props: AppIconProps) => React.JSX.Element;

const icon = (Icon: TablerIcon): AppIcon => {
  const AppIconComponent = ({ strokeWidth, ...props }: AppIconProps) => (
    <Icon aria-hidden="true" stroke={strokeWidth ?? 2} {...props} />
  );
  AppIconComponent.displayName = Icon.displayName;
  return AppIconComponent;
};

export const Activity = icon(IconActivity);
export const AlertCircle = icon(IconAlertCircle);
export const AlertTriangle = icon(IconAlertTriangle);
export const ArrowLeft = icon(IconArrowLeft);
export const ArrowRight = icon(IconArrowRight);
export const ArrowUpRight = icon(IconArrowUpRight);
export const Ban = icon(IconBan);
export const BarChart3 = icon(IconChartBar);
export const Bolt = icon(IconBolt);
export const BookOpen = icon(IconBook);
export const Calendar = icon(IconCalendar);
export const Check = icon(IconCheck);
export const CheckCircle2 = icon(IconCircleCheck);
export const ChevronDown = icon(IconChevronDown);
export const ChevronLeft = icon(IconChevronLeft);
export const ChevronRight = icon(IconChevronRight);
export const ChevronUp = icon(IconChevronUp);
export const ClipboardPaste = icon(IconClipboardText);
export const Clock = icon(IconClock);
export const Copy = icon(IconCopy);
export const Download = icon(IconDownload);
export const ExternalLink = icon(IconExternalLink);
export const Eye = icon(IconEye);
export const EyeOff = icon(IconEyeOff);
export const Github = icon(IconBrandGithub);
export const Globe = icon(IconWorld);
export const InfinityIcon = icon(IconInfinity);
export const Info = icon(IconInfoCircle);
export const KeyRound = icon(IconKey);
export const Keyboard = icon(IconKeyboard);
export const Link2 = icon(IconLink);
export const Link2Off = icon(IconLinkOff);
export const Loader2 = icon(IconLoader2);
export const Lock = icon(IconLock);
export const LayoutDashboard = icon(IconLayoutDashboard);
export const LogOut = icon(IconLogout);
export const Menu = icon(IconMenu2);
export const Minus = icon(IconMinus);
export const Monitor = icon(IconDeviceDesktop);
export const Moon = icon(IconMoon);
export const PanelLeftClose = icon(IconLayoutSidebarLeftCollapse);
export const PanelLeftOpen = icon(IconLayoutSidebarLeftExpand);
export const Plus = icon(IconPlus);
export const PlusCircle = icon(IconCirclePlus);
export const QrCode = icon(IconQrcode);
export const RefreshCw = icon(IconRefresh);
export const RotateCcw = icon(IconRotate);
export const Search = icon(IconSearch);
export const SearchX = icon(IconZoomCancel);
export const Server = icon(IconServer);
export const Settings = icon(IconSettings);
export const Share2 = icon(IconShare);
export const Shield = icon(IconShield);
export const ShieldCheck = icon(IconShieldCheck);
export const Sparkles = icon(IconSparkles);
export const Square = icon(IconSquare);
export const Star = icon(IconStar);
export const Sun = icon(IconSun);
export const Terminal = icon(IconTerminal2);
export const Trash2 = icon(IconTrash);
export const TrendingDown = icon(IconTrendingDown);
export const TrendingUp = icon(IconTrendingUp);
export const User = icon(IconUser);
export const UserCheck = icon(IconUserCheck);
export const UserX = icon(IconUserX);
export const Users = icon(IconUsers);
export const WifiOff = icon(IconWifiOff);
export const X = icon(IconX);
export const XCircle = icon(IconCircleX);
