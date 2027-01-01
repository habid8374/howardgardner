"use client";

/* Íconos del sitio (Phosphor Icons, licencia MIT): una sola familia, de una sola tinta, en todo el sitio.
   Se exportan con los nombres que ya usaba el código, así cada componente solo cambia de dónde los importa.
   Peso: los íconos pequeños (flechas, cerrar, junto al texto) van en trazo firme («bold»);
   los grandes, de tarjeta o destacado, van en «duotone» (trazo con un relleno suave del mismo color). */
import type { FC, SVGProps } from "react";
import {
  ArrowElbowDownLeftIcon, ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon, ArrowsInIcon, ArrowsOutIcon, BankIcon, BinocularsIcon, BookOpenIcon,
  CalculatorIcon, CalendarCheckIcon, CalendarDotsIcon, CalendarHeartIcon, CalendarPlusIcon, CaretDownIcon, CaretLeftIcon, CaretRightIcon,
  ChartBarIcon, ChatCircleIcon, ChatTextIcon, CheckCircleIcon, CheckIcon, ClockIcon, CompassIcon, CookieIcon, CrosshairIcon, DeviceMobileIcon,
  DownloadSimpleIcon, FileArrowDownIcon, FileTextIcon, FlaskIcon, GlobeIcon, GraduationCapIcon, HandHeartIcon, ImagesIcon, LeafIcon, LinkIcon,
  ListIcon, LockKeyIcon, MagnifyingGlassIcon, MapPinIcon, MathOperationsIcon, MegaphoneIcon, MinusIcon, MusicNotesIcon, NavigationArrowIcon,
  NotePencilIcon, PaperPlaneTiltIcon, PauseIcon, PersonSimpleRunIcon, PhoneIcon, PlanetIcon, PlayIcon, PlusIcon, PushPinIcon, QuestionIcon,
  ShapesIcon, SparkleIcon, SpeakerHighIcon, StarIcon, TrophyIcon, UsersIcon, XIcon,
  type Icon as PhIcon, type IconWeight,
} from "@phosphor-icons/react";

export type IconoProps = Omit<SVGProps<SVGSVGElement>, "ref"> & { size?: number; strokeWidth?: number | string; weight?: IconWeight; color?: string };
export type LucideIcon = FC<IconoProps>;

const PEQUENO = /(^|\s)(size|h|w)-(2|2\.5|3|3\.5|4|4\.5|5)(\s|$)/;

function crear(Base: PhIcon, fijo?: IconWeight): LucideIcon {
  function Icono({ size = 24, strokeWidth: _s, weight, className, ...rest }: IconoProps) {
    void _s;
    const peso = weight ?? fijo ?? (size <= 20 || PEQUENO.test(className ?? "") ? "bold" : "duotone");
    return <Base size={size} weight={peso} className={className} {...(rest as object)} />;
  }
  Icono.displayName = Base.displayName;
  return Icono;
}

export const ArrowLeft = crear(ArrowLeftIcon, "bold");
export const ArrowRight = crear(ArrowRightIcon, "bold");
export const ArrowUpRight = crear(ArrowUpRightIcon, "bold");
export const BarChart3 = crear(ChartBarIcon);
export const BookOpen = crear(BookOpenIcon);
export const Calculator = crear(CalculatorIcon);
export const CalendarCheck = crear(CalendarCheckIcon);
export const CalendarDays = crear(CalendarDotsIcon);
export const CalendarHeart = crear(CalendarHeartIcon);
export const CalendarPlus = crear(CalendarPlusIcon);
export const Check = crear(CheckIcon, "bold");
export const CheckCircle2 = crear(CheckCircleIcon);
export const ChevronDown = crear(CaretDownIcon, "bold");
export const ChevronLeft = crear(CaretLeftIcon, "bold");
export const ChevronRight = crear(CaretRightIcon, "bold");
export const Clock = crear(ClockIcon);
export const Compass = crear(CompassIcon);
export const Cookie = crear(CookieIcon);
export const CornerDownLeft = crear(ArrowElbowDownLeftIcon, "bold");
export const Crosshair = crear(CrosshairIcon);
export const Download = crear(DownloadSimpleIcon, "bold");
export const FileDown = crear(FileArrowDownIcon);
export const FileQuestion = crear(QuestionIcon);
export const FileText = crear(FileTextIcon);
export const FlaskConical = crear(FlaskIcon);
export const Globe = crear(GlobeIcon);
export const GraduationCap = crear(GraduationCapIcon);
export const HeartHandshake = crear(HandHeartIcon);
export const Images = crear(ImagesIcon);
export const Landmark = crear(BankIcon);
export const Leaf = crear(LeafIcon);
export const Link2 = crear(LinkIcon, "bold");
export const LockKeyhole = crear(LockKeyIcon);
export const MapPin = crear(MapPinIcon);
export const Maximize2 = crear(ArrowsOutIcon, "bold");
export const Megaphone = crear(MegaphoneIcon);
export const Menu = crear(ListIcon, "bold");
export const MessageCircle = crear(ChatCircleIcon);
export const MessageSquareText = crear(ChatTextIcon);
export const Minimize2 = crear(ArrowsInIcon, "bold");
export const Minus = crear(MinusIcon, "bold");
export const Music = crear(MusicNotesIcon);
export const Navigation = crear(NavigationArrowIcon);
export const NotebookPen = crear(NotePencilIcon);
export const Orbit = crear(PlanetIcon);
export const Pause = crear(PauseIcon, "fill");
export const PersonStanding = crear(PersonSimpleRunIcon);
export const Phone = crear(PhoneIcon);
export const Pin = crear(PushPinIcon);
export const Play = crear(PlayIcon, "fill");
export const Plus = crear(PlusIcon, "bold");
export const Search = crear(MagnifyingGlassIcon, "bold");
export const Send = crear(PaperPlaneTiltIcon);
export const Shapes = crear(ShapesIcon);
export const Sigma = crear(MathOperationsIcon);
export const Smartphone = crear(DeviceMobileIcon);
export const Sparkles = crear(SparkleIcon);
export const Star = crear(StarIcon);
export const Telescope = crear(BinocularsIcon);
export const Trophy = crear(TrophyIcon);
export const Users = crear(UsersIcon);
export const Volume2 = crear(SpeakerHighIcon);
export const X = crear(XIcon, "bold");
