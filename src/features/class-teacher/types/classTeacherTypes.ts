export interface ClassTeacherBroadcastLog {
  id: string;
  classId: string;
  category: string;
  title: string;
  message: string;
  sentAt: string;
}

export interface ClassTeacherBehaviorLog {
  id: string;
  studentId: string;
  studentName: string;
  category: string;
  rating: number;
  remarks: string;
  createdAt: string;
}

export interface PtaAppointmentItem {
  id: string;
  studentId: string;
  studentName: string;
  parentName: string;
  requestedSlot: string;
  agenda: string;
  status: 'pending' | 'approved' | 'rescheduled' | 'completed';
  meetingNotes?: string;
  rescheduledSlot?: string;
}
