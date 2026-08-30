export type CardOrientation = 'portrait' | 'landscape';
export type CardTargetType = 'student' | 'teacher' | 'both';

export type ElementType =
  | 'photo'
  | 'name'
  | 'nisn'
  | 'nip'
  | 'nuptk'
  | 'position'
  | 'subject'
  | 'rank'
  | 'employment_status'
  | 'ttl'
  | 'major'
  | 'class'
  | 'address'
  | 'qr'
  | 'barcode'
  | 'school_logo'
  | 'school_name'
  | 'school_sub'
  | 'rfid_badge'
  | 'signature'
  | 'stamp'
  | 'valid_thru'
  | 'custom_text'
  | 'card_title'
  | 'rules_text'
  | 'headmaster_name'
  | 'headmaster_nip';

export interface CardElement {
  id: string;
  type: ElementType;
  label: string;
  x: number; // percentage (0 to 100) or mm
  y: number; // percentage (0 to 100) or mm
  width: number; // in mm or %
  height: number; // in mm or %
  fontSize: number; // in pt
  fontWeight: 'normal' | '500' | '600' | '700' | 'bold' | '800' | '900';
  color: string;
  align: 'left' | 'center' | 'right';
  visible: boolean;
  fontFamily: string;
  customText?: string;
  prefix?: string;
  suffix?: string;
  borderRadius?: number; // in mm
  border?: string;
  opacity?: number;
  zIndex?: number;
  letterSpacing?: number;
  textTransform?: 'none' | 'uppercase' | 'capitalize';
}

export interface CardTemplate {
  id: string;
  name: string;
  targetType?: CardTargetType;
  orientation: CardOrientation;
  widthMm: number; // standard 85.6
  heightMm: number; // standard 54 (or 54x85.6 for portrait)
  bgFrontType: 'color' | 'gradient' | 'image';
  bgFrontColor: string;
  bgFrontGradient: string;
  bgFrontImage?: string;
  bgBackType: 'color' | 'gradient' | 'image';
  bgBackColor: string;
  bgBackGradient: string;
  bgBackImage?: string;
  elementsFront: CardElement[];
  elementsBack: CardElement[];
  accentColor: string;
  secondaryColor: string;
  category: string;
}

export interface Student {
  id: string;
  nisn: string;
  name: string;
  birthPlace: string;
  birthDate: string;
  major: string;
  className: string;
  address?: string;
  gender: 'L' | 'P';
  photoUrl?: string;
  rfidUid?: string;
  validUntil: string;
  phone?: string;
  selectedForPrint?: boolean;
}

export interface Teacher {
  id: string;
  nip?: string;
  nuptk?: string;
  name: string;
  position: string; // e.g. Guru Mata Pelajaran, Wakil Kepala Sekolah, Kepala Lab
  subject?: string; // e.g. Rekayasa Perangkat Lunak, Matematika
  employmentStatus?: string; // e.g. PNS, PPPK, Guru Tetap Yayasan (GTY), Guru Tidak Tetap (GTT)
  rank?: string; // e.g. Pembina / IV-a, Penata / III-c
  birthPlace?: string;
  birthDate?: string;
  address?: string;
  gender: 'L' | 'P';
  photoUrl?: string;
  rfidUid?: string;
  validUntil: string;
  phone?: string;
  selectedForPrint?: boolean;
}

// Polymorphic representation for printing and preview
export type CardSubject = (Student & { personType?: 'student' }) | (Teacher & { personType?: 'teacher' });

export interface SchoolProfile {
  name: string;
  npsn: string;
  cardTitle: string;
  cardSubtitle: string;
  address: string;
  city: string;
  province: string;
  postalCode: string;
  phone: string;
  email: string;
  website: string;
  logoUrl: string;
  stampUrl: string;
  signatureUrl: string;
  headmasterName: string;
  headmasterNip: string;
  cardRules: string[];
}

export type PaperSize = 'A4' | 'F4';

export interface PrintConfig {
  paperSize: PaperSize;
  paperOrientation: 'portrait' | 'landscape';
  cardsPerPage: number; // 9 for 3x3 on A4/F4 portrait
  mode: 'direct' | 'sticker';
  showCuttingGuides: boolean;
  cuttingLineStyle: 'dashed' | 'solid' | 'crosshair';
  cuttingLineColor: string;
  bleedMarginMm: number;
  cardGapMm: number;
  marginTopMm: number;
  marginLeftMm: number;
  printSide: 'front' | 'back' | 'both';
  selectedStudentIds: string[];
  cornerRounding: boolean;
}

export interface ZipPhotoMatch {
  filename: string;
  blobUrl: string;
  matchedStudentId: string | null;
  matchedTeacherId?: string | null;
  matchScore: number;
  matchReason: string;
}
