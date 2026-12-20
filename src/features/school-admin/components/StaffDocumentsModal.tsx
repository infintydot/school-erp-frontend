import { useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput } from '@/shared/components/ui/FormControls';
import { Modal } from '@/shared/components/ui/Modal';
import { formatDateShort } from '@/shared/lib/formatters';
import {
  useDeleteStaffDocument,
  useStaffDocuments,
  useUploadStaffDocument,
  useVerifyStaffDocument,
} from '../hooks/useSchoolAdmin';
import { schoolAdminService } from '../services/schoolAdminService';
import type {
  StaffDocumentItem,
  StaffDocumentType,
  StaffMemberItem,
} from '../types/schoolAdminTypes';

export const STAFF_DOCUMENT_TYPE_OPTIONS: Array<{ value: StaffDocumentType; label: string }> = [
  { value: 'aadhaar', label: 'Aadhaar Card' },
  { value: 'pan', label: 'PAN Card' },
  { value: 'degree_certificate', label: 'Degree / B.Ed Certificate' },
  { value: 'experience_certificate', label: 'Experience Certificate' },
  { value: 'police_verification', label: 'Police Verification' },
  { value: 'other', label: 'Other Document' },
];

const DOC_STATUS_TONE: Record<string, 'slate' | 'emerald' | 'rose'> = {
  uploaded: 'slate',
  verified: 'emerald',
  rejected: 'rose',
};

interface StaffDocumentsModalProps {
  staff: StaffMemberItem | null;
  onOpenChange: (open: boolean) => void;
  canManage: boolean;
  canDelete: boolean;
}

export function StaffDocumentsModal({
  staff,
  onOpenChange,
  canManage,
  canDelete,
}: StaffDocumentsModalProps) {
  const { toast } = useToast();
  const [docType, setDocType] = useState<StaffDocumentType>('aadhaar');
  const [customTitle, setCustomTitle] = useState('');
  const [remarks, setRemarks] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [busyDocId, setBusyDocId] = useState<string | null>(null);

  const docsQuery = useStaffDocuments(staff?.id ?? null);
  const uploadMutation = useUploadStaffDocument();
  const verifyMutation = useVerifyStaffDocument();
  const deleteMutation = useDeleteStaffDocument();

  const handleUploadFiles = async (fileList: FileList | null) => {
    if (!staff || !fileList || fileList.length === 0) return;
    setUploadError(null);

    const files = Array.from(fileList);
    for (const file of files) {
      try {
        await uploadMutation.mutateAsync({
          staffId: staff.id,
          file,
          documentType: docType,
          title: customTitle.trim() || undefined,
          documentNumberMasked:
            docType === 'aadhaar'
              ? staff.aadhaarMasked ?? undefined
              : docType === 'pan'
                ? staff.panMasked ?? undefined
                : undefined,
          remarks: remarks.trim() || undefined,
        });
      } catch (err) {
        setUploadError(getSafeErrorMessage(err));
        return;
      }
    }

    setCustomTitle('');
    setRemarks('');
    toast({
      title: 'Uploaded to Neon Storage',
      description: `${files.length} document${files.length > 1 ? 's' : ''} saved for ${staff.fullName}.`,
      variant: 'success',
    });
  };

  const handleOpenDocument = async (
    doc: StaffDocumentItem,
    disposition: 'inline' | 'attachment',
  ) => {
    if (!staff) return;
    setBusyDocId(doc.id);
    setUploadError(null);
    try {
      const { url } = await schoolAdminService.getStaffDocumentUrl(staff.id, doc.id, disposition);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setUploadError(getSafeErrorMessage(err));
    } finally {
      setBusyDocId(null);
    }
  };

  const handleVerify = async (doc: StaffDocumentItem, status: 'verified' | 'rejected') => {
    if (!staff) return;
    setBusyDocId(doc.id);
    setUploadError(null);
    try {
      await verifyMutation.mutateAsync({
        staffId: staff.id,
        documentId: doc.id,
        verificationStatus: status,
      });
      toast({
        title: status === 'verified' ? 'Document Verified' : 'Document Marked Rejected',
        description: `${doc.title} (${doc.fileName})`,
        variant: 'success',
      });
    } catch (err) {
      setUploadError(getSafeErrorMessage(err));
    } finally {
      setBusyDocId(null);
    }
  };

  const handleDelete = async (doc: StaffDocumentItem) => {
    if (!staff) return;
    setBusyDocId(doc.id);
    setUploadError(null);
    try {
      await deleteMutation.mutateAsync({ staffId: staff.id, documentId: doc.id });
      toast({
        title: 'Document Deleted',
        description: `${doc.fileName} removed from storage.`,
        variant: 'success',
      });
    } catch (err) {
      setUploadError(getSafeErrorMessage(err));
    } finally {
      setBusyDocId(null);
    }
  };

  return (
    <Modal
      open={Boolean(staff)}
      onOpenChange={onOpenChange}
      title={staff ? `Staff KYC & Documents — ${staff.fullName}` : 'Staff Documents'}
      description={
        staff
          ? `${staff.employeeCode} • Stored securely in private Neon Object Storage`
          : undefined
      }
      maxWidth="max-w-2xl"
    >
      {staff ? (
        <div className="space-y-4">
          {uploadError ? <AlertBanner variant="error" message={uploadError} /> : null}

          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 text-xs">
            <span className="font-semibold text-slate-700">KYC Numbers:</span>
            <Badge tone="slate" className="font-mono">
              Aadhaar: {staff.aadhaarMasked ?? 'Not recorded'}
            </Badge>
            <Badge tone="amber" className="font-mono">
              PAN: {staff.panMasked ?? 'Not recorded'}
            </Badge>
          </div>

          {canManage ? (
            <div className="space-y-3 rounded-xl border border-brand-200/80 bg-brand-50/40 p-3.5">
              <p className="text-xs font-semibold text-brand-950">
                Upload Aadhaar, PAN, or Certificate
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <FieldWrapper label="Document Category">
                  <SelectInput
                    value={docType}
                    onChange={(e) => setDocType(e.target.value as StaffDocumentType)}
                  >
                    {STAFF_DOCUMENT_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </SelectInput>
                </FieldWrapper>
                <FieldWrapper label="Document Label (Optional)">
                  <Input
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder="e.g. Aadhaar Front & Back"
                  />
                </FieldWrapper>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <FieldWrapper label="Notes / Remarks (Optional)">
                  <Input
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="e.g. Verified against original"
                  />
                </FieldWrapper>
                <FieldWrapper label="Select File (PDF, PNG, JPG, WEBP — max 10 MB)">
                  <label className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-brand-400 bg-white px-3 text-xs font-semibold text-brand-800 hover:bg-brand-50">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{uploadMutation.isPending ? 'Uploading...' : 'Choose & Upload File'}</span>
                    <input
                      type="file"
                      multiple
                      accept=".pdf,.png,.jpg,.jpeg,.webp"
                      disabled={uploadMutation.isPending}
                      className="hidden"
                      onChange={(e) => {
                        void handleUploadFiles(e.target.files);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </FieldWrapper>
              </div>
            </div>
          ) : null}

          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700">Uploaded Documents</p>
            {docsQuery.isLoading ? (
              <SkeletonBlock className="h-24" />
            ) : docsQuery.error ? (
              <AlertBanner variant="error" message={getSafeErrorMessage(docsQuery.error)} />
            ) : (docsQuery.data ?? []).length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                No documents uploaded for {staff.fullName} yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {(docsQuery.data ?? []).map((doc) => {
                  const sizeKb = Math.max(1, Math.round(doc.sizeBytes / 1024));
                  const isBusy = busyDocId === doc.id;
                  return (
                    <div
                      key={doc.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <FileText className="h-3.5 w-3.5 shrink-0 text-brand-700" />
                          <span className="font-semibold text-slate-900">{doc.title}</span>
                          <Badge tone={DOC_STATUS_TONE[doc.verificationStatus] ?? 'slate'}>
                            {doc.verificationStatus}
                          </Badge>
                          <span className="text-[11px] text-slate-500">{sizeKb} KB</span>
                        </div>
                        <p className="truncate font-mono text-[11px] text-slate-500">
                          {doc.fileName} • Uploaded {formatDateShort(doc.createdAt)}
                        </p>
                        {doc.remarks ? (
                          <p className="text-[11px] text-slate-600">{doc.remarks}</p>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isBusy}
                          onClick={() => void handleOpenDocument(doc, 'inline')}
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> View
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={isBusy}
                          aria-label={`Download ${doc.fileName}`}
                          onClick={() => void handleOpenDocument(doc, 'attachment')}
                        >
                          <Download className="h-3.5 w-3.5" />
                        </Button>
                        {canManage && doc.verificationStatus !== 'verified' ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={isBusy}
                            aria-label={`Verify ${doc.fileName}`}
                            onClick={() => void handleVerify(doc, 'verified')}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 text-brand-600" />
                          </Button>
                        ) : null}
                        {canManage && doc.verificationStatus !== 'rejected' ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={isBusy}
                            aria-label={`Reject ${doc.fileName}`}
                            onClick={() => void handleVerify(doc, 'rejected')}
                          >
                            <XCircle className="h-3.5 w-3.5 text-amber-600" />
                          </Button>
                        ) : null}
                        {canDelete ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={isBusy}
                            aria-label={`Delete ${doc.fileName}`}
                            onClick={() => void handleDelete(doc)}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
