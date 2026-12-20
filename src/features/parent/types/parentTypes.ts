export interface LinkedChildItem {
  studentId: string;
  fullName: string;
  rollNumber: string;
  className: string;
  classTeacherName?: string;
}

export interface ChildOverviewDTO {
  studentId: string;
  fullName: string;
  className: string;
  classTeacherName: string;
  todayAttendance: 'present' | 'absent' | 'late' | 'unmarked';
  recentMarksSummary: {
    subject: string;
    score: number;
    maxMarks: number;
    percentage: number;
    isAbsent: boolean;
  }[];
  feeStatus: {
    pendingMinorUnits: number;
    nextDueDate?: string | null;
  };
}

export interface ChildFeeLedgerItem {
  ledgerId: string;
  title: string;
  category: string;
  amountMinorUnits: number;
  paidMinorUnits: number;
  dueDate: string;
  status: 'paid' | 'pending' | 'overdue';
  receiptNumber?: string | null;
}

export interface ChildFeesSummaryDTO {
  totalPaidMinor: number;
  remainingYearDueMinor: number;
  nextDueMinor: number;
  nextDueDate?: string | null;
  ledgers: ChildFeeLedgerItem[];
}

export interface CheckoutSessionDTO {
  gatewayOrderId?: string;
  paymentLink?: string;
  receiptNumber?: string;
  status: string;
}

export interface ChildBehaviorActivityItem {
  id: string;
  category: string;
  rating: number;
  remarks: string;
  teacherName: string;
  createdAt: string;
}

export interface ChildAttendanceDay {
  date: string;
  status: string;
}

export interface ChildTeacherNoteItem {
  id: string;
  title: string;
  message: string;
  senderName: string;
  sentAt: string;
}

export interface LiveBusDTO {
  routeName: string;
  busNumber: string;
  driverName: string;
  driverPhone: string;
  etaMinutes?: number | null;
  nextStop?: string | null;
  /** idle, pickup_started, at_school, drop_started or completed. */
  tripStatus: string;
  stops: string[];
  dropStop?: string | null;
  latitude: number | null;
  longitude: number | null;
  speedKmh?: number;
  updatedAt?: string;
}
