import React from 'react'
import {
  ArrowUp, Backpack, Baby, Banknote, Bell, BookHeart, Brain, Calendar, CalendarDays, CalendarX, Camera, Check, ChevronLeft, ChevronRight, CircleCheck, CirclePlay, Circle, CircleDot, Contact,
  Clock, CloudOff, Ellipsis, FileText, Flag, Footprints, Gift, HeartPulse, Hourglass, Image, Images, Info, Landmark, Leaf, Lock, LogIn, LogOut, MapPin, MessageCircle, Minus, Moon, Palette, PartyPopper,
  Phone, Pill, Plus, Printer, QrCode, ReceiptText, RefreshCw, School, Send, Share2, ShieldCheck, Smartphone, Sparkles, Star, StickyNote, Stethoscope, Sun, Sunrise, Trophy, Users, Utensils, Wallet, X,
  Thermometer, Syringe, TriangleAlert, WifiOff, ShieldAlert, Salad, BellRing, Activity,
  Volume2, VolumeX, Flame, Target, GraduationCap, Heart, Square, Triangle, Timer, Gamepad2,
  type LucideIcon,
} from 'lucide-react-native'
import { useTheme } from '../design/theme'
import type { ColorName } from '../design/tokens'

// One icon vocabulary for the whole app (Lucide, drawn with react-native-svg). Add a name here, not in screens.
const glyphs = {
  'arrow-up': ArrowUp, backpack: Backpack, baby: Baby, banknote: Banknote, bell: Bell, 'book-heart': BookHeart, brain: Brain, calendar: Calendar, 'calendar-days': CalendarDays, 'calendar-x': CalendarX,
  camera: Camera, check: Check, 'chevron-left': ChevronLeft, 'chevron-right': ChevronRight, 'circle-check': CircleCheck, 'circle-play': CirclePlay, circle: Circle, 'circle-dot': CircleDot,
  clock: Clock, 'cloud-off': CloudOff, ellipsis: Ellipsis, 'file-text': FileText, flag: Flag, footprints: Footprints, gift: Gift, 'heart-pulse': HeartPulse, hourglass: Hourglass, image: Image, images: Images,
  info: Info, landmark: Landmark, leaf: Leaf, lock: Lock, 'log-in': LogIn, 'log-out': LogOut, 'map-pin': MapPin, 'message-circle': MessageCircle, minus: Minus, moon: Moon, palette: Palette,
  'party-popper': PartyPopper, phone: Phone, pill: Pill, plus: Plus, printer: Printer, 'qr-code': QrCode, 'id-card': Contact, 'receipt-text': ReceiptText, 'refresh-cw': RefreshCw, school: School, send: Send, 'share-2': Share2,
  'shield-check': ShieldCheck, smartphone: Smartphone, sparkles: Sparkles, star: Star, 'sticky-note': StickyNote, stethoscope: Stethoscope, sun: Sun, sunrise: Sunrise, trophy: Trophy, users: Users,
  utensils: Utensils, wallet: Wallet, x: X,
  'volume-2': Volume2, 'volume-x': VolumeX, flame: Flame, target: Target, 'graduation-cap': GraduationCap, heart: Heart, square: Square, triangle: Triangle, timer: Timer, 'gamepad-2': Gamepad2,
  thermometer: Thermometer, syringe: Syringe, 'triangle-alert': TriangleAlert, 'wifi-off': WifiOff, 'shield-alert': ShieldAlert, salad: Salad, 'bell-ring': BellRing, activity: Activity,
} satisfies Record<string, LucideIcon>

export type IconName = keyof typeof glyphs

export function Icon({ name, size = 24, color = 'ink', stroke = 1.9 }: { name: IconName; size?: number; color?: ColorName | string; stroke?: number }) {
  const { c } = useTheme()
  const Glyph = glyphs[name]
  const resolved = color in c ? c[color as ColorName] : color
  return <Glyph size={size} color={resolved} strokeWidth={stroke} accessibilityElementsHidden importantForAccessibility="no" />
}
