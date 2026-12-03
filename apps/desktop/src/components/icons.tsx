import type { JSX } from "@solidjs/web";
import type { IconTypes } from "solid-icons";
import {
  TbOutlineActivity,
  TbOutlineAlertCircle,
  TbOutlineAlertTriangle,
  TbOutlineArrowLeft,
  TbOutlineArrowRight,
  TbOutlineArrowUpRight,
  TbOutlineBan,
  TbOutlineBell,
  TbOutlineCalculator,
  TbOutlineCalendar,
  TbOutlineChartBar,
  TbOutlineCheck,
  TbOutlineChevronLeft,
  TbOutlineChevronRight,
  TbOutlineChevronUp,
  TbOutlineCircleCheck,
  TbOutlineCirclePlus,
  TbOutlineCircleX,
  TbOutlineClipboardText,
  TbOutlineClock,
  TbOutlineCopy,
  TbOutlineDownload,
  TbOutlineExternalLink,
  TbOutlineEye,
  TbOutlineEyeOff,
  TbOutlineInfoCircle,
  TbOutlineKey,
  TbOutlineKeyboard,
  TbOutlineLayoutSidebarLeftCollapse,
  TbOutlineLayoutSidebarLeftExpand,
  TbOutlineLink,
  TbOutlineLinkOff,
  TbOutlineLoader2,
  TbOutlineLogout,
  TbOutlineMinus,
  TbOutlinePlus,
  TbOutlineQrcode,
  TbOutlineRefresh,
  TbOutlineRotate,
  TbOutlineSearch,
  TbOutlineServer,
  TbOutlineSettings,
  TbOutlineShare,
  TbOutlineShield,
  TbOutlineShieldCheck,
  TbOutlineSparkles,
  TbOutlineSquare,
  TbOutlineStack2,
  TbOutlineStar,
  TbOutlineTrash,
  TbOutlineTrendingDown,
  TbOutlineTrendingUp,
  TbOutlineUserCheck,
  TbOutlineUsers,
  TbOutlineUserX,
  TbOutlineWifiOff,
  TbOutlineWorld,
  TbOutlineX,
  TbOutlineZoomCancel,
} from "solid-icons/tb";
import { omit } from "solid-js";

// App icon set: Tabler outline icons (via solid-icons), exported under the names the UI uses.
// Swap an icon here and every screen picks it up.

export interface AppIconProps {
  /** Width and height (px number or CSS length). */
  size?: number | string;
  /** Stroke width in px (Tabler's default is 2). */
  strokeWidth?: number | string;
  color?: string;
  title?: string;
  class?: string;
  style?: JSX.CSSProperties;
  fill?: string;
}

export type AppIcon = (props: AppIconProps) => JSX.Element;

const icon =
  (Icon: IconTypes): AppIcon =>
  (props) => (
    <Icon
      aria-hidden="true"
      {...omit(props, "strokeWidth")}
      stroke-width={props.strokeWidth ?? 2}
    />
  );

export const Activity = icon(TbOutlineActivity);
export const AlertCircle = icon(TbOutlineAlertCircle);
export const AlertTriangle = icon(TbOutlineAlertTriangle);
export const ArrowLeft = icon(TbOutlineArrowLeft);
export const ArrowRight = icon(TbOutlineArrowRight);
export const ArrowUpRight = icon(TbOutlineArrowUpRight);
export const Ban = icon(TbOutlineBan);
export const BarChart3 = icon(TbOutlineChartBar);
export const Bell = icon(TbOutlineBell);
export const Calculator = icon(TbOutlineCalculator);
export const Calendar = icon(TbOutlineCalendar);
export const Check = icon(TbOutlineCheck);
export const CheckCircle2 = icon(TbOutlineCircleCheck);
export const ChevronLeft = icon(TbOutlineChevronLeft);
export const ChevronRight = icon(TbOutlineChevronRight);
export const ChevronUp = icon(TbOutlineChevronUp);
export const ClipboardPaste = icon(TbOutlineClipboardText);
export const Clock = icon(TbOutlineClock);
export const Copy = icon(TbOutlineCopy);
export const Download = icon(TbOutlineDownload);
export const ExternalLink = icon(TbOutlineExternalLink);
export const Eye = icon(TbOutlineEye);
export const EyeOff = icon(TbOutlineEyeOff);
export const Globe = icon(TbOutlineWorld);
export const Info = icon(TbOutlineInfoCircle);
export const KeyRound = icon(TbOutlineKey);
export const Keyboard = icon(TbOutlineKeyboard);
export const Layers = icon(TbOutlineStack2);
export const Link2 = icon(TbOutlineLink);
export const Link2Off = icon(TbOutlineLinkOff);
export const Loader2 = icon(TbOutlineLoader2);
export const LogOut = icon(TbOutlineLogout);
export const Minus = icon(TbOutlineMinus);
export const PanelLeftClose = icon(TbOutlineLayoutSidebarLeftCollapse);
export const PanelLeftOpen = icon(TbOutlineLayoutSidebarLeftExpand);
export const Plus = icon(TbOutlinePlus);
export const PlusCircle = icon(TbOutlineCirclePlus);
export const QrCode = icon(TbOutlineQrcode);
export const RefreshCw = icon(TbOutlineRefresh);
export const RotateCcw = icon(TbOutlineRotate);
export const Search = icon(TbOutlineSearch);
export const SearchX = icon(TbOutlineZoomCancel);
export const Server = icon(TbOutlineServer);
export const Settings = icon(TbOutlineSettings);
export const Share2 = icon(TbOutlineShare);
export const Shield = icon(TbOutlineShield);
export const ShieldCheck = icon(TbOutlineShieldCheck);
export const Sparkles = icon(TbOutlineSparkles);
export const Square = icon(TbOutlineSquare);
export const Star = icon(TbOutlineStar);
export const Trash2 = icon(TbOutlineTrash);
export const TrendingDown = icon(TbOutlineTrendingDown);
export const TrendingUp = icon(TbOutlineTrendingUp);
export const UserCheck = icon(TbOutlineUserCheck);
export const UserX = icon(TbOutlineUserX);
export const Users = icon(TbOutlineUsers);
export const WifiOff = icon(TbOutlineWifiOff);
export const X = icon(TbOutlineX);
export const XCircle = icon(TbOutlineCircleX);
