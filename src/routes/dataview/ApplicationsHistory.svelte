<script lang="ts">
  import * as Table from "$lib/components/ui/table";
  import { Button } from "$lib/components/ui/button";
  import * as DropdownMenu from "$lib/components/ui/dropdown-menu";
  import * as Sheet from "$lib/components/ui/sheet/index";

  import {
    type ApplicationHistoryType,
    ApplicationStatuses,
    baseURL,
    FileTypes,
    FormApplicationTypes,
    UserRoles,
  } from "$lib/helpers";
  import HistorySheet from "../home/components/HistorySheet.svelte";
  import { toast } from "svelte-sonner";
  import * as Dialog from "$lib/components/ui/dialog";
  import * as AlertDialog from "$lib/components/ui/alert-dialog";
  import {
    mapDateToString,
    mapDateToStringNoDate,
    mapTypeToString,
  } from "../home/components/dashboardutils";
  import { goto } from "$app/navigation";
  import {
    adjustmentType,
    applicationData,
    loggedInUser,
    viewUpdatesMade,
  } from "$lib/store";
  import AppStatusTag from "$lib/components/ui/ApplicationStatusTag/AppStatusTag.svelte";
  import { mapStatusStringToStatus } from "$lib/designutils";
  import PatentAssignmentDialog from "./Components/PatentAssignmentDialog.svelte";
  import PatentLicenseDialog from "./Components/PatentLicenseDialog.svelte";
  import DesignLicenseDialog from "./Components/DesignLicenseDialog.svelte";
  import PatentMergerDialog from "./Components/PatentMergerDialog.svelte";
  import PatentMortgageDialog from "./Components/PatentMortgageDialog.svelte";
  import PatentCTCDialog from "./Components/PatentCTCDialog.svelte";
  import DesignCTCDialog from "./Components/DesignCTCDialog.svelte";
  import TrademarkCTCDialog from "./Components/TrademarkCTCDialog.svelte";
  import PatentAmendmentDialog from "./Components/PatentAmendmentDialog.svelte";
  import DesignAmendmentDialog from "./Components/DesignAmendmentDialog.svelte";
  import DesignMortgageDialog from "./Components/DesignMortgageDialog.svelte";
  import DesignAssignmentDialog from "./Components/DesignAssignmentDialog.svelte";
  import DesignMergerDialog from "./Components/DesignMergerDialog.svelte";
  import OwnershipHistoryDialog from "./Components/OwnershipHistoryDialog.svelte";
  import OfflineRenewalDialog from "./Components/OfflineRenewalDialog.svelte";
  import { authFetch } from "$lib/utils/authFetch";
  import { MapTradeMarkClass } from "$lib/constants";
  import CompletePaymentAction from "$lib/components/CompletePaymentAction.svelte";
  import { openLetter, LETTER_GENERIC_MESSAGE } from "$lib/utils/openLetter";
  import Check from "lucide-svelte/icons/check";
  import ChevronDown from "lucide-svelte/icons/chevron-down";
  import CircleAlert from "lucide-svelte/icons/circle-alert";
  import Eye from "lucide-svelte/icons/eye";
  import FileCheck from "lucide-svelte/icons/file-check";
  import FileText from "lucide-svelte/icons/file-text";
  import LoaderCircle from "lucide-svelte/icons/loader-circle";
  import Upload from "lucide-svelte/icons/upload";
  import DetailField from "./Components/DetailField.svelte";

  // Variables
  // ======================
  export let allApplications: ApplicationHistoryType[];
  export let fileData: any;
  export let showMissingDetailsForm: () => {};
  let selectedApplication: ApplicationHistoryType | null = null;
  let showStatusHistory: boolean = false;
  let historyComponent: typeof HistorySheet | null = null;
  let isNewStatusLoading: boolean = false;
  let historyData: any = {};
  let newStatus: string | null = null;
  let showAlertDialog: boolean = false;
  let newStatusContent: number | null = null;
  let showUpdateStatusForm: boolean = false;
  let newStatusReason: string | null = null;
  let newStatusAttachment: File | null = null;
  let showRecordalDialog = false;
  let recordalData: any = null;
  let recordalLoading = false;
  let remita_confirmation = "checking";
  let amount = "";
  let paymentDate = "";
  let status = "";
  let validateRRR = "";
  let paymentDescription = "";
  let manualUpdate: ApplicationHistoryType | null = null;
  let showManualUpdate = false;
  let updateCert = false;
  let reason = "";
  let isCertificate = false;

  // Publication Status Update
  let showPublicationDialog = false;
  let publicationDetails: any = null;
  let publicationLoading = false;
  let publicationError: string | null = null;
  let publicationComment = "";
  let publicationSubmitting = false;
  let publicationFileId = "";

  // Opposition Detail Sheet State
  let selectedOpposition: any = null;
  let showOppositionDetail: boolean = false;
  let oppositionDetailLoading: boolean = false;
  let fileOppositions: any[] = [];
  let activeOppositionIndex: number = 0;

  // Withdrawal Modal State
  let showWithdrawalDialog = false;
  let withdrawalDetails: any = null;
  let withdrawalLoading = false;
  let withdrawalError: string | null = null;
  let withdrawalComment = "";
  let withdrawalSubmitting = false;
  let withdrawalFileId = "";

  // Patent Assignment Modal State
  let showPatentAssignmentDialog = false;
  let patentAssignmentFileId = "";
  let patentAssignmentApplicationId = "";

  // Patent License Modal State
  let showPatentLicenseDialog = false;
  let patentLicenseFileId = "";
  let patentLicenseApplicationId = "";

  // Design License Modal State
  let showDesignLicenseDialog = false;
  let designLicenseFileId = "";
  let designLicenseApplicationId = "";

  // Patent Merger Modal State
  let showPatentMergerDialog = false;
  let patentMergerFileId = "";
  let patentMergerApplicationId = "";

  // Patent Mortgage Modal State
  let showPatentMortgageDialog = false;
  let patentMortgageFileId = "";
  let patentMortgageApplicationId = "";

  // Patent CTC Modal State
  let showPatentCTCDialog = false;
  let patentCTCFileId = "";
  let patentCTCApplicationId = "";

  // Patent Amendment Modal State
  let showPatentAmendmentDialog = false;
  let patentAmendmentFileId = "";
  let patentAmendmentApplicationId = "";

  // Design Amendment Modal State
  let showDesignAmendmentDialog = false;
  let designAmendmentFileId = "";
  let designAmendmentApplicationId = "";

  // Design Mortgage Modal State
  let showDesignMortgageDialog = false;
  let designMortgageFileId = "";
  let designMortgageApplicationId = "";

  // Design Assignment Modal State
  let showDesignAssignmentDialog = false;
  let designAssignmentFileId = "";
  let designAssignmentApplicationId = "";

  // Design Merger Modal State
  let showDesignMergerDialog = false;
  let designMergerFileId = "";
  let designMergerApplicationId = "";

  // Design CTC Modal State
  let showDesignCTCDialog = false;
  let designCTCFileId = "";
  let designCTCApplicationId = "";

  // Trademark CTC Modal State
  let showTrademarkCTCDialog = false;
  let trademarkCTCFileId = "";
  let trademarkCTCApplicationId = "";
  let trademarkCTCStatus: number | null = null;

  // Offline Renewal Dialog State
  let showOfflineRenewalDialog = false;
  let offlineRenewalApplicationId = "";
  let offlineRenewalStatus: number | null = null;

  // Ownership History Modal State
  let showOwnershipHistoryDialog = false;

  function openOwnershipHistoryDialog() {
    showOwnershipHistoryDialog = true;
  }

  // Patent Dialog Statuses
  let patentAssignmentStatus: number | null = null;
  let patentLicenseStatus: number | null = null;
  let designLicenseStatus: number | null = null;
  let patentMergerStatus: number | null = null;
  let patentMortgageStatus: number | null = null;
  let patentCTCStatus: number | null = null;
  let patentAmendmentStatus: number | null = null;
  let designMortgageStatus: number | null = null;
  let designAssignmentStatus: number | null = null;
  let designMergerStatus: number | null = null;
  let designCTCStatus: number | null = null;
  let designAmendmentStatus: number | null = null;

  // Appeal Requests
  let appealDocs: string[] = [];
  let showAppealRequest = false;
  const name = $loggedInUser?.firstName + " " + $loggedInUser?.lastName;

  // ======================
  // Helper Functions
  // ======================
  function showToast(
    type: "success" | "error",
    message: string,
    description?: string,
  ) {
    toast[type](message, {
      description: description || message,
      position: "top-right",
    });
  }

  function firstMeaningfulValue(...values: any[]): any {
    return values.find(
      (value) =>
        value !== null && value !== undefined && String(value).trim() !== "",
    );
  }

  function formatTrademarkClass(value: any, description?: string): string {
    const classNumber = Number(value);
    if (!Number.isFinite(classNumber) || classNumber <= 0) return "—";
    const label = description || MapTradeMarkClass(classNumber);
    return label ? `Class ${classNumber} — ${label}` : `Class ${classNumber}`;
  }

  // GetChangeDataRecordal returns a flat object (oldClass, newClass,
  // oldClassDescription, newAdditionalDescription, ...) while history
  // records nest values under oldValue/newValue, so check both.
  function getReclassificationDetails(data: any) {
    const oldValue = data?.oldValue ?? {};
    const newValue = data?.newValue ?? {};

    return {
      currentClass: firstMeaningfulValue(
        data?.oldClass,
        oldValue.oldClass,
        oldValue.productClass,
        oldValue.class,
        oldValue.trademarkClass,
        fileData?.trademarkClass,
      ),
      currentClassDescription: firstMeaningfulValue(
        data?.oldClassDescription,
        oldValue.oldClassDescription,
      ),
      newClass: firstMeaningfulValue(
        data?.newClass,
        newValue.newClass,
        newValue.class,
        newValue.productClass,
        newValue.trademarkClass,
      ),
      newClassDescription: firstMeaningfulValue(
        data?.newClassDescription,
        newValue.newClassDescription,
      ),
      currentSpecification: firstMeaningfulValue(
        oldValue.additionalDescription,
        oldValue.trademarkSpecification,
        oldValue.specification,
        fileData?.additionalDescription,
        fileData?.trademarkSpecification,
      ),
      newSpecification: firstMeaningfulValue(
        data?.newAdditionalDescription,
        newValue.newAdditionalDescription,
        newValue.additionalDescription,
        newValue.specification,
        newValue.trademarkSpecification,
      ),
    };
  }

  function normalizeAttachmentUrl(value: any): string | null {
    if (!value) return null;
    if (typeof value === "string") {
      const text = value.trim();
      if (!text) return null;
      if (/^(https?:|blob:|data:)/i.test(text)) return text;
      const maybeBase64 = text.match(/^data:([^;]+);base64,(.+)$/i);
      if (maybeBase64) return text;
      if (/^[A-Za-z0-9+/=\r\n]+$/.test(text) && text.length > 100) {
        return `data:application/pdf;base64,${text}`;
      }
      return `${baseURL.replace(/\/$/, "")}/${text.replace(/^\//, "")}`;
    }
    if (typeof value === "object") {
      const directUrl =
        value.url ??
        value.fileUrl ??
        value.documentUrl ??
        value.attachmentUrl ??
        value.link ??
        value.path ??
        value.href ??
        null;
      if (directUrl) return normalizeAttachmentUrl(directUrl);
      const dataValue = value.data ?? value.base64 ?? value.content ?? null;
      if (typeof dataValue === "string")
        return normalizeAttachmentUrl(dataValue);
    }
    return null;
  }

  function getWithdrawalAttachmentUrl(attachment: any): string | null {
    if (Array.isArray(attachment?.url)) return null;
    return normalizeAttachmentUrl(
      attachment?.url ??
        attachment?.fileUrl ??
        attachment?.documentUrl ??
        attachment?.attachmentUrl ??
        attachment?.content ??
        attachment?.data ??
        attachment,
    );
  }

  function getWithdrawalAttachments(details: any, field: string): any[] {
    const fieldAliases: Record<string, string[]> = {
      withdrawalLetterAttachments: [
        "withdrawalLetterAttachments",
        "withdrawalLetter",
        "WithdrawalLetter",
      ],
      supportingDocumentAttachments: [
        "supportingDocumentAttachments",
        "supportingDocuments",
        "SupportingDocuments",
        "withdrawalSupportingDocuments",
      ],
    };
    const attachments = (fieldAliases[field] ?? [field])
      .map((name) => details?.[name])
      .find((value) => Array.isArray(value));
    if (!Array.isArray(attachments)) return [];
    return attachments.flatMap((attachment: any) =>
      Array.isArray(attachment?.url)
        ? attachment.url.map((url: string) => ({ ...attachment, url }))
        : [attachment],
    );
  }

  function getAssignmentAttachmentEntries(
    data: any,
  ): Array<{ label: string; url: string }> {
    const entries: Array<{ label: string; url: string }> = [];
    const visited = new Set<any>();

    const addEntry = (label: string, value: any) => {
      const url = normalizeAttachmentUrl(value);
      if (url) {
        entries.push({ label, url });
      }
    };

    const scanAttachmentSources = (source: any, labelPrefix = "") => {
      if (!source || typeof source !== "object" || visited.has(source)) return;
      visited.add(source);

      const deedCandidates = [
        source.deedOfAgreementUrl,
        source.assignmentDeedUrl,
        source.deedOfAssignmentUrl,
        source.assignmentDeed,
        source.deed,
        source.deedOfAgreement,
        source.assignmentDocumentUrl,
      ];
      const letterCandidates = [
        source.authorizationLetterUrl,
        source.authorizationLetter,
        source.letterOfAuthorizationUrl,
        source.letterOfAuthorization,
        source.authorization,
        source.authorizationDocumentUrl,
      ];

      if (labelPrefix) {
        deedCandidates.forEach((candidate) =>
          addEntry(`${labelPrefix} Assignment Deed`, candidate),
        );
        letterCandidates.forEach((candidate) =>
          addEntry(`${labelPrefix} Authorization Letter`, candidate),
        );
      } else {
        deedCandidates.forEach((candidate) =>
          addEntry("Assignment Deed", candidate),
        );
        letterCandidates.forEach((candidate) =>
          addEntry("Authorization Letter", candidate),
        );
      }

      const attachmentLists = [
        source.attachments,
        source.documents,
        source.files,
        source.uploads,
        source.supportingDocuments,
      ];

      attachmentLists.forEach((list) => {
        if (!Array.isArray(list)) return;
        list.forEach((item: any, index: number) => {
          const url = normalizeAttachmentUrl(item);
          if (url) {
            const label =
              item?.fileName ||
              item?.name ||
              item?.documentName ||
              item?.title ||
              `${labelPrefix || "Attachment"} ${index + 1}`;
            entries.push({ label, url });
          }
        });
      });

      Object.entries(source).forEach(([key, value]) => {
        if (
          typeof value === "string" ||
          (value && typeof value === "object" && !Array.isArray(value))
        ) {
          const isDocumentField =
            /(document|attachment|supporting|deed|authorization|upload)/i.test(
              key,
            );
          if (isDocumentField) {
            addEntry(key, value);
          }
        }

        if (value && typeof value === "object" && !Array.isArray(value)) {
          scanAttachmentSources(value, labelPrefix);
        }
      });
    };

    if (data) {
      // Seed the generic "documentUrl" field first with a friendly label so
      // it wins the URL-based de-dup below instead of showing twice under
      // both a generic key-derived label and this one.
      addEntry("Document", data.documentUrl);

      scanAttachmentSources(data.assignment, "Assignment");
      scanAttachmentSources(data.newValue);
      scanAttachmentSources(data.oldValue);
      scanAttachmentSources(data.data);
      scanAttachmentSources(data.result);
      scanAttachmentSources(data.application);
      scanAttachmentSources(data.recordal);
      scanAttachmentSources(data);

      const legacyNames = [
        [
          "Assignment Deed",
          data.assignmentDeedUrl ??
            data.assignmentDeed ??
            data.deedOfAgreementUrl ??
            data.deedOfAgreement,
        ],
        [
          "Authorization Letter",
          data.authorizationLetterUrl ??
            data.authorizationLetter ??
            data.letterOfAuthorizationUrl ??
            data.letterOfAuthorization,
        ],
      ];
      legacyNames.forEach(([label, value]) => addEntry(String(label), value));
    }

    // De-dupe by URL only: the same underlying file is often discoverable
    // under several different field names, but it's still just one document.
    return entries.filter(
      (entry, index, arr) =>
        arr.findIndex((item) => item.url === entry.url) === index,
    );
  }

  // ======================
  // Opposition Detail Functions
  // ======================
  async function viewOppositionDetail(fileNumber: string) {
    oppositionDetailLoading = true;
    fileOppositions = [];
    activeOppositionIndex = 0;
    try {
      const res = await authFetch(
        `${baseURL}/api/opposition/getOppositionDetail?fileNumber=${fileNumber}`,
      );
      if (res.ok) {
        const json = await res.json();
        const data = json.opposition ?? json.data ?? json;
        if (Array.isArray(data)) {
          fileOppositions = data.sort(
            (a: any, b: any) =>
              new Date(a.date ?? a.oppositionDate ?? 0).getTime() -
              new Date(b.date ?? b.oppositionDate ?? 0).getTime(),
          );
        } else {
          fileOppositions = [data];
        }
        selectedOpposition = fileOppositions[0];
        showOppositionDetail = true;
      } else {
        showToast("error", "Failed to fetch opposition details");
      }
    } catch (error) {
      console.error("Fetch opposition detail error:", error);
      showToast("error", "An error occurred while fetching opposition details");
    } finally {
      oppositionDetailLoading = false;
    }
  }

  function switchOpposition(index: number) {
    activeOppositionIndex = index;
    selectedOpposition = fileOppositions[index];
  }

  // ======================
  // History Functions
  // ======================
  async function ViewHistory(application: ApplicationHistoryType) {
    selectedApplication = application;
    if (!historyComponent) {
      historyComponent = (
        await import("../home/components/HistorySheet.svelte")
      ).default;
    }

    historyData = {
      title: "Status History",
      description: "Application status changes",
      dataList: application.statusHistory,
      onclose: () => {
        showStatusHistory = false;
        historyData = {};
      },
      isVisible: true,
    };

    showStatusHistory = true;
  }

  // ======================
  // Payment Functions
  // ======================
  function clearPaymentDetails() {
    amount = "";
    paymentDate = "";
    status = "";
    paymentDescription = "";
  }

  function resetPaymentActions() {
    showManualUpdate = false;
    updateCert = false;
  }

  function setPaymentActionsForStatus(
    application: ApplicationHistoryType,
    paymentStatus: string,
  ) {
    resetPaymentActions();
    if (paymentStatus !== "00") return;

    if (application.currentStatus === ApplicationStatuses.AwaitingPayment) {
      showManualUpdate = true;
      return;
    }

    if (
      application.currentStatus === ApplicationStatuses.AwaitingCertification ||
      application.currentStatus === ApplicationStatuses.Publication
    ) {
      updateCert = true;
    }
  }

  async function checkPayment(
    application: ApplicationHistoryType,
    id: string | null,
  ) {
    if (!id) {
      showToast("error", "No Remita ID available");
      return;
    }

    isCertificate =
      fileData.applicationHistory[0].certificatePaymentId === id ||
      application.applicationType === FormApplicationTypes.Certification;
    manualUpdate = application;
    validateRRR = id;
    remita_confirmation = "checking";
    showAlertDialog = true;

    try {
      const response = await authFetch(
        `${baseURL}/api/payments/check?id=${id}`,
      );
      if (!response.ok) throw new Error("Payment check failed");

      const text = await response.text();
      if (!text) {
        showToast("error", "No payment information returned");
        remita_confirmation = "verify_update";
        clearPaymentDetails();
        resetPaymentActions();
        return;
      }

      let result: any;
      try {
        result = JSON.parse(text);
      } catch {
        showToast("error", "Invalid response from payment service");
        remita_confirmation = "verify_update";
        clearPaymentDetails();
        resetPaymentActions();
        return;
      }

      ({
        amount,
        paymentDate,
        status,
        paymentDesc: paymentDescription,
      } = result);
      remita_confirmation = "verify_update";
      setPaymentActionsForStatus(application, status);
    } catch (error) {
      console.error("Payment check error:", error);
      showToast("error", "Failed to verify payment");
      remita_confirmation = "failed";
    }
  }

  async function updateCertPaymentStatus(paymentId: string, fileId: string) {
    try {
      const result = await authFetch(
        `${baseURL}/api/files/UpdateCertificatePaymentStatus?fileId=${fileId}&rrr=${paymentId}`,
        { method: "POST" },
      );
      if (result.ok) {
        toast.success("Certificate status updated successfully");
        updateCert = false;
      } else {
        toast.error("Failed to update certificate status");
      }
    } catch (error) {
      console.error("Certificate status update error:", error);
    }
  }

  async function updateManual() {
    remita_confirmation = "checking";
    try {
      const res = await authFetch(
        `${baseURL}/api/files/ManualUpdate?fileId=${fileData.fileId}&applicationId=${manualUpdate?.id}&userId=${$loggedInUser?.creatorId}&userName=${name}&isCertificate=${isCertificate}`,
        { method: "POST" },
      );

      if (!res.ok) {
        // try to read error message if provided
        const txt = await res.text().catch(() => "");
        let msg = "Manual update failed";
        try {
          const jsonErr = txt ? JSON.parse(txt) : null;
          msg = jsonErr?.message || txt || msg;
        } catch {
          msg = txt || msg;
        }
        showToast("error", "Failed to Update Application");
        remita_confirmation = "failed";
        return;
      }

      // safe parse: some endpoints return empty body (204) -> avoid json() error
      const text = await res.text().catch(() => "");
      if (text) {
        try {
          const updatedData = JSON.parse(text);
          applicationData.set(updatedData);
        } catch (err) {
          console.warn("Manual update: response not JSON:", err);
        }
      } else {
        // no body but OK response — treat as success
        showToast("success", "Manual update completed");
      }
      remita_confirmation = "success";
    } catch (error) {
      console.error("Manual update error:", error);
      showToast("error", "Manual update failed");
      remita_confirmation = "failed";
    }
  }

  // Letter Generation

  async function generateLetter(
    application: ApplicationHistoryType,
    appType: number,
    letterType: number,
  ) {
    if (application.applicationType !== appType) {
      showMissingDetailsForm();
      return;
    }

    try {
      await openLetter({
        fileId: fileData.fileId,
        letterType,
        applicationId: application.id,
      });
    } catch (error) {
      showToast(
        "error",
        error instanceof Error ? error.message : LETTER_GENERIC_MESSAGE,
      );
    }
  }

  // Specific letter generators
  const certificate = (app: ApplicationHistoryType) =>
    generateLetter(app, 0, 3);
  const renewalCertificate = (app: ApplicationHistoryType) =>
    generateLetter(app, 1, 7);

  // ======================
  // Recordal Functions
  // ======================

  async function viewRecordalData(application: ApplicationHistoryType) {
    selectedApplication = application;
    showRecordalDialog = true;
    recordalLoading = true;

    // Seed with whatever the history record itself already has (oldValue/
    // newValue) so the details still render even if the dedicated
    // Get<Type>Application lookup below fails or can't find a linked
    // document (e.g. entries created via the admin fallback, which don't
    // share an id with the recordal's own document-storage entity).
    const historyOldValue = (application as any)?.oldValue || {};
    const historyNewValue = (application as any)?.newValue || {};
    recordalData = { oldValue: historyOldValue, newValue: historyNewValue };

    try {
      let endpoint = "";
      switch (application.applicationType) {
        case FormApplicationTypes.Merger:
          endpoint = `/api/files/GetMergerApplication`;
          break;
        case FormApplicationTypes.RegisteredUser:
          endpoint = `/api/files/GetRegUserApplication`;
          break;
        case FormApplicationTypes.Assignment:
          endpoint = `/api/files/GetAssignmentApplication`;
          break;
        case FormApplicationTypes.ChangeOfName:
        case FormApplicationTypes.Reclassification:
        case FormApplicationTypes.ChangeOfAddress:
          endpoint = `/api/files/GetChangeDataRecordal`;
          break;
        case FormApplicationTypes.ClericalUpdate:
        case FormApplicationTypes.Amendment:
          endpoint = `/api/files/GetClericalUpdateApp`;
          break;
        default:
          showToast("error", "Invalid application type");
          showRecordalDialog = false;
          return;
      }

      const lookupAppId = historyNewValue?.recordalAppId || application.id;
      const response = await authFetch(
        `${baseURL}${endpoint}?fileId=${fileData.fileId}&appId=${lookupAppId}`,
      );

      const applyResponseData = (responseData: any) => {
        const responseNewValue = responseData?.newValue || {};
        recordalData = {
          ...responseData,
          oldValue: { ...historyOldValue, ...(responseData?.oldValue || {}) },
          newValue: {
            ...historyNewValue,
            ...responseNewValue,
            attachments: responseNewValue.attachments?.length
              ? responseNewValue.attachments
              : historyNewValue.attachments,
          },
        };
      };

      if (response.ok) {
        applyResponseData(await response.json());
      } else if (!historyNewValue?.recordalAppId) {
        // Older entries created before we started saving the real recordal
        // id never got one saved — try asking the backend for this file's
        // records without an appId, and match the right one back by name/
        // date so old entries can still recover their real data/document.
        try {
          const listResponse = await authFetch(
            `${baseURL}${endpoint}?fileId=${fileData.fileId}`,
          );
          if (listResponse.ok) {
            const listData = await listResponse.json();
            const candidates: any[] = Array.isArray(listData)
              ? listData
              : [listData];
            const matchesHistory = (candidate: any) => {
              const nv = candidate?.newValue || candidate;
              const nameMatch =
                historyNewValue?.name &&
                nv?.name &&
                String(nv.name).trim().toLowerCase() ===
                  String(historyNewValue.name).trim().toLowerCase();
              const emailMatch =
                historyNewValue?.email &&
                nv?.email &&
                String(nv.email).trim().toLowerCase() ===
                  String(historyNewValue.email).trim().toLowerCase();
              return Boolean(nameMatch || emailMatch);
            };
            const matched =
              candidates.find(matchesHistory) ??
              (candidates.length === 1 ? candidates[0] : null);
            if (matched) {
              applyResponseData(matched);
            }
          }
        } catch (recoveryError) {
          console.error("Recordal recovery attempt failed:", recoveryError);
        }
      }
    } catch (error) {
      console.error("Recordal data error:", error);
      showToast("error", "Failed to fetch recordal data");
    } finally {
      recordalLoading = false;
    }
  }

  async function approveRecordal(
    endpoint: string,
    application: ApplicationHistoryType,
    successMessage: string,
  ) {
    try {
      const body = {
        fileId: fileData?.fileId,
        appId: application.id,
        reason: reason,
        userId: $loggedInUser?.id,
      };

      const res = await authFetch(`${baseURL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        showToast("success", successMessage);
        showRecordalDialog = false;
        location.reload();
      }
    } catch (error) {
      console.error(`Approval error: ${error}`);
      showToast("error", "Approval failed");
    }
  }
  async function approveAmendment(application: ApplicationHistoryType) {
    try {
      const body = {
        fileId: fileData?.fileId,
        appId: application.id,
        reason: reason,
        userId: $loggedInUser?.id,
      };

      const res = await authFetch(`${baseURL}/api/opposition/TreatAmendment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        showToast("success", "Amendment approved successfully");
        showRecordalDialog = false;
        location.reload();
      }
    } catch (error) {
      console.error("Amendment approval error:", error);
      showToast("error", "Failed to approve amendment");
    }
  }
  async function denyRecordal(application: ApplicationHistoryType) {
    try {
      const body = {
        fileId: fileData?.fileId,
        appId: application.id,
        reason: reason,
        userId: $loggedInUser?.id,
      };

      const res = await authFetch(`${baseURL}/api/files/DenyRecordal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        showToast("success", "Recordal rejected successfully");
        showRecordalDialog = false;
      }
    } catch (error) {
      console.error("Recordal denial error:", error);
      showToast("error", "Failed to deny recordal");
    }
  }
  let currentAppeal: { fileNumber: string; applicationId: string } | null =
    null;

  async function viewAppeal(application: ApplicationHistoryType) {
    selectedApplication = application;
    try {
      const response = await authFetch(
        `${baseURL}/api/files/getappeal?fileId=${fileData.fileId}&appId=${application.id}`,
      );

      if (response.ok) {
        const data = await response.json();
        appealDocs = data.appealDocs || [];
        currentAppeal = {
          fileNumber: fileData.fileId,
          applicationId: application.id,
        };
        showAppealRequest = true;
      } else {
        showToast("error", "Failed to fetch appeal details");
      }
    } catch (error) {
      console.error("Fetch appeal error:", error);
      showToast("error", "An error occurred while fetching appeal details");
    }
  }
  // New variables for appeal treatment
  let appealReason = "";
  let appealReasonError = "";
  let submittingAppeal = false;
  let isApproving = false;

  function validateReason(): boolean {
    if (!appealReason?.trim()) {
      appealReasonError = "Reason is required";
      return false;
    }
    if (appealReason.trim().length < 10) {
      appealReasonError = "Reason must be at least 10 characters";
      return false;
    }
    appealReasonError = "";
    return true;
  }

  async function handleApproveAppeal(application: ApplicationHistoryType) {
    if (!validateReason()) return;
    isApproving = true;
    submittingAppeal = true;

    try {
      const response = await authFetch(`${baseURL}/api/files/treat-appeal`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fileNumber: fileData.fileId,
          applicationId: currentAppeal?.applicationId,
          reason: appealReason.trim(),
          isApproved: true,
          userId: $loggedInUser?.id ?? $loggedInUser?.creatorId,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.message || "Failed to approve appeal");
      }

      const result = await response.json();

      if (result) {
        toast.success("Appeal approved successfully", {
          description:
            "The application status has been updated to Publication.",
        });
        showAppealRequest = false;
        appealReason = "";
        appealReasonError = "";

        // Refresh your data or emit an event
        // Example: dispatch('appealTreated', { approved: true });
      } else {
        toast.error("No changes were made", {
          description: "The appeal may have already been processed.",
        });
      }
    } catch (error) {
      console.error("Error approving appeal:", error);
      toast.error("Failed to approve appeal", {
        description:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred",
      });
    } finally {
      submittingAppeal = false;
      isApproving = false;
    }
  }

  async function handleDenyAppeal(application: ApplicationHistoryType) {
    if (!validateReason()) return;

    isApproving = false;
    submittingAppeal = true;

    try {
      const response = await authFetch(`${baseURL}/api/files/treat-appeal`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fileNumber: fileData.fileId,
          applicationId: currentAppeal?.applicationId,
          reason: appealReason.trim(),
          isApproved: false,
          userId: $loggedInUser?.id ?? $loggedInUser?.creatorId,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.message || "Failed to deny appeal");
      }

      const result = await response.json();

      if (result) {
        toast.success("Appeal denied", {
          description: "The application status has been updated to Rejected.",
        });
        showAppealRequest = false;
        appealReason = "";
        appealReasonError = "";

        // Refresh your data or emit an event
        // Example: dispatch('appealTreated', { approved: false });
      } else {
        toast.error("No changes were made", {
          description: "The appeal may have already been processed.",
        });
      }
    } catch (error) {
      console.error("Error denying appeal:", error);
      toast.error("Failed to deny appeal", {
        description:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred",
      });
    } finally {
      submittingAppeal = false;
    }
  }

  // Reset form when dialog closes
  $: if (!showAppealRequest) {
    appealReason = "";
    appealReasonError = "";
    submittingAppeal = false;
    isApproving = false;
  }
  // Specific approval handlers
  const approveMerger = (app: ApplicationHistoryType) =>
    approveRecordal(
      "/api/files/ApproveMerger",
      app,
      "Merger approved successfully",
    );

  const approveRegUser = (app: ApplicationHistoryType) =>
    approveRecordal(
      "/api/files/ApproveRegisteredUser",
      app,
      "Registered user approved successfully",
    );

  const approveAssignment = (app: ApplicationHistoryType) =>
    approveRecordal(
      "/api/files/ApproveAssignment",
      app,
      "Assignment approved successfully",
    );

  const approveChangeDataRecordal = (app: ApplicationHistoryType) =>
    approveRecordal(
      "/api/files/ApproveChangeDataRecordal",
      app,
      "Change of Applicant Information approved successfully",
    );

  // ======================
  // Status Management
  // ======================
  function changeStatus(application: ApplicationHistoryType) {
    selectedApplication = application;
    showUpdateStatusForm = true;
  }

  function handleStatusAttachmentChange(
    e: Event & { currentTarget: EventTarget & HTMLInputElement },
  ) {
    newStatusAttachment = e.currentTarget.files?.[0] ?? null;
  }

  // ======================
  // Status Transition Rules
  // ======================
  // Returns the list of status option *names* (keys of ApplicationStatuses)
  // that make sense as the next status for the given application, based on
  // its type and current status. Falls back to all statuses when no specific
  // rule matches so admins are never blocked.
  function getAvailableStatuses(app: ApplicationHistoryType | null): string[] {
    const allStatusNames = Object.keys(ApplicationStatuses).filter((x) =>
      isNaN(parseInt(x)),
    );
    const toNames = (values: ApplicationStatuses[]): string[] =>
      values
        .map((v) => ApplicationStatuses[v])
        .filter((n): n is string => typeof n === "string");

    if (!app || app.currentStatus == null || app.applicationType == null) {
      return allStatusNames;
    }

    const type = app.applicationType;
    const current = app.currentStatus;

    // Recordal-style flows (Assignment, RegisteredUser, Merger, ChangeOfName,
    // ChangeOfAddress, ClericalUpdate, Amendment, License, Mortgage,
    // CertifiedTrueCopy, Reclassification)
    const recordalTypes = new Set<number>([
      FormApplicationTypes.Assignment,
      FormApplicationTypes.RegisteredUser,
      FormApplicationTypes.Merger,
      FormApplicationTypes.ChangeOfName,
      FormApplicationTypes.ChangeOfAddress,
      FormApplicationTypes.ClericalUpdate,
      FormApplicationTypes.Amendment,
      FormApplicationTypes.License,
      FormApplicationTypes.Mortgage,
      FormApplicationTypes.CertifiedTrueCopy,
      FormApplicationTypes.Reclassification,
    ]);
    if (recordalTypes.has(type)) {
      switch (current) {
        case ApplicationStatuses.AwaitingPayment:
          return toNames([
            ApplicationStatuses.AwaitingRecordalProcess,
            ApplicationStatuses.Rejected,
          ]);
        case ApplicationStatuses.AwaitingRecordalProcess:
        case ApplicationStatuses.AwaitingApproval:
          return toNames([
            ApplicationStatuses.Approved,
            ApplicationStatuses.Rejected,
          ]);
        case ApplicationStatuses.Approved:
        case ApplicationStatuses.Rejected:
          return toNames([
            ApplicationStatuses.AwaitingApproval,
            ApplicationStatuses.AwaitingRecordalProcess,
          ]);
      }
    }

    // New application flow (Trademark / Patent / Design new filings)
    if (type === FormApplicationTypes.NewApplication) {
      switch (current) {
        // case ApplicationStatuses.AwaitingPayment:
        //   return toNames([
        //     ApplicationStatuses.AwaitingSearch,
        //     ApplicationStatuses.Rejected,
        //   ]);
        case ApplicationStatuses.AwaitingSearch:
          return toNames([ApplicationStatuses.Rejected]);
        case ApplicationStatuses.AwaitingExaminer:
          return toNames([
            ApplicationStatuses.AwaitingSearch,
            ApplicationStatuses.Re_conduct,
            ApplicationStatuses.Rejected,
          ]);
        case ApplicationStatuses.FormalityFail:
          return toNames([
            ApplicationStatuses.AwaitingSearch,
            ApplicationStatuses.Rejected,
          ]);
        case ApplicationStatuses.Active:
          return toNames([
            ApplicationStatuses.AwaitingSearch,
            ApplicationStatuses.AwaitingExaminer,
            ApplicationStatuses.Re_conduct,
            ApplicationStatuses.AwaitingCertificateConfirmation,
            ApplicationStatuses.Publication,
            ApplicationStatuses.Opposition,
            ApplicationStatuses.Rejected,
          ]);
        case ApplicationStatuses.Publication:
          return toNames([
            ApplicationStatuses.AwaitingSearch,
            ApplicationStatuses.AwaitingExaminer,
            ApplicationStatuses.Re_conduct,
            ApplicationStatuses.Rejected,
          ]);
        case ApplicationStatuses.Opposition:
          return toNames([
            ApplicationStatuses.AwaitingSearch,
            ApplicationStatuses.AwaitingExaminer,
            ApplicationStatuses.Publication,
            ApplicationStatuses.Re_conduct,
            ApplicationStatuses.Rejected,
          ]);
        case ApplicationStatuses.AwaitingCertificateConfirmation:
        case ApplicationStatuses.AwaitingCertification:
          return toNames([
            ApplicationStatuses.AwaitingSearch,
            ApplicationStatuses.AwaitingExaminer,
            ApplicationStatuses.Publication,
            ApplicationStatuses.Opposition,
            ApplicationStatuses.Re_conduct,
            ApplicationStatuses.Rejected,
          ]);
      }
    }

    // Renewal flow
    if (type === FormApplicationTypes.LicenseRenewal) {
      switch (current) {
        case ApplicationStatuses.AwaitingPayment:
          return toNames([
            ApplicationStatuses.PendingRenewal,
            ApplicationStatuses.Rejected,
          ]);
        case ApplicationStatuses.PendingRenewal:
        case ApplicationStatuses.AwaitingRenewalConfirmation:
          return toNames([
            ApplicationStatuses.Approved,
            ApplicationStatuses.Rejected,
          ]);
      }
    }

    // Opposition flow
    if (type === FormApplicationTypes.NewOpposition) {
      switch (current) {
        case ApplicationStatuses.NewOpposition:
          return toNames([
            ApplicationStatuses.AwaitingCounter,
            ApplicationStatuses.Withdrawn,
          ]);
        case ApplicationStatuses.AwaitingCounter:
        case ApplicationStatuses.RequestWithdrawal:
          return toNames([
            ApplicationStatuses.StatutoryDeclaration,
            ApplicationStatuses.Withdrawn,
          ]);
        case ApplicationStatuses.StatutoryDeclaration:
          return toNames([
            ApplicationStatuses.AwaitingResolution,
            ApplicationStatuses.Resolved,
          ]);
      }
    }

    // Appeal flow
    if (type === FormApplicationTypes.AppealRequest) {
      if (current === ApplicationStatuses.AppealRequest) {
        return toNames([
          ApplicationStatuses.Publication,
          ApplicationStatuses.Rejected,
        ]);
      }
    }

    // Publication status update
    if (type === FormApplicationTypes.PublicationStatusUpdate) {
      if (current === ApplicationStatuses.AwaitingStatusUpdate) {
        return toNames([
          ApplicationStatuses.Publication,
          ApplicationStatuses.Rejected,
        ]);
      }
    }

    // Withdrawal request
    if (type === FormApplicationTypes.WithdrawalRequest) {
      if (
        current === ApplicationStatuses.WithdrawalRequested ||
        current === ApplicationStatuses.RequestWithdrawal
      ) {
        return toNames([
          ApplicationStatuses.WithdrawalApproved,
          ApplicationStatuses.Rejected,
        ]);
      }
    }

    // Fallback: no specific rule — allow any status.
    return allStatusNames;
  }

  async function confirmChange() {
    isNewStatusLoading = true;

    try {
      if (!selectedApplication) {
        showToast("error", "No application selected");
        isNewStatusLoading = false;
        return;
      }
      if (!$loggedInUser) {
        showToast("error", "User not logged in");
        isNewStatusLoading = false;
        return;
      }

      const formData = new FormData();
      formData.append("fileId", String(fileData.id));
      formData.append("applicationId", String(selectedApplication.id));
      formData.append(
        "applicationType",
        String(selectedApplication.applicationType ?? ""),
      );
      formData.append(
        "beforeStatus",
        String(selectedApplication.currentStatus ?? ""),
      );
      formData.append(
        "afterStatus",
        String(mapStatusStringToStatus(String(newStatus ?? ""))),
      );
      formData.append("reason", newStatusReason ?? "");
      formData.append(
        "userId",
        String($loggedInUser?.id ?? $loggedInUser?.creatorId ?? ""),
      );
      formData.append("userName", name);
      if (newStatusAttachment) {
        formData.append(
          "attachment",
          newStatusAttachment,
          newStatusAttachment.name,
        );
      }

      const response = await authFetch(
        `${baseURL}/api/files/AdminUpdateApplication`,
        {
          method: "POST",
          body: formData,
        },
      );

      if (response.ok) {
        const latestData = await response.json();
        fileData = latestData;
        applicationData.set(latestData);
        newStatusContent = 2;
      } else {
        showToast("error", "Failed to update application status");
      }
    } catch (error) {
      console.error("Status change error:", error);
      showToast("error", "Failed to update application status");
    } finally {
      isNewStatusLoading = false;
    }
  }

  function viewDataUpdateApplication(application: ApplicationHistoryType) {
    viewUpdatesMade.set(application);
    adjustmentType.set(3);
    applicationData.set(fileData);
    goto(`/updatesmade?id=${fileData.id}`);
  }

  async function openPublicationDialog(fileId: string, applicationId: string) {
    publicationLoading = true;
    publicationError = null;
    publicationDetails = null;
    publicationComment = "";
    publicationFileId = fileId;
    showPublicationDialog = true;
    try {
      const res = await authFetch(
        `${baseURL}/api/files/publication-details/${encodeURIComponent(fileId)}`,
      );
      if (!res.ok) throw new Error("Could not fetch details");
      publicationDetails = await res.json();
    } catch (e) {
      const err = e as Error;
      publicationError = err.message || "Error loading details";
    } finally {
      publicationLoading = false;
    }
  }

  async function handlePublicationDecision(approve: boolean) {
    publicationSubmitting = true;
    try {
      const res = await authFetch(
        `${baseURL}/api/files/PublicationStatusDecision`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            FileId: publicationFileId,
            Approve: approve,
            Comment: publicationComment,
            UserId: $loggedInUser?.id ?? $loggedInUser?.creatorId,
          }),
        },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed");
      toast.success(data.message);
      showPublicationDialog = false;
      // Optionally refresh data here
    } catch (e) {
      const err = e as Error;
      publicationError = err.message || "Error submitting decision";
    } finally {
      publicationSubmitting = false;
    }
  }

  // Fetch withdrawal details
  async function openWithdrawalDialog(fileId: string, applicationId: string) {
    withdrawalLoading = true;
    withdrawalError = null;
    withdrawalDetails = null;
    withdrawalComment = "";
    withdrawalFileId = fileId;
    showWithdrawalDialog = true;
    try {
      const res = await authFetch(
        `${baseURL}/api/files/withdrawal-details/${encodeURIComponent(fileId)}`,
      );
      if (!res.ok) {
        // Keep the existing history record visible while the details endpoint is unavailable.
        withdrawalDetails = {
          ...(allApplications.find((history) => history.id === applicationId) ??
            {}),
          fileId,
        };
        withdrawalError = null;
      } else {
        withdrawalDetails = await res.json();
      }
    } catch (e) {
      const err = e as Error;
      withdrawalError = err.message || "Error loading details";
    } finally {
      withdrawalLoading = false;
    }
  }

  // Approve/Reject withdrawal
  async function handleWithdrawalDecision(approve: boolean) {
    withdrawalSubmitting = true;
    try {
      const res = await authFetch(
        `${baseURL}/api/files/withdrawalrequestdecision`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            FileId: withdrawalFileId,
            Approve: approve,
            Comment: withdrawalComment,
            UserId: $loggedInUser?.id ?? $loggedInUser?.creatorId,
          }),
        },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed");
      toast.success(data.message);
      showWithdrawalDialog = false;
      setTimeout(() => {
        location.reload();
      }, 3000); // Wait 3 seconds before reloading
      // Optionally refresh data here
    } catch (e) {
      const err = e as Error;
      withdrawalError = err.message || "Error submitting decision";
    } finally {
      withdrawalSubmitting = false;
    }
  }

  type DialogStateSetter = {
    setFileId: (value: string) => void;
    setApplicationId: (value: string) => void;
    setStatus: (value: number | null) => void;
    setOpen: (value: boolean) => void;
  };

  function openStatusDialog(
    fileId: string,
    applicationId: string,
    status: number,
    setters: DialogStateSetter,
  ) {
    setters.setFileId(fileId);
    setters.setApplicationId(applicationId);
    setters.setStatus(status);
    setters.setOpen(true);
  }

  // Open patent assignment dialog
  function openPatentAssignmentDialog(
    fileId: string,
    applicationId: string,
    status: number,
  ) {
    openStatusDialog(fileId, applicationId, status, {
      setFileId: (value) => (patentAssignmentFileId = value),
      setApplicationId: (value) => (patentAssignmentApplicationId = value),
      setStatus: (value) => (patentAssignmentStatus = value),
      setOpen: (value) => (showPatentAssignmentDialog = value),
    });
  }

  // Open patent license dialog
  function openPatentLicenseDialog(
    fileId: string,
    applicationId: string,
    status: number,
  ) {
    openStatusDialog(fileId, applicationId, status, {
      setFileId: (value) => (patentLicenseFileId = value),
      setApplicationId: (value) => (patentLicenseApplicationId = value),
      setStatus: (value) => (patentLicenseStatus = value),
      setOpen: (value) => (showPatentLicenseDialog = value),
    });
  }

  // Open design license dialog
  function openDesignLicenseDialog(
    fileId: string,
    applicationId: string,
    status: number,
  ) {
    openStatusDialog(fileId, applicationId, status, {
      setFileId: (value) => (designLicenseFileId = value),
      setApplicationId: (value) => (designLicenseApplicationId = value),
      setStatus: (value) => (designLicenseStatus = value),
      setOpen: (value) => (showDesignLicenseDialog = value),
    });
  }

  // Open patent merger dialog
  function openPatentMergerDialog(
    fileId: string,
    applicationId: string,
    status: number,
  ) {
    openStatusDialog(fileId, applicationId, status, {
      setFileId: (value) => (patentMergerFileId = value),
      setApplicationId: (value) => (patentMergerApplicationId = value),
      setStatus: (value) => (patentMergerStatus = value),
      setOpen: (value) => (showPatentMergerDialog = value),
    });
  }

  // Open design merger dialog
  function openDesignMergerDialog(
    fileId: string,
    applicationId: string,
    status: number,
  ) {
    openStatusDialog(fileId, applicationId, status, {
      setFileId: (value) => (designMergerFileId = value),
      setApplicationId: (value) => (designMergerApplicationId = value),
      setStatus: (value) => (designMergerStatus = value),
      setOpen: (value) => (showDesignMergerDialog = value),
    });
  }

  // Open patent mortgage dialog
  function openPatentMortgageDialog(
    fileId: string,
    applicationId: string,
    status: number,
  ) {
    openStatusDialog(fileId, applicationId, status, {
      setFileId: (value) => (patentMortgageFileId = value),
      setApplicationId: (value) => (patentMortgageApplicationId = value),
      setStatus: (value) => (patentMortgageStatus = value),
      setOpen: (value) => (showPatentMortgageDialog = value),
    });
  }

  // Open design assignment dialog
  function openDesignAssignmentDialog(
    fileId: string,
    applicationId: string,
    status: number,
  ) {
    openStatusDialog(fileId, applicationId, status, {
      setFileId: (value) => (designAssignmentFileId = value),
      setApplicationId: (value) => (designAssignmentApplicationId = value),
      setStatus: (value) => (designAssignmentStatus = value),
      setOpen: (value) => (showDesignAssignmentDialog = value),
    });
  }

  // Open design mortgage dialog
  function openDesignMortgageDialog(
    fileId: string,
    applicationId: string,
    status: number,
  ) {
    openStatusDialog(fileId, applicationId, status, {
      setFileId: (value) => (designMortgageFileId = value),
      setApplicationId: (value) => (designMortgageApplicationId = value),
      setStatus: (value) => (designMortgageStatus = value),
      setOpen: (value) => (showDesignMortgageDialog = value),
    });
  }

  // Open design CTC dialog
  function openDesignCTCDialog(
    fileId: string,
    applicationId: string,
    status: number,
  ) {
    openStatusDialog(fileId, applicationId, status, {
      setFileId: (value) => (designCTCFileId = value),
      setApplicationId: (value) => (designCTCApplicationId = value),
      setStatus: (value) => (designCTCStatus = value),
      setOpen: (value) => (showDesignCTCDialog = value),
    });
  }

  // Open patent CTC dialog
  function openPatentCTCDialog(
    fileId: string,
    applicationId: string,
    status: number,
  ) {
    openStatusDialog(fileId, applicationId, status, {
      setFileId: (value) => (patentCTCFileId = value),
      setApplicationId: (value) => (patentCTCApplicationId = value),
      setStatus: (value) => (patentCTCStatus = value),
      setOpen: (value) => (showPatentCTCDialog = value),
    });
  }

  // Open trademark CTC dialog
  function openTrademarkCTCDialog(
    fileId: string,
    applicationId: string,
    status: number,
  ) {
    openStatusDialog(fileId, applicationId, status, {
      setFileId: (value) => (trademarkCTCFileId = value),
      setApplicationId: (value) => (trademarkCTCApplicationId = value),
      setStatus: (value) => (trademarkCTCStatus = value),
      setOpen: (value) => (showTrademarkCTCDialog = value),
    });
  }

  function openOfflineRenewalDialog(applicationId: string, status: number) {
    offlineRenewalApplicationId = applicationId;
    offlineRenewalStatus = status;
    showOfflineRenewalDialog = true;
  }

  // Open design amendment dialog
  function openDesignAmendmentDialog(
    fileId: string,
    applicationId: string,
    status: number,
  ) {
    openStatusDialog(fileId, applicationId, status, {
      setFileId: (value) => (designAmendmentFileId = value),
      setApplicationId: (value) => (designAmendmentApplicationId = value),
      setStatus: (value) => (designAmendmentStatus = value),
      setOpen: (value) => (showDesignAmendmentDialog = value),
    });
  }

  // Open patent amendment dialog
  function openPatentAmendmentDialog(
    fileId: string,
    applicationId: string,
    status: number,
  ) {
    openStatusDialog(fileId, applicationId, status, {
      setFileId: (value) => (patentAmendmentFileId = value),
      setApplicationId: (value) => (patentAmendmentApplicationId = value),
      setStatus: (value) => (patentAmendmentStatus = value),
      setOpen: (value) => (showPatentAmendmentDialog = value),
    });
  }

  // ======================
  // Presentation
  // ======================
  const primaryButton = "bg-green-700 text-white hover:bg-green-800";
  const linkButton =
    "gap-1.5 text-green-800 hover:bg-green-100 hover:text-green-900";
  const dialogClass =
    "flex max-h-[90vh] w-11/12 flex-col gap-0 overflow-hidden border-0 p-0 sm:rounded-xl";
  const panelClass = "rounded-lg bg-muted/60 p-4";
  const sectionLabel =
    "text-xs font-semibold uppercase tracking-wide text-muted-foreground";
  const inputClass =
    "block w-full rounded-lg border-0 bg-muted px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700/40";
  const headClass =
    "h-11 whitespace-nowrap text-xs font-semibold uppercase tracking-wide";
  const statusChip =
    "inline-block whitespace-nowrap rounded-md px-1.5 py-1 text-xs font-semibold";

  const partyFields = [
    "Name",
    "Email",
    "Phone",
    "Nationality",
    "Address",
    "Country",
  ];
  const withdrawalAttachmentGroups = [
    {
      title: "Withdrawal letter attachments",
      field: "withdrawalLetterAttachments",
      itemName: "Withdrawal Letter",
      emptyText: "No withdrawal letter attachments",
    },
    {
      title: "Supporting document attachments",
      field: "supportingDocumentAttachments",
      itemName: "Supporting Document",
      emptyText: "No supporting documents",
    },
  ];

  const recordalDecisionRoles = [
    UserRoles.TrademarkCertification,
    UserRoles.SuperAdmin,
    UserRoles.Tech,
    UserRoles.TrademarkAcceptance,
  ];
  const recordalDecisionTypes = [5, 7, 8, 9, 10, 11, 17, 22, 36];
  const appealDecisionRoles = [
    UserRoles.TrademarkAcceptance,
    UserRoles.AppealExaminer,
    UserRoles.Tech,
    UserRoles.SuperAdmin,
  ];

  $: currentUserRoles = $loggedInUser?.userRoles ?? [];
  $: canDecideRecordal =
    recordalDecisionRoles.some((role) => currentUserRoles.includes(role)) &&
    recordalDecisionTypes.includes(selectedApplication?.applicationType ?? -1) &&
    (selectedApplication?.currentStatus ==
      ApplicationStatuses.AwaitingRecordalProcess ||
      selectedApplication?.currentStatus ==
        ApplicationStatuses.AwaitingApproval);
  $: reasonTooShort = reason.trim().length < 10;
  $: canTreatAppeal = appealDecisionRoles.some((role) =>
    currentUserRoles.includes(role),
  );

  $: oppositionStatus =
    selectedOpposition?.status ?? selectedOpposition?.oppositionStatus;
  $: counterStatementFiled =
    Boolean(selectedOpposition?.hasCounterStatement) || oppositionStatus === 33;
  $: counterStatements = (
    (selectedOpposition?.counterStatements ?? []) as any[]
  ).filter((c) => !c.oppositionId || c.oppositionId === selectedOpposition.id);
  $: hasApplicantDeclaration = (
    (selectedOpposition?.statutoryDeclarations ?? []) as any[]
  ).some((sd) => sd.role === "applicant");

  function approveSelectedRecordal() {
    if (!selectedApplication) return;
    switch (selectedApplication.applicationType) {
      case 5:
        approveAssignment(selectedApplication);
        break;
      case 7:
        approveRegUser(selectedApplication);
        break;
      case 8:
        approveMerger(selectedApplication);
        break;
      case 17:
        approveAmendment(selectedApplication);
        break;
      case 9:
      case 36:
      case 10:
      case 22:
        approveChangeDataRecordal(selectedApplication);
        break;
      case 11:
        approveRecordal(
          "/api/files/ApproveClericalUpdate",
          selectedApplication,
          "Clerical update approved successfully",
        );
        break;
    }
  }
</script>

<AlertDialog.Root bind:open={showAlertDialog}>
  <AlertDialog.Content class="max-w-md border-0 sm:rounded-xl">
    <AlertDialog.Header>
      <AlertDialog.Title>Payment confirmation</AlertDialog.Title>
    </AlertDialog.Header>

    {#if remita_confirmation === "checking"}
      <div class="flex flex-col items-center gap-3 py-8" role="status">
        <LoaderCircle class="h-6 w-6 text-green-700 motion-safe:animate-spin" />
        <p class="text-sm text-muted-foreground">Verifying payment status…</p>
      </div>
    {:else if remita_confirmation === "success"}
      <div class="flex flex-col items-center gap-3 py-4 text-center">
        <span
          class="flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-800"
        >
          <Check class="h-6 w-6" />
        </span>
        <div>
          <p class="text-base font-semibold text-foreground">
            Application updated
          </p>
          <p class="mt-1 text-sm text-muted-foreground">
            The payment has been confirmed successfully.
          </p>
        </div>
      </div>
      <Button
        class="w-full {primaryButton}"
        on:click={() => (showAlertDialog = false)}
      >
        Close
      </Button>
    {:else if remita_confirmation === "verify_update"}
      <div class="space-y-4">
        <div
          class="flex items-center justify-between gap-4 rounded-lg px-4 py-3 {status ===
          '00'
            ? 'bg-green-50'
            : 'bg-amber-50'}"
        >
          <div>
            <p class="text-xs font-medium text-muted-foreground">
              Payment status
            </p>
            <p
              class="text-sm font-semibold {status === '00'
                ? 'text-green-800'
                : 'text-amber-800'}"
            >
              {status === "00" ? "Successful" : "Pending"}
            </p>
          </div>
          <div class="text-right">
            <p class="text-xs font-medium text-muted-foreground">Amount</p>
            <p class="text-sm font-semibold tabular-nums text-foreground">
              ₦{amount ?? ""}
            </p>
          </div>
        </div>

        <dl class="grid gap-3 rounded-lg bg-muted/60 px-4 py-3">
          <DetailField label="Payment date" value={paymentDate} />
          <DetailField label="Description" value={paymentDescription} />
        </dl>

        <div class="flex flex-col-reverse gap-2 sm:flex-row">
          <Button
            variant="ghost"
            class="flex-1"
            on:click={() => (showAlertDialog = false)}
          >
            {showManualUpdate || updateCert ? "Cancel" : "Close"}
          </Button>
          {#if showManualUpdate}
            <Button class="flex-1 {primaryButton}" on:click={updateManual}>
              Confirm payment
            </Button>
          {/if}
          {#if Array.isArray($loggedInUser?.userRoles) && [UserRoles.Tech, UserRoles.SuperAdmin, UserRoles.User].some( (r) => $loggedInUser.userRoles.includes(r), ) && updateCert}
            <Button
              class="flex-1 {primaryButton}"
              on:click={() =>
                updateCertPaymentStatus(validateRRR, fileData.fileId)}
            >
              Update certificate
            </Button>
          {/if}
        </div>
      </div>
    {:else}
      <p class="py-2 text-sm text-muted-foreground">
        Something went wrong while checking this payment. Please try again.
      </p>
      <Button
        variant="secondary"
        class="w-full"
        on:click={() => (showAlertDialog = false)}
      >
        Close
      </Button>
    {/if}
  </AlertDialog.Content>
</AlertDialog.Root>

<Dialog.Root bind:open={showRecordalDialog}>
  <Dialog.Content class="{dialogClass} max-w-5xl">
    <Dialog.Header class="px-6 pb-4 pt-6">
      <Dialog.Title>
        {selectedApplication?.applicationType === 8
          ? "Merger Information"
          : selectedApplication?.applicationType === 7
            ? "Registered User Information"
            : selectedApplication?.applicationType === 9
              ? "Change of Name Information"
              : selectedApplication?.applicationType === 10
                ? "Change of Address Information"
                : selectedApplication?.applicationType === 11
                  ? "Clerical Update Information"
                  : selectedApplication?.applicationType === 17
                    ? "Amendment Information"
                    : selectedApplication?.applicationType === 5
                      ? "Assignment Information"
                      : selectedApplication?.applicationType === 22
                        ? "Reclassification Information"
                        : "Application Details"}
      </Dialog.Title>
      <Dialog.Description>
        {mapTypeToString(selectedApplication?.applicationType || 0)} · File
        <span class="font-medium text-foreground">
          {fileData?.fileId ?? "—"}
        </span>
      </Dialog.Description>
    </Dialog.Header>

    <div class="min-h-0 flex-1 overflow-y-auto px-6 pb-2">
      {#if recordalLoading}
        <div
          class="flex h-40 flex-col items-center justify-center gap-3"
          role="status"
        >
          <LoaderCircle
            class="h-6 w-6 text-green-700 motion-safe:animate-spin"
          />
          <p class="text-sm text-muted-foreground">Loading application data</p>
        </div>
      {:else if recordalData}
        {@const recordalAttachments =
          getAssignmentAttachmentEntries(recordalData)}
        {@const recordalAppealDocs = Array.isArray(recordalData.appealDocs)
          ? recordalData.appealDocs
          : []}
        <div class="space-y-4">
          <section class={panelClass}>
            <div class="flex flex-wrap items-start justify-between gap-4">
              <div class="min-w-0">
                <p class={sectionLabel}>Form header</p>
                <p class="mt-1 text-sm font-medium text-foreground">
                  {recordalData.oldValue?.title ||
                    recordalData.newValue?.title ||
                    fileData?.titleOfTradeMark ||
                    fileData?.titleOfInvention ||
                    fileData?.titleOfDesign ||
                    "—"}
                </p>
              </div>
              <p class="text-xs text-muted-foreground">
                Type: {recordalData.oldValue?.fileType ||
                  recordalData.newValue?.fileType ||
                  "—"}
              </p>
            </div>
            <dl class="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
              <DetailField
                label="File number"
                value={recordalData.oldValue?.fileNumber || fileData?.fileId}
              />
              <DetailField
                label="Product class"
                value={recordalData.oldValue?.productClass ??
                  fileData?.trademarkClass}
              />
              <DetailField
                label="RTM number"
                value={recordalData.oldValue?.rtmNumber}
              />
              <DetailField
                label="Current applicant"
                value={recordalData.oldValue?.name ||
                  fileData?.applicants?.[0]?.name ||
                  fileData?.correspondence?.name}
              />
              <DetailField
                label="Email"
                value={recordalData.oldValue?.email ||
                  fileData?.applicants?.[0]?.email ||
                  fileData?.correspondence?.email}
              />
              <DetailField
                label="Phone"
                value={recordalData.oldValue?.phone ||
                  fileData?.applicants?.[0]?.phone ||
                  fileData?.correspondence?.phone}
              />
              <DetailField
                label="Country"
                value={recordalData.oldValue?.country ||
                  fileData?.applicants?.[0]?.country}
              />
              <DetailField
                label="Nationality"
                value={recordalData.oldValue?.nationality ||
                  fileData?.correspondence?.nationality}
              />
              <div class="sm:col-span-2 lg:col-span-3">
                <DetailField
                  label="Address"
                  value={recordalData.oldValue?.address ||
                    fileData?.applicants?.[0]?.address ||
                    fileData?.correspondence?.address}
                />
              </div>
            </dl>
          </section>

          {#if selectedApplication?.applicationType === FormApplicationTypes.Assignment}
            <div class="grid gap-4 lg:grid-cols-2">
              <section class={panelClass}>
                <p class={sectionLabel}>Assignor</p>
                <dl class="mt-4 grid gap-3">
                  {#each partyFields as field}
                    <DetailField
                      label={field}
                      value={recordalData.assignment?.[`assignor${field}`] ||
                        recordalData.oldValue?.[field.toLowerCase()]}
                    />
                  {/each}
                </dl>
              </section>
              <section class={panelClass}>
                <p class={sectionLabel}>Assignee / new value</p>
                <dl class="mt-4 grid gap-3">
                  {#each partyFields as field}
                    <DetailField
                      label={field}
                      value={recordalData.assignment?.[`assignee${field}`] ||
                        recordalData.newValue?.[`assignee${field}`] ||
                        recordalData.newValue?.[field.toLowerCase()]}
                    />
                  {/each}
                  <DetailField
                    label="Date of assignment"
                    value={recordalData.assignment?.dateOfAssignment ||
                      recordalData.newValue?.dateOfAssignment}
                  />
                </dl>
              </section>
            </div>
          {:else if selectedApplication?.applicationType === FormApplicationTypes.RegisteredUser || selectedApplication?.applicationType === FormApplicationTypes.Merger}
            <section class={panelClass}>
              <p class={sectionLabel}>
                {selectedApplication?.applicationType ===
                FormApplicationTypes.Merger
                  ? "Merger"
                  : "Registered user"} details
              </p>
              <dl class="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
                <DetailField label="Name" value={recordalData.newValue?.name} />
                <DetailField
                  label="Email"
                  value={recordalData.newValue?.email}
                />
                <DetailField
                  label="Phone"
                  value={recordalData.newValue?.phone}
                />
                <DetailField
                  label="Nationality"
                  value={recordalData.newValue?.nationality}
                />
                <div class="sm:col-span-2">
                  <DetailField
                    label="Address"
                    value={recordalData.newValue?.address}
                  />
                </div>
                {#if selectedApplication?.applicationType === FormApplicationTypes.Merger}
                  <DetailField
                    label="Merger date"
                    value={recordalData.newValue?.mergerDate}
                  />
                {/if}
              </dl>
            </section>
          {:else if selectedApplication?.applicationType === FormApplicationTypes.ChangeOfName}
            <section class={panelClass}>
              <p class={sectionLabel}>Change of name details</p>
              <dl class="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
                <DetailField
                  label="Current name"
                  value={recordalData.oldValue?.name}
                />
                <DetailField
                  label="New name"
                  value={recordalData.newValue?.newName ||
                    recordalData.newValue?.name}
                />
              </dl>
            </section>
          {:else if selectedApplication?.applicationType === FormApplicationTypes.ChangeOfAddress}
            <section class={panelClass}>
              <p class={sectionLabel}>Change of address details</p>
              <dl class="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
                <DetailField
                  label="Current address"
                  value={recordalData.oldValue?.address}
                />
                <DetailField
                  label="New address"
                  value={recordalData.newValue?.newAddress ||
                    recordalData.newValue?.address}
                />
              </dl>
            </section>
          {:else if selectedApplication?.applicationType === FormApplicationTypes.Reclassification}
            {@const reclassification =
              getReclassificationDetails(recordalData)}
            <section class={panelClass}>
              <p class={sectionLabel}>Reclassification details</p>
              <dl class="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
                <DetailField
                  label="Current class"
                  value={formatTrademarkClass(
                    reclassification.currentClass,
                    reclassification.currentClassDescription,
                  )}
                />
                <DetailField
                  label="New class"
                  value={formatTrademarkClass(
                    reclassification.newClass,
                    reclassification.newClassDescription,
                  )}
                />
                <DetailField label="Current specification">
                  <span class="whitespace-pre-line">
                    {reclassification.currentSpecification ?? "—"}
                  </span>
                </DetailField>
                <DetailField label="New specification">
                  <span class="whitespace-pre-line">
                    {reclassification.newSpecification ?? "—"}
                  </span>
                </DetailField>
              </dl>
            </section>
          {:else}
            <section class={panelClass}>
              <p class={sectionLabel}>Recordal details</p>
              <dl class="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
                {#each Object.entries(recordalData.newValue || {}) as [key, value]}
                  <DetailField label={key}>{value}</DetailField>
                {/each}
              </dl>
            </section>
          {/if}

          <section class={panelClass}>
            <p class={sectionLabel}>Attachments</p>
            {#if recordalAttachments.length || recordalAppealDocs.length}
              <div class="mt-3 flex flex-wrap gap-2">
                {#each recordalAttachments as attachment}
                  <Button
                    variant="ghost"
                    size="sm"
                    class="gap-1.5 bg-background hover:bg-background/60"
                    on:click={() => window.open(attachment.url, "_blank")}
                  >
                    <FileText class="h-4 w-4" />
                    {attachment.label}
                  </Button>
                {/each}
                {#each recordalAppealDocs as docUrl, index}
                  <Button
                    variant="ghost"
                    size="sm"
                    class="gap-1.5 bg-background hover:bg-background/60"
                    on:click={() => window.open(docUrl, "_blank")}
                  >
                    <FileText class="h-4 w-4" />
                    Appeal {index + 1}
                  </Button>
                {/each}
              </div>
            {:else}
              <p class="mt-3 text-sm text-muted-foreground">No attachments</p>
            {/if}
          </section>
        </div>
      {:else}
        <p class="py-12 text-center text-sm text-muted-foreground">
          No application data available
        </p>
      {/if}

      {#if canDecideRecordal}
        <div class="mt-4 space-y-2">
          <label class={sectionLabel} for="approval-reason">
            Decision reason
          </label>
          <textarea
            id="approval-reason"
            class="{inputClass} min-h-20 resize-none"
            placeholder="Provide detailed reason..."
            bind:value={reason}
          ></textarea>
          {#if reason.trim().length > 0 && reasonTooShort}
            <p class="flex items-center gap-1.5 text-xs text-red-600">
              <CircleAlert class="h-3.5 w-3.5" />
              Minimum 10 characters required
            </p>
          {/if}
        </div>
      {/if}
    </div>

    <div class="flex flex-wrap justify-end gap-2 px-6 py-4">
      <Button
        variant="ghost"
        on:click={() => {
          showRecordalDialog = false;
          reason = "";
        }}
      >
        Close
      </Button>
      {#if canDecideRecordal}
        <Button
          variant="destructive"
          disabled={reasonTooShort}
          on:click={() => {
            if (selectedApplication) denyRecordal(selectedApplication);
          }}
        >
          Deny
        </Button>
        <Button
          class={primaryButton}
          disabled={reasonTooShort}
          on:click={approveSelectedRecordal}
        >
          Approve
        </Button>
      {/if}
    </div>
  </Dialog.Content>
</Dialog.Root>

<Dialog.Root bind:open={showAppealRequest}>
  <Dialog.Content class="{dialogClass} max-w-2xl">
    <Dialog.Header class="px-6 pb-4 pt-6">
      <Dialog.Title>Treat appeal request</Dialog.Title>
      <Dialog.Description>
        Review the appeal documents and provide your decision
      </Dialog.Description>
    </Dialog.Header>

    <div class="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 pb-2">
      <section class={panelClass}>
        <p class={sectionLabel}>Appeal documents</p>
        {#if appealDocs.length}
          <div class="mt-3 flex flex-wrap gap-2">
            {#each appealDocs as docUrl, index}
              <Button
                variant="ghost"
                size="sm"
                class="gap-1.5 bg-background hover:bg-background/60"
                on:click={() => window.open(docUrl, "_blank")}
              >
                <FileText class="h-4 w-4" />
                View appeal document {index + 1}
              </Button>
            {/each}
          </div>
        {:else}
          <p class="mt-3 text-sm text-muted-foreground">No appeal documents</p>
        {/if}
      </section>

      <div class="space-y-2">
        <label class={sectionLabel} for="appeal-reason">
          Reason for decision
        </label>
        <textarea
          id="appeal-reason"
          class="{inputClass} resize-none"
          rows="5"
          placeholder="Provide a detailed reason for approving or denying this appeal. This will be recorded in the system."
          bind:value={appealReason}
          disabled={submittingAppeal}
        ></textarea>
        {#if appealReasonError}
          <p class="flex items-center gap-1.5 text-xs text-red-600">
            <CircleAlert class="h-3.5 w-3.5" />
            {appealReasonError}
          </p>
        {/if}
      </div>
    </div>

    <div class="flex flex-wrap justify-end gap-2 px-6 py-4">
      <Button
        variant="ghost"
        disabled={submittingAppeal}
        on:click={() => (showAppealRequest = false)}
      >
        {canTreatAppeal ? "Cancel" : "Close"}
      </Button>
      {#if canTreatAppeal}
        <Button
          variant="destructive"
          disabled={submittingAppeal || !appealReason?.trim()}
          on:click={() => {
            if (selectedApplication) handleDenyAppeal(selectedApplication);
          }}
        >
          {#if submittingAppeal && !isApproving}
            <LoaderCircle class="mr-2 h-4 w-4 motion-safe:animate-spin" />
            Denying...
          {:else}
            Deny appeal
          {/if}
        </Button>
        <Button
          class={primaryButton}
          disabled={submittingAppeal || !appealReason?.trim()}
          on:click={() => {
            if (selectedApplication) handleApproveAppeal(selectedApplication);
          }}
        >
          {#if submittingAppeal && isApproving}
            <LoaderCircle class="mr-2 h-4 w-4 motion-safe:animate-spin" />
            Approving...
          {:else}
            Approve appeal
          {/if}
        </Button>
      {/if}
    </div>
  </Dialog.Content>
</Dialog.Root>

<Dialog.Root bind:open={showPublicationDialog}>
  <Dialog.Content class="{dialogClass} max-w-3xl">
    <Dialog.Header class="px-6 pb-4 pt-6">
      <Dialog.Title>Publication details</Dialog.Title>
      <Dialog.Description>
        Review and process publication application details.
      </Dialog.Description>
    </Dialog.Header>

    <div class="min-h-0 flex-1 overflow-y-auto px-6 pb-2">
      {#if publicationLoading}
        <div
          class="flex h-40 flex-col items-center justify-center gap-3"
          role="status"
        >
          <LoaderCircle
            class="h-6 w-6 text-green-700 motion-safe:animate-spin"
          />
          <p class="text-sm text-muted-foreground">
            Loading publication details...
          </p>
        </div>
      {:else if publicationDetails}
        <div class="space-y-4">
          <section class={panelClass}>
            <p class={sectionLabel}>File information</p>
            <dl class="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
              <DetailField
                label="File number"
                value={publicationDetails.fileId}
              />
              <DetailField
                label="Publication date"
                value={publicationDetails.publicationDate
                  ? new Date(
                      publicationDetails.publicationDate,
                    ).toLocaleDateString()
                  : null}
              />
            </dl>
          </section>

          <section class="space-y-2">
            <p class={sectionLabel}>Publication attachments</p>
            {#if publicationDetails.attachments?.length}
              <ul class="space-y-2">
                {#each publicationDetails.attachments as attachment, index}
                  {@const urls = Array.isArray(attachment.url)
                    ? attachment.url
                    : [attachment.url]}
                  <li
                    class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg bg-muted/60 px-4 py-2.5"
                  >
                    <p class="min-w-0 truncate text-sm font-medium text-foreground">
                      {attachment.name || `Publication Document ${index + 1}`}
                    </p>
                    <div class="flex flex-wrap gap-1">
                      {#each urls as url, urlIndex}
                        <Button
                          variant="ghost"
                          size="sm"
                          class={linkButton}
                          href={url}
                          target="_blank"
                          rel="noopener"
                        >
                          <Eye class="h-4 w-4" />
                          View{urls.length > 1 ? ` ${urlIndex + 1}` : ""}
                        </Button>
                      {/each}
                    </div>
                  </li>
                {/each}
              </ul>
            {:else}
              <p class="text-sm text-muted-foreground">
                No attachments submitted
              </p>
            {/if}
          </section>

          <div class="space-y-2">
            <label class={sectionLabel} for="publication-comment">
              Decision comment
            </label>
            <textarea
              id="publication-comment"
              class="{inputClass} resize-none"
              rows="3"
              placeholder="Enter your review comment and decision reason..."
              bind:value={publicationComment}
            ></textarea>
          </div>

          {#if publicationError}
            <p class="flex items-center gap-1.5 text-sm text-red-600">
              <CircleAlert class="h-4 w-4" />
              {publicationError}
            </p>
          {/if}
        </div>
      {:else if publicationError}
        <p
          class="flex items-center justify-center gap-1.5 py-12 text-sm text-red-600"
        >
          <CircleAlert class="h-4 w-4" />
          {publicationError}
        </p>
      {/if}
    </div>

    <div class="flex flex-wrap justify-end gap-2 px-6 py-4">
      <Button variant="ghost" on:click={() => (showPublicationDialog = false)}>
        Close
      </Button>
      {#if publicationDetails}
        <Button
          variant="destructive"
          disabled={publicationSubmitting || !publicationComment.trim()}
          on:click={() => handlePublicationDecision(false)}
        >
          Reject
        </Button>
        <Button
          class={primaryButton}
          disabled={publicationSubmitting || !publicationComment.trim()}
          on:click={() => handlePublicationDecision(true)}
        >
          Approve
        </Button>
      {/if}
    </div>
  </Dialog.Content>
</Dialog.Root>

<Dialog.Root bind:open={showWithdrawalDialog}>
  <Dialog.Content class="{dialogClass} max-w-3xl">
    <Dialog.Header class="px-6 pb-4 pt-6">
      <Dialog.Title>Withdrawal request details</Dialog.Title>
      <Dialog.Description>
        Review and process withdrawal application details.
      </Dialog.Description>
    </Dialog.Header>

    <div class="min-h-0 flex-1 overflow-y-auto px-6 pb-2">
      {#if withdrawalLoading}
        <div
          class="flex h-40 flex-col items-center justify-center gap-3"
          role="status"
        >
          <LoaderCircle
            class="h-6 w-6 text-green-700 motion-safe:animate-spin"
          />
          <p class="text-sm text-muted-foreground">
            Loading withdrawal details...
          </p>
        </div>
      {:else if withdrawalDetails}
        <div class="space-y-4">
          <section class={panelClass}>
            <p class={sectionLabel}>Submitted withdrawal form</p>
            <dl class="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
              <DetailField
                label="File number"
                value={withdrawalDetails.fileId || withdrawalFileId}
              />
              <DetailField
                label="File type"
                value={withdrawalDetails.fileType ||
                  withdrawalDetails.fileTypes}
              />
              <DetailField
                label="Withdrawal request date"
                value={withdrawalDetails.withdrawalRequestDate
                  ? new Date(
                      withdrawalDetails.withdrawalRequestDate,
                    ).toLocaleString()
                  : null}
              />
              {#if withdrawalDetails.rrr || withdrawalDetails.paymentId}
                <DetailField
                  label="Payment reference"
                  value={withdrawalDetails.rrr || withdrawalDetails.paymentId}
                />
              {/if}
            </dl>
          </section>

          {#each withdrawalAttachmentGroups as group}
            {@const items = getWithdrawalAttachments(
              withdrawalDetails,
              group.field,
            )}
            <section class="space-y-2">
              <p class={sectionLabel}>{group.title}</p>
              {#if items.length}
                <ul class="space-y-2">
                  {#each items as attachment, index}
                    {@const url = getWithdrawalAttachmentUrl(attachment)}
                    <li
                      class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg bg-muted/60 px-4 py-2.5"
                    >
                      <p
                        class="min-w-0 truncate text-sm font-medium text-foreground"
                      >
                        {attachment.name || `${group.itemName} ${index + 1}`}
                      </p>
                      {#if url}
                        <Button
                          variant="ghost"
                          size="sm"
                          class={linkButton}
                          href={url}
                          target="_blank"
                          rel="noopener"
                        >
                          <Eye class="h-4 w-4" />
                          View
                        </Button>
                      {/if}
                    </li>
                  {/each}
                </ul>
              {:else}
                <p class="text-sm text-muted-foreground">{group.emptyText}</p>
              {/if}
            </section>
          {/each}

          <div class="space-y-2">
            <label class={sectionLabel} for="withdrawal-comment">Comment</label>
            <textarea
              id="withdrawal-comment"
              class="{inputClass} resize-none"
              rows="3"
              placeholder="Type your comment here..."
              bind:value={withdrawalComment}
            ></textarea>
          </div>

          {#if withdrawalError}
            <p class="flex items-center gap-1.5 text-sm text-red-600">
              <CircleAlert class="h-4 w-4" />
              {withdrawalError}
            </p>
          {/if}
        </div>
      {:else if withdrawalError}
        <p
          class="flex items-center justify-center gap-1.5 py-12 text-sm text-red-600"
        >
          <CircleAlert class="h-4 w-4" />
          {withdrawalError}
        </p>
      {/if}
    </div>

    <div class="flex flex-wrap justify-end gap-2 px-6 py-4">
      <Button variant="ghost" on:click={() => (showWithdrawalDialog = false)}>
        Close
      </Button>
      {#if withdrawalDetails}
        <Button
          variant="destructive"
          disabled={withdrawalSubmitting || !withdrawalComment.trim()}
          on:click={() => handleWithdrawalDecision(false)}
        >
          Reject
        </Button>
        <Button
          class={primaryButton}
          disabled={withdrawalSubmitting || !withdrawalComment.trim()}
          on:click={() => handleWithdrawalDecision(true)}
        >
          Approve
        </Button>
      {/if}
    </div>
  </Dialog.Content>
</Dialog.Root>

<!-- Patent Assignment Dialog -->
<PatentAssignmentDialog
  bind:open={showPatentAssignmentDialog}
  fileId={patentAssignmentFileId}
  applicationId={patentAssignmentApplicationId}
  status={patentAssignmentStatus}
/>

<!-- Design Assignment Dialog -->
<DesignAssignmentDialog
  bind:open={showDesignAssignmentDialog}
  fileId={designAssignmentFileId}
  applicationId={designAssignmentApplicationId}
  status={designAssignmentStatus}
/>

<!-- Patent License Dialog -->
<PatentLicenseDialog
  bind:open={showPatentLicenseDialog}
  fileId={patentLicenseFileId}
  applicationId={patentLicenseApplicationId}
  status={patentLicenseStatus}
/>

<!-- Design License Dialog -->
<DesignLicenseDialog
  bind:open={showDesignLicenseDialog}
  fileId={designLicenseFileId}
  applicationId={designLicenseApplicationId}
  status={designLicenseStatus}
/>

<!-- Patent Merger Dialog -->
<PatentMergerDialog
  bind:open={showPatentMergerDialog}
  fileId={patentMergerFileId}
  applicationId={patentMergerApplicationId}
  status={patentMergerStatus}
/>

<!-- Design Merger Dialog -->
<DesignMergerDialog
  bind:open={showDesignMergerDialog}
  fileId={designMergerFileId}
  applicationId={designMergerApplicationId}
  status={designMergerStatus}
/>

<!-- Ownership History Dialog -->
<OwnershipHistoryDialog
  bind:open={showOwnershipHistoryDialog}
  entries={allApplications}
  closed={() => (showOwnershipHistoryDialog = false)}
/>

<!-- Offline Renewal Dialog -->
<OfflineRenewalDialog
  bind:open={showOfflineRenewalDialog}
  applicationId={offlineRenewalApplicationId}
  status={offlineRenewalStatus}
/>

<!-- Patent Mortgage Dialog -->
<PatentMortgageDialog
  bind:open={showPatentMortgageDialog}
  fileId={patentMortgageFileId}
  applicationId={patentMortgageApplicationId}
  status={patentMortgageStatus}
/>

<!-- Design Mortgage Dialog -->
<DesignMortgageDialog
  bind:open={showDesignMortgageDialog}
  fileId={designMortgageFileId}
  applicationId={designMortgageApplicationId}
  status={designMortgageStatus}
/>

<!-- Patent CTC Dialog -->
<PatentCTCDialog
  bind:open={showPatentCTCDialog}
  fileId={patentCTCFileId}
  applicationId={patentCTCApplicationId}
  status={patentCTCStatus}
/>

<!-- Design CTC Dialog -->
<DesignCTCDialog
  bind:open={showDesignCTCDialog}
  fileId={designCTCFileId}
  applicationId={designCTCApplicationId}
  status={designCTCStatus}
/>

<!-- Trademark CTC Dialog -->
<TrademarkCTCDialog
  bind:open={showTrademarkCTCDialog}
  fileId={trademarkCTCFileId}
  applicationId={trademarkCTCApplicationId}
  status={trademarkCTCStatus}
/>

<!-- Patent Amendment Dialog -->
<PatentAmendmentDialog
  bind:open={showPatentAmendmentDialog}
  fileId={patentAmendmentFileId}
  applicationId={patentAmendmentApplicationId}
  status={patentAmendmentStatus}
/>

<!-- Design Amendment Dialog -->
<DesignAmendmentDialog
  bind:open={showDesignAmendmentDialog}
  fileId={designAmendmentFileId}
  applicationId={designAmendmentApplicationId}
  status={designAmendmentStatus}
/>

{#if showStatusHistory}
  <svelte:component this={historyComponent} {...historyData} />
{/if}

<Sheet.Root
  bind:open={showUpdateStatusForm}
  onOpenChange={(isOpen) => {
    if (!isOpen) {
      newStatus = null;
      newStatusReason = null;
      newStatusAttachment = null;
    }
  }}
>
  <Sheet.Content
    side="right"
    class="w-full overflow-y-auto border-0 p-0 sm:max-w-[560px]"
  >
    <div class="px-6 pb-5 pt-6">
      <Sheet.Title class="text-lg font-semibold text-foreground">
        Recall application status
      </Sheet.Title>
      <Sheet.Description class="mt-1 text-sm text-muted-foreground">
        {mapTypeToString(selectedApplication?.applicationType ?? 0)} · Current:
        <span class="font-medium text-foreground">
          {selectedApplication?.currentStatus != null
            ? ApplicationStatuses[selectedApplication.currentStatus]
            : "—"}
        </span>
      </Sheet.Description>

      <ol class="mt-5 grid grid-cols-3 gap-2">
        {#each ["Select", "Confirm", "Done"] as label, step}
          {@const reached = step <= (newStatusContent ?? 0)}
          <li>
            <div
              class="h-1.5 rounded-full transition-colors {reached
                ? 'bg-green-700'
                : 'bg-muted'}"
            ></div>
            <p
              class="mt-2 text-xs font-medium {reached
                ? 'text-foreground'
                : 'text-muted-foreground'}"
            >
              {label}
            </p>
          </li>
        {/each}
      </ol>
    </div>

    <div class="px-6 pb-6">
      {#if newStatusContent === null || newStatusContent === 0}
        <div class="space-y-5">
          <div class="space-y-2">
            <p class={sectionLabel} id="recall-status-label">New status</p>
            <div
              class="grid grid-cols-2 gap-2"
              role="group"
              aria-labelledby="recall-status-label"
            >
              {#each getAvailableStatuses(selectedApplication) as status}
                <button
                  type="button"
                  aria-pressed={newStatus === status}
                  on:click={() => (newStatus = status)}
                  class="flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700/40 {newStatus ===
                  status
                    ? 'bg-green-800 text-white'
                    : 'bg-muted text-foreground hover:bg-foreground/10'}"
                >
                  <span class="truncate">
                    {status.replace(/([A-Z])/g, " $1").trim()}
                  </span>
                  {#if newStatus === status}
                    <Check class="h-3.5 w-3.5 shrink-0" />
                  {/if}
                </button>
              {/each}
            </div>
          </div>

          <div class="space-y-2">
            <label class={sectionLabel} for="status-reason">
              Reason for change
            </label>
            <textarea
              id="status-reason"
              class="{inputClass} min-h-32 resize-none"
              placeholder="Provide a reason for this status change..."
              bind:value={newStatusReason}
            ></textarea>
          </div>

          <div class="space-y-2">
            <p class={sectionLabel}>Supporting attachment</p>
            <label
              for="status-attachment"
              class="flex cursor-pointer items-center justify-between gap-3 rounded-lg bg-muted px-4 py-3 transition-colors hover:bg-foreground/10"
            >
              <span class="flex min-w-0 items-center gap-3">
                {#if newStatusAttachment}
                  <FileCheck class="h-5 w-5 shrink-0 text-green-700" />
                {:else}
                  <Upload class="h-5 w-5 shrink-0 text-muted-foreground" />
                {/if}
                <span class="min-w-0">
                  <span
                    class="block truncate text-sm font-medium text-foreground"
                  >
                    {newStatusAttachment
                      ? newStatusAttachment.name
                      : "Choose a file to upload"}
                  </span>
                  <span class="block text-xs text-muted-foreground">
                    {newStatusAttachment
                      ? `${(newStatusAttachment.size / 1024).toFixed(1)} KB`
                      : "PDF, image, or document"}
                  </span>
                </span>
              </span>
              {#if newStatusAttachment}
                <button
                  type="button"
                  class="shrink-0 text-xs font-medium text-muted-foreground hover:text-red-600"
                  on:click|preventDefault|stopPropagation={() =>
                    (newStatusAttachment = null)}
                >
                  Remove
                </button>
              {:else}
                <span class="shrink-0 text-xs font-medium text-foreground">
                  Browse
                </span>
              {/if}
            </label>
            <input
              id="status-attachment"
              type="file"
              class="sr-only"
              on:change={handleStatusAttachmentChange}
            />
          </div>
        </div>

        <div class="mt-6 flex justify-end gap-2">
          <Button variant="ghost" on:click={() => (showUpdateStatusForm = false)}>
            Cancel
          </Button>
          <Button
            class={primaryButton}
            disabled={!newStatus ||
              !newStatusReason?.trim() ||
              !newStatusAttachment}
            on:click={() => (newStatusContent = 1)}
          >
            Continue
          </Button>
        </div>
      {:else if newStatusContent === 1}
        <div class="space-y-5">
          <p class="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Please confirm this status change. This action will be recorded in
            the application history.
          </p>

          <dl class="grid gap-3 rounded-lg bg-muted/60 px-4 py-3">
            <DetailField
              label="Current status"
              value={selectedApplication?.currentStatus != null
                ? ApplicationStatuses[selectedApplication.currentStatus]
                : null}
            />
            <DetailField label="New status" value={newStatus} />
            {#if newStatusReason}
              <DetailField label="Reason">
                <span class="whitespace-pre-wrap">{newStatusReason}</span>
              </DetailField>
            {/if}
          </dl>

          <div class="flex justify-end gap-2">
            <Button
              variant="ghost"
              disabled={isNewStatusLoading}
              on:click={() => (newStatusContent = null)}
            >
              Back
            </Button>
            <Button
              class={primaryButton}
              disabled={isNewStatusLoading}
              on:click={() => confirmChange()}
            >
              {#if isNewStatusLoading}
                <LoaderCircle class="mr-2 h-4 w-4 motion-safe:animate-spin" />
                Updating...
              {:else}
                Confirm change
              {/if}
            </Button>
          </div>
        </div>
      {:else if newStatusContent === 2}
        <div class="flex flex-col items-center gap-3 py-8 text-center">
          <span
            class="flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-800"
          >
            <Check class="h-6 w-6" />
          </span>
          <div>
            <p class="text-base font-semibold text-foreground">Status updated</p>
            <p class="mt-1 text-sm text-muted-foreground">
              The application status has been changed successfully.
            </p>
          </div>
          <Button
            class="mt-2 w-full {primaryButton}"
            on:click={() => {
              showUpdateStatusForm = false;
              isNewStatusLoading = false;
              newStatusContent = null;
              newStatus = null;
              newStatusReason = null;
              newStatusAttachment = null;
            }}
          >
            Done
          </Button>
        </div>
      {/if}
    </div>
  </Sheet.Content>
</Sheet.Root>

<div class="overflow-hidden rounded-xl bg-background">
  <Table.Root>
    <Table.Header class="[&_tr]:border-0">
      <Table.Row class="border-0 bg-muted/50 hover:bg-muted/50">
        <Table.Head class="{headClass} w-12">#</Table.Head>
        <Table.Head class={headClass}>Date</Table.Head>
        <Table.Head class={headClass}>Type</Table.Head>
        <Table.Head class={headClass}>Payment ID</Table.Head>
        <Table.Head class={headClass}>Application status</Table.Head>
        <Table.Head class="{headClass} text-right">Actions</Table.Head>
      </Table.Row>
    </Table.Header>
    <Table.Body>
      {#each allApplications as application, i (i)}
        <Table.Row>
          <Table.Cell class="py-3 tabular-nums text-muted-foreground">
            {i + 1}
          </Table.Cell>
          <Table.Cell class="whitespace-nowrap py-3 text-muted-foreground">
            {mapDateToStringNoDate(application.applicationDate)}
          </Table.Cell>
          <Table.Cell class="py-3">
            <span
              class="whitespace-nowrap rounded-md bg-muted px-1.5 py-1 text-xs font-semibold text-foreground"
            >
              {#if application.applicationType === FormApplicationTypes.NewOpposition && (application.currentStatus === 30 || application.currentStatus === 29 || application.currentStatus === 31)}
                Counter Statement
              {:else if application.applicationType === FormApplicationTypes.NewOpposition && application.currentStatus === 33}
                Statutory Declaration
              {:else}
                {mapTypeToString(application.applicationType ?? 0)}
              {/if}
            </span>
          </Table.Cell>
          <Table.Cell class="whitespace-nowrap py-3 tabular-nums">
            {application.paymentId ?? "—"}
          </Table.Cell>
          <Table.Cell class="py-3">
            {#if application.applicationType === FormApplicationTypes.NewOpposition && (application.currentStatus === 30 || application.currentStatus === 29 || application.currentStatus === 31)}
              <span class="{statusChip} bg-amber-100 text-amber-900">
                Awaiting Counter Statement
              </span>
            {:else if application.applicationType === FormApplicationTypes.NewOpposition && application.currentStatus === 33}
              <span class="{statusChip} bg-orange-100 text-orange-900">
                Awaiting Statutory Declaration
              </span>
            {:else if (application.applicationType === FormApplicationTypes.CounterStatement || application.applicationType === FormApplicationTypes.StatutoryDeclaration) && application.currentStatus !== ApplicationStatuses.AwaitingPayment}
              <span class="{statusChip} bg-green-100 text-green-900">
                Submitted
              </span>
            {:else}
              <AppStatusTag value={application.currentStatus ?? undefined} />
            {/if}
          </Table.Cell>
          <Table.Cell class="py-3">
            <div class="flex items-center justify-end gap-1">
              <Button
                variant="ghost"
                size="sm"
                class={linkButton}
                on:click={() => ViewHistory(application)}
              >
                History
              </Button>
              <DropdownMenu.Root>
                <DropdownMenu.Trigger asChild let:builder>
                  <Button builders={[builder]} variant="secondary" size="sm">
                    More
                    <ChevronDown class="ml-1.5 h-4 w-4" />
                  </Button>
                </DropdownMenu.Trigger>
                <DropdownMenu.Content
                  align="end"
                  class="max-h-[70vh] overflow-y-auto border-0 shadow-lg"
                >
                  <DropdownMenu.Group>
                  <CompletePaymentAction application={{
                    id: application.id,
                    status: application.currentStatus,
                    paymentId: application.paymentId,
                    applicationType: application.applicationType,
                    fileId: fileData.id,
                  }} />
                  <!-- Ownership Change Application -->
                  {#if application.applicationType === FormApplicationTypes.Ownership}
                    <DropdownMenu.Item
                      on:click={() => openOwnershipHistoryDialog()}
                      >View Application</DropdownMenu.Item
                    >
                  {/if}
                  <!-- Data Update Application -->
                  {#if application.applicationType === 2}
                    <DropdownMenu.Item
                      on:click={async () =>
                        await viewDataUpdateApplication(application)}
                      >View application</DropdownMenu.Item
                    >
                  {/if}
                  <!-- View Recordal Data (Trademarks Only) -->
                  {#if fileData.type === FileTypes.Trademark && ((Array.isArray($loggedInUser?.userRoles) && ($loggedInUser.userRoles.includes(UserRoles.Tech) || $loggedInUser.userRoles.includes(UserRoles.TrademarkCertification) || $loggedInUser.userRoles.includes(UserRoles.SuperAdmin)) && application.applicationType === 5) || [8, 7, 9, 10].includes(application.applicationType ?? -1))}
                    <DropdownMenu.Item
                      on:click={() => {
                        viewRecordalData(application);
                      }}>View Application</DropdownMenu.Item
                    >
                  {/if}
                  <!-- Design Assignment Application -->
                  {#if application.applicationType === FormApplicationTypes.Assignment && fileData.type === FileTypes.Design && ($loggedInUser?.userRoles?.includes(UserRoles.DesignCertification) || $loggedInUser?.userRoles?.includes(UserRoles.SuperAdmin))}
                    <DropdownMenu.Item
                      on:click={() =>
                        openDesignAssignmentDialog(
                          fileData.fileId,
                          application.id,
                          application.currentStatus ?? 0,
                        )}
                    >
                      View Application
                    </DropdownMenu.Item>
                  {/if}
                  <!-- Patent Assignment Application -->
                  {#if application.applicationType === FormApplicationTypes.Assignment && fileData.type === FileTypes.Patent && ($loggedInUser?.userRoles?.includes(UserRoles.PatentCertification) || $loggedInUser?.userRoles?.includes(UserRoles.PatentDesignRegistrar) || $loggedInUser?.userRoles?.includes(UserRoles.SuperAdmin))}
                    <DropdownMenu.Item
                      on:click={() =>
                        openPatentAssignmentDialog(
                          fileData.fileId,
                          application.id,
                          application.currentStatus ?? 0,
                        )}
                    >
                      View Application
                    </DropdownMenu.Item>
                  {/if}
                  <!-- Patent License Application -->
                  {#if application.applicationType === FormApplicationTypes.License && fileData.type === FileTypes.Patent && application.currentStatus != null && [ApplicationStatuses.AwaitingRecordalProcess, ApplicationStatuses.Approved, ApplicationStatuses.Rejected].includes(application.currentStatus) && ($loggedInUser?.userRoles?.includes(UserRoles.PatentCertification) || $loggedInUser?.userRoles?.includes(UserRoles.PatentDesignRegistrar) || $loggedInUser?.userRoles?.includes(UserRoles.SuperAdmin))}
                    <DropdownMenu.Item
                      on:click={() =>
                        openPatentLicenseDialog(
                          fileData.fileId,
                          application.id,
                          application.currentStatus ?? 0,
                        )}
                    >
                      View Application
                    </DropdownMenu.Item>
                  {/if}
                  <!-- Design License Application -->
                  {#if application.applicationType === FormApplicationTypes.License && fileData.type === FileTypes.Design && application.currentStatus != null && [ApplicationStatuses.AwaitingRecordalProcess, ApplicationStatuses.Approved, ApplicationStatuses.Rejected].includes(application.currentStatus) && ($loggedInUser?.userRoles?.includes(UserRoles.DesignCertification) || $loggedInUser?.userRoles?.includes(UserRoles.SuperAdmin))}
                    <DropdownMenu.Item
                      on:click={() =>
                        openDesignLicenseDialog(
                          fileData.fileId,
                          application.id,
                          application.currentStatus ?? 0,
                        )}
                    >
                      View Application
                    </DropdownMenu.Item>
                  {/if}
                  <!-- Design Merger Application -->
                  {#if application.applicationType === FormApplicationTypes.Merger && fileData.type === FileTypes.Design && application.currentStatus != null && [ApplicationStatuses.AwaitingRecordalProcess, ApplicationStatuses.Approved, ApplicationStatuses.Rejected].includes(application.currentStatus) && ($loggedInUser?.userRoles?.includes(UserRoles.DesignCertification) || $loggedInUser?.userRoles?.includes(UserRoles.SuperAdmin))}
                    <DropdownMenu.Item
                      on:click={() =>
                        openDesignMergerDialog(
                          fileData.fileId,
                          application.id,
                          application.currentStatus ?? 0,
                        )}
                    >
                      View Application
                    </DropdownMenu.Item>
                  {/if}
                  <!-- Patent Merger Application -->
                  {#if application.applicationType === FormApplicationTypes.Merger && fileData.type === FileTypes.Patent && application.currentStatus != null && [ApplicationStatuses.AwaitingRecordalProcess, ApplicationStatuses.Approved, ApplicationStatuses.Rejected].includes(application.currentStatus) && ($loggedInUser?.userRoles?.includes(UserRoles.PatentCertification) || $loggedInUser?.userRoles?.includes(UserRoles.PatentDesignRegistrar) || $loggedInUser?.userRoles?.includes(UserRoles.SuperAdmin))}
                    <DropdownMenu.Item
                      on:click={() =>
                        openPatentMergerDialog(
                          fileData.fileId,
                          application.id,
                          application.currentStatus ?? 0,
                        )}
                    >
                      View Application
                    </DropdownMenu.Item>
                  {/if}
                  <!-- Design Mortgage Application -->
                  {#if application.applicationType === FormApplicationTypes.Mortgage && fileData.type === FileTypes.Design && application.currentStatus != null && [ApplicationStatuses.AwaitingRecordalProcess, ApplicationStatuses.Approved, ApplicationStatuses.Rejected].includes(application.currentStatus) && ($loggedInUser?.userRoles?.includes(UserRoles.DesignCertification) || $loggedInUser?.userRoles?.includes(UserRoles.SuperAdmin))}
                    <DropdownMenu.Item
                      on:click={() =>
                        openDesignMortgageDialog(
                          fileData.fileId,
                          application.id,
                          application.currentStatus ?? 0,
                        )}
                    >
                      View Application
                    </DropdownMenu.Item>
                  {/if}
                  <!-- Patent Mortgage Application -->
                  {#if application.applicationType === FormApplicationTypes.Mortgage && fileData.type === FileTypes.Patent && application.currentStatus != null && [ApplicationStatuses.AwaitingRecordalProcess, ApplicationStatuses.Approved, ApplicationStatuses.Rejected].includes(application.currentStatus) && ($loggedInUser?.userRoles?.includes(UserRoles.PatentCertification) || $loggedInUser?.userRoles?.includes(UserRoles.PatentDesignRegistrar) || $loggedInUser?.userRoles?.includes(UserRoles.SuperAdmin))}
                    <DropdownMenu.Item
                      on:click={() =>
                        openPatentMortgageDialog(
                          fileData.fileId,
                          application.id,
                          application.currentStatus ?? 0,
                        )}
                    >
                      View Application
                    </DropdownMenu.Item>
                  {/if}
                  <!-- Design CTC Application -->
                  {#if application.applicationType === FormApplicationTypes.CertifiedTrueCopy && fileData.type === FileTypes.Design && application.currentStatus != null && [ApplicationStatuses.AwaitingRecordalProcess, ApplicationStatuses.Approved, ApplicationStatuses.Rejected].includes(application.currentStatus) && ($loggedInUser?.userRoles?.includes(UserRoles.DesignCertification) || $loggedInUser?.userRoles?.includes(UserRoles.SuperAdmin))}
                    <DropdownMenu.Item
                      on:click={() =>
                        openDesignCTCDialog(
                          fileData.fileId,
                          application.id,
                          application.currentStatus ?? 0,
                        )}
                    >
                      View Application
                    </DropdownMenu.Item>
                  {/if}
                  <!-- Trademark CTC Application -->
                  {#if application.applicationType === FormApplicationTypes.CertifiedTrueCopy && fileData.type === FileTypes.Trademark && application.currentStatus != null && [ApplicationStatuses.AwaitingRecordalProcess, ApplicationStatuses.Approved, ApplicationStatuses.Rejected].includes(application.currentStatus) && ($loggedInUser?.userRoles?.includes(UserRoles.TrademarkCertification) || $loggedInUser?.userRoles?.includes(UserRoles.SuperAdmin))}
                    <DropdownMenu.Item
                      on:click={() =>
                        openTrademarkCTCDialog(
                          fileData.fileId,
                          application.id,
                          application.currentStatus ?? 0,
                        )}
                    >
                      View Application
                    </DropdownMenu.Item>
                  {/if}
                  <!-- Patent CTC Application -->
                  {#if application.applicationType === FormApplicationTypes.CertifiedTrueCopy && fileData.type === FileTypes.Patent && application.currentStatus != null && [ApplicationStatuses.AwaitingRecordalProcess, ApplicationStatuses.Approved, ApplicationStatuses.Rejected].includes(application.currentStatus) && ($loggedInUser?.userRoles?.includes(UserRoles.PatentCertification) || $loggedInUser?.userRoles?.includes(UserRoles.PatentDesignRegistrar) || $loggedInUser?.userRoles?.includes(UserRoles.SuperAdmin))}
                    <DropdownMenu.Item
                      on:click={() =>
                        openPatentCTCDialog(
                          fileData.fileId,
                          application.id,
                          application.currentStatus ?? 0,
                        )}
                    >
                      View Application
                    </DropdownMenu.Item>
                  {/if}
                  <!-- Appeal Request -->
                  {#if application.applicationType === FormApplicationTypes.AppealRequest}
                    <DropdownMenu.Item
                      on:click={() => {
                        viewAppeal(application);
                      }}>View Application</DropdownMenu.Item
                    >
                  {/if}
                  <!-- Publication status update -->
                  {#if ($loggedInUser?.userRoles?.includes(UserRoles.TrademarkCertification) || $loggedInUser?.userRoles?.includes(UserRoles.SuperAdmin)) && application.applicationType === 14 && application.currentStatus === ApplicationStatuses.AwaitingStatusUpdate}
                    <DropdownMenu.Item
                      on:click={() =>
                        openPublicationDialog(fileData?.fileId, application.id)}
                    >
                      View Application
                    </DropdownMenu.Item>
                  {/if}
                  <!-- Withdrawal App -->
                  {#if Number(application.applicationType) === FormApplicationTypes.WithdrawalRequest && Number(application.currentStatus) === ApplicationStatuses.RequestWithdrawal}
                    {#if fileData.type === 0 && ($loggedInUser?.userRoles?.includes(UserRoles.PatentExaminer) || $loggedInUser?.userRoles?.includes(UserRoles.PatentDesignRegistrar) || $loggedInUser?.userRoles?.includes(UserRoles.SuperAdmin))}
                      <DropdownMenu.Item
                        on:click={() =>
                          openWithdrawalDialog(fileData.fileId, application.id)}
                      >
                        View Withdrawal Application
                      </DropdownMenu.Item>
                    {:else if fileData.type === 1 && ($loggedInUser?.userRoles?.includes(UserRoles.DesignExaminer) || $loggedInUser?.userRoles?.includes(UserRoles.SuperAdmin))}
                      <DropdownMenu.Item
                        on:click={() =>
                          openWithdrawalDialog(fileData.fileId, application.id)}
                      >
                        View Withdrawal Application
                      </DropdownMenu.Item>
                    {:else if fileData.type === 2 && ($loggedInUser?.userRoles?.includes(UserRoles.TrademarkAcceptance) || $loggedInUser?.userRoles?.includes(UserRoles.SuperAdmin))}
                      <DropdownMenu.Item
                        on:click={() =>
                          openWithdrawalDialog(fileData.fileId, application.id)}
                      >
                        View Withdrawal Application
                      </DropdownMenu.Item>
                    {/if}
                  {/if}
                  <!-- Design Amendment Application -->
                  {#if application.applicationType === FormApplicationTypes.Amendment && fileData.type === FileTypes.Design && application.currentStatus != null && [ApplicationStatuses.AwaitingRecordalProcess, ApplicationStatuses.Approved, ApplicationStatuses.Rejected].includes(application.currentStatus) && ($loggedInUser?.userRoles?.includes(UserRoles.DesignExaminer) || $loggedInUser?.userRoles?.includes(UserRoles.SuperAdmin))}
                    <DropdownMenu.Item
                      on:click={() =>
                        openDesignAmendmentDialog(
                          fileData.fileId,
                          application.id,
                          application.currentStatus ?? 0,
                        )}
                    >
                      View Application
                    </DropdownMenu.Item>
                  {/if}
                  <!-- Offline Renewal — Patent & Design -->
                  {#if application.applicationType === FormApplicationTypes.OfflineRenewalRequest && application.currentStatus != null && [ApplicationStatuses.AwaitingRenewalConfirmation, ApplicationStatuses.Approved, ApplicationStatuses.Rejected].includes(application.currentStatus) && (fileData.type === FileTypes.Patent || fileData.type === FileTypes.Design) && ($loggedInUser?.userRoles?.includes(UserRoles.PatentCertification) || $loggedInUser?.userRoles?.includes(UserRoles.PatentDesignRegistrar) || $loggedInUser?.userRoles?.includes(UserRoles.SuperAdmin))}
                    <DropdownMenu.Item
                      on:click={() =>
                        openOfflineRenewalDialog(
                          application.id,
                          application.currentStatus ?? 0,
                        )}
                    >
                      View Application
                    </DropdownMenu.Item>
                  {/if}
                  <!-- Offline Renewal — Trademark -->
                  {#if application.applicationType === FormApplicationTypes.OfflineRenewalRequest && application.currentStatus != null && [ApplicationStatuses.AwaitingRenewalConfirmation, ApplicationStatuses.Approved, ApplicationStatuses.Rejected].includes(application.currentStatus) && fileData.type === FileTypes.Trademark && ($loggedInUser?.userRoles?.includes(UserRoles.TrademarkCertification) || $loggedInUser?.userRoles?.includes(UserRoles.TrademarkRegistrar) || $loggedInUser?.userRoles?.includes(UserRoles.SuperAdmin))}
                    <DropdownMenu.Item
                      on:click={() =>
                        openOfflineRenewalDialog(
                          application.id,
                          application.currentStatus ?? 0,
                        )}
                    >
                      View Application
                    </DropdownMenu.Item>
                  {/if}
                  <!-- Clerical Update / Amendment (Trademark & Patent) -->
                  {#if ((application.applicationType == FormApplicationTypes.ClericalUpdate || application.applicationType == FormApplicationTypes.Amendment || application.applicationType == FormApplicationTypes.Reclassification) && fileData.type === FileTypes.Trademark && application.currentStatus !== ApplicationStatuses.AwaitingPayment) || (application.applicationType === FormApplicationTypes.Amendment && fileData.type === FileTypes.Patent && application.currentStatus != null && [ApplicationStatuses.AwaitingRecordalProcess, ApplicationStatuses.Approved, ApplicationStatuses.Rejected].includes(application.currentStatus))}
                    {#if (fileData.type === FileTypes.Trademark && $loggedInUser?.userRoles && [UserRoles.Staff, UserRoles.Tech, UserRoles.SuperAdmin].some( (r) => $loggedInUser.userRoles.includes(r), )) || (fileData.type === FileTypes.Patent && ($loggedInUser?.userRoles?.includes(UserRoles.PatentExaminer) || $loggedInUser?.userRoles?.includes(UserRoles.PatentDesignRegistrar) || $loggedInUser?.userRoles?.includes(UserRoles.SuperAdmin)))}
                      <DropdownMenu.Item
                        on:click={() => {
                          if (fileData.type === FileTypes.Patent) {
                            openPatentAmendmentDialog(
                              fileData.fileId,
                              application.id,
                              application.currentStatus ?? 0,
                            );
                          } else {
                            viewRecordalData(application);
                          }
                        }}>View Application</DropdownMenu.Item
                      >
                    {/if}
                  {/if}

                  <!-- View Opposition -->
                  {#if fileData.fileStatus === ApplicationStatuses.NewOpposition}
                    <DropdownMenu.Item
                      on:click={async () => {
                        oppositionDetailLoading = true;
                        try {
                          const res = await authFetch(
                            `${baseURL}/api/opposition/loadSummary?quantity=1&skip=0&fileId=${fileData.fileId}`,
                          );
                          if (res.ok) {
                            const json = await res.json();
                            const oppList = json.data || [];
                            if (oppList.length > 0) {
                              viewOppositionDetail(fileData.fileId);
                            } else {
                              showToast(
                                "error",
                                "No opposition found for this file",
                              );
                            }
                          } else {
                            showToast("error", "Failed to load opposition");
                          }
                        } catch (e) {
                          showToast("error", "Error loading opposition");
                        } finally {
                          oppositionDetailLoading = false;
                        }
                      }}
                    >
                      View Opposition
                    </DropdownMenu.Item>
                  {/if}

                  <!-- Recall Application (for all types) -->
                  {#if Array.isArray($loggedInUser?.userRoles) && [UserRoles.SuperAdmin, UserRoles.Tech, UserRoles.TrademarkRegistrar, UserRoles.ActingTrademarkRegistrar, UserRoles.PatentDesignRegistrar, UserRoles.TrademarkExaminer].some( (r) => $loggedInUser.userRoles.includes(r), )}
                    <DropdownMenu.Item
                      on:click={() => changeStatus(application)}
                    >
                      Recall Application
                    </DropdownMenu.Item>
                  {/if}

                  <!-- Verify Payment -->
                  {#if application.paymentId !== null && application.paymentId !== "Free"}
                    <DropdownMenu.Item
                      on:click={async () =>
                        await checkPayment(application, application.paymentId)}
                    >
                      Verify Payment ({application.paymentId ?? "-"})
                    </DropdownMenu.Item>
                  {/if}

                  <!-- Verify Certificate Payment -->
                  {#if application.certificatePaymentId != null}
                    <DropdownMenu.Item
                      on:click={async () =>
                        await checkPayment(
                          application,
                          application.certificatePaymentId ?? null,
                        )}
                    >
                      Verify Certificate payment ({application.certificatePaymentId})
                    </DropdownMenu.Item>
                  {/if}

                  <!-- LETTERS -->

                  {#if application.currentStatus !== ApplicationStatuses.AwaitingPayment}
                    <DropdownMenu.Separator />
                    <DropdownMenu.Label>Print</DropdownMenu.Label>
                    <DropdownMenu.Separator />
                    {#if application.applicationType === FormApplicationTypes.NewApplication && application.currentStatus !== ApplicationStatuses.AwaitingPayment}
                      <DropdownMenu.Item
                        on:click={() => {
                          generateLetter(application, 0, 1);
                        }}>Acknowledgement Letter</DropdownMenu.Item
                      >
                      <DropdownMenu.Item
                        on:click={() => {
                          generateLetter(application, 0, 37);
                        }}>Receipt</DropdownMenu.Item
                      >
                    {/if}
                    <!-- Appeal Docs -->
                    {#if fileData.type === FileTypes.Trademark && application.applicationType === FormApplicationTypes.AppealRequest && application.currentStatus === ApplicationStatuses.Approved}
                      <DropdownMenu.Item
                        on:click={() => {
                          generateLetter(application, 13, 2);
                        }}>Acceptance Letter</DropdownMenu.Item
                      >
                    {/if}
                    <!-- Merger Docs -->
                    {#if fileData.type === FileTypes.Trademark && application.applicationType === FormApplicationTypes.Merger && application.currentStatus !== ApplicationStatuses.AwaitingPayment}
                      <DropdownMenu.Item
                        on:click={() => {
                          generateLetter(application, 8, 26);
                        }}>Merger Acknowledgement</DropdownMenu.Item
                      >
                      <DropdownMenu.Item
                        on:click={() => {
                          generateLetter(application, 8, 25);
                        }}>Merger Receipt</DropdownMenu.Item
                      >
                      {#if application.currentStatus === ApplicationStatuses.Approved}
                        <DropdownMenu.Item
                          on:click={() => {
                            generateLetter(application, 8, 27);
                          }}>Certificate of Merger</DropdownMenu.Item
                        >
                      {/if}
                    {/if}
                    <!-- Assignment docs -->
                    {#if fileData.type === FileTypes.Trademark && application.applicationType === FormApplicationTypes.Assignment && application.currentStatus !== ApplicationStatuses.AwaitingPayment}
                      <DropdownMenu.Item
                        on:click={() => {
                          generateLetter(application, 5, 12);
                        }}>Assignment Acknowledgement</DropdownMenu.Item
                      >
                      <DropdownMenu.Item
                        on:click={() => {
                          generateLetter(application, 5, 11);
                        }}>Assignment Receipt</DropdownMenu.Item
                      >
                      {#if application.currentStatus === ApplicationStatuses.Approved}
                        <DropdownMenu.Item
                          on:click={() => {
                            generateLetter(application, 5, 13);
                          }}>Certificate of Assignment</DropdownMenu.Item
                        >
                      {/if}
                    {/if}
                    <!-- Registered user docs -->
                    {#if fileData.type === FileTypes.Trademark && application.applicationType === FormApplicationTypes.RegisteredUser && application.currentStatus !== ApplicationStatuses.AwaitingPayment}
                      <DropdownMenu.Item
                        on:click={() => {
                          generateLetter(application, 7, 29);
                        }}>Registered User Acknowledgement</DropdownMenu.Item
                      >
                      <DropdownMenu.Item
                        on:click={() => {
                          generateLetter(application, 7, 28);
                        }}>Registered User Receipt</DropdownMenu.Item
                      >
                      {#if application.currentStatus === ApplicationStatuses.Approved}
                        <DropdownMenu.Item
                          on:click={() => {
                            generateLetter(application, 7, 30);
                          }}>Certificate of Registered User</DropdownMenu.Item
                        >
                      {/if}
                    {/if}
                    <!-- Change of Name docs -->
                    {#if fileData.type === FileTypes.Trademark && application.applicationType === FormApplicationTypes.ChangeOfName && application.currentStatus !== ApplicationStatuses.AwaitingPayment}
                      <DropdownMenu.Item
                        on:click={() => {
                          generateLetter(application, 9, 32);
                        }}>Change of Name Acknowledgement</DropdownMenu.Item
                      >
                      <DropdownMenu.Item
                        on:click={() => {
                          generateLetter(application, 9, 34);
                        }}>Change of Name Receipt</DropdownMenu.Item
                      >
                      {#if application.currentStatus === ApplicationStatuses.Approved || application.currentStatus === ApplicationStatuses.AutoApproved}
                        <DropdownMenu.Item
                          on:click={() => {
                            generateLetter(application, 9, 48);
                          }}>Certificate of Change of Name</DropdownMenu.Item
                        >
                      {/if}
                    {/if}
                    <!-- Change of Address docs -->
                    {#if fileData.type === FileTypes.Trademark && application.applicationType === FormApplicationTypes.ChangeOfAddress && application.currentStatus !== ApplicationStatuses.AwaitingPayment}
                      <DropdownMenu.Item
                        on:click={() => {
                          generateLetter(application, 10, 31);
                        }}>Change of Address Acknowledgement</DropdownMenu.Item
                      >
                      <DropdownMenu.Item
                        on:click={() => {
                          generateLetter(application, 10, 33);
                        }}>Change of Address Receipt</DropdownMenu.Item
                      >
                      {#if application.currentStatus === ApplicationStatuses.Approved || application.currentStatus === ApplicationStatuses.AutoApproved}
                        <DropdownMenu.Item
                          on:click={() => {
                            generateLetter(application, 10, 49);
                          }}>Certificate of Change of Address</DropdownMenu.Item
                        >
                      {/if}
                    {/if}
                    <!-- Clerical Update Docs -->
                    {#if application.applicationType === FormApplicationTypes.ClericalUpdate && application.currentStatus !== ApplicationStatuses.AwaitingPayment}
                      <DropdownMenu.Item
                        on:click={() => {
                          generateLetter(application, 11, 36);
                        }}>Clerical Update Acknowledgement</DropdownMenu.Item
                      >
                      <DropdownMenu.Item
                        on:click={() => {
                          generateLetter(application, 11, 35);
                        }}>Clerical Update Receipt</DropdownMenu.Item
                      >
                    {/if}
                    <!-- Certification Docs -->
                    {#if application.applicationType === FormApplicationTypes.Certification && application.currentStatus !== ApplicationStatuses.AwaitingCertification}
                      <DropdownMenu.Item
                        on:click={() => {
                          generateLetter(application, 18, 21);
                        }}>Certificate Acknowledgement</DropdownMenu.Item
                      >
                      <DropdownMenu.Item
                        on:click={() => {
                          generateLetter(application, 18, 22);
                        }}>Certificate Payment Receipt</DropdownMenu.Item
                      >
                      {#if application.currentStatus === ApplicationStatuses.Active}
                        <DropdownMenu.Item
                          on:click={() => {
                            generateLetter(application, 18, 3);
                          }}>Certificate</DropdownMenu.Item
                        >
                      {/if}
                    {/if}
                    <!-- Certificate -->
                    {#if (application.certificatePaymentId != null || fileData.type === FileTypes.Patent) && application.currentStatus === ApplicationStatuses.Active}
                      {#if $loggedInUser?.userRoles && [UserRoles.TrademarkCertification, UserRoles.Tech, UserRoles.SuperAdmin].some( (r) => $loggedInUser.userRoles.includes(r), )}
                        <DropdownMenu.Item
                          on:click={() => certificate(application)}
                        >
                          Certificate
                        </DropdownMenu.Item>
                      {/if}

                      <!-- Renewal docs -->
                    {:else if application.applicationType == FormApplicationTypes.LicenseRenewal && (application.currentStatus === ApplicationStatuses.Approved || application.currentStatus === ApplicationStatuses.AutoApproved)}
                      {#if $loggedInUser?.userRoles && [UserRoles.TrademarkCertification, UserRoles.Tech, UserRoles.SuperAdmin].some( (r) => $loggedInUser.userRoles.includes(r), )}
                        <DropdownMenu.Item
                          on:click={() => renewalCertificate(application)}
                        >
                          Renewal Certificate</DropdownMenu.Item
                        >
                      {/if}
                    {/if}
                  {/if}<!-- end LETTERS guard -->
                  </DropdownMenu.Group>
                </DropdownMenu.Content>
              </DropdownMenu.Root>
            </div>
          </Table.Cell>
        </Table.Row>
      {:else}
        <Table.Row class="hover:bg-transparent">
          <Table.Cell colspan={6} class="py-16 text-center">
            <p class="text-sm font-medium text-foreground">
              No applications yet
            </p>
            <p class="mt-1 text-sm text-muted-foreground">
              Applications made on this file will appear here.
            </p>
          </Table.Cell>
        </Table.Row>
      {/each}
    </Table.Body>
  </Table.Root>
</div>

<Sheet.Root bind:open={showOppositionDetail}>
  <Sheet.Content
    side="right"
    class="w-full overflow-y-auto border-0 sm:max-w-2xl"
  >
    {#if oppositionDetailLoading}
      <div class="flex h-full items-center justify-center" role="status">
        <LoaderCircle class="h-6 w-6 text-green-700 motion-safe:animate-spin" />
      </div>
    {:else if selectedOpposition}
      <Sheet.Header>
        <Sheet.Title>Opposition details</Sheet.Title>
        <Sheet.Description>
          File
          <span class="font-medium text-foreground">
            {selectedOpposition.fileNumber}
          </span>
        </Sheet.Description>
      </Sheet.Header>

      {#if fileOppositions.length > 1}
        <div class="mt-5">
          <div class="flex gap-1 overflow-x-auto">
            {#each fileOppositions as opp, idx}
              <button
                type="button"
                aria-pressed={activeOppositionIndex === idx}
                on:click={() => switchOpposition(idx)}
                class="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700/40 {activeOppositionIndex ===
                idx
                  ? 'bg-green-800 text-white'
                  : 'bg-muted text-foreground hover:bg-foreground/10'}"
              >
                Opposition {idx + 1}
                <span class="ml-1 text-xs opacity-70">
                  ({opp.name?.split(" ")[0] ?? "Unknown"})
                </span>
              </button>
            {/each}
          </div>
          <p class="mt-2 text-xs text-muted-foreground">
            Showing {activeOppositionIndex + 1} of {fileOppositions.length} oppositions
            on this file
          </p>
        </div>
      {/if}

      <div class="mt-6 space-y-6">
        <section class={panelClass}>
          <dl class="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            <DetailField label="Opposition ID">
              <span class="font-mono" title={selectedOpposition.id}>
                OPP-{selectedOpposition.id?.slice(0, 8).toUpperCase()}
              </span>
            </DetailField>
            <DetailField label="File status">
              <AppStatusTag value={selectedOpposition.fileStatus} />
            </DetailField>
            <DetailField label="Opposition application status">
              {#if oppositionStatus === 36}
                <AppStatusTag value={36} />
              {:else if counterStatementFiled}
                <span class="{statusChip} bg-orange-100 text-orange-900">
                  Awaiting Statutory Declaration
                </span>
              {:else if oppositionStatus === 30 || oppositionStatus === 29 || oppositionStatus === 31}
                <span class="{statusChip} bg-amber-100 text-amber-900">
                  Awaiting Counter Statement
                </span>
              {:else}
                <AppStatusTag value={oppositionStatus} />
              {/if}
            </DetailField>
            <DetailField label="Counter statement">
              {#if counterStatementFiled}
                Filed
                {#if selectedOpposition.counterStatementDate}
                  on {mapDateToString(selectedOpposition.counterStatementDate)}
                {/if}
              {:else}
                Not filed yet
              {/if}
            </DetailField>
            <DetailField label="Payment reference">
              <span class="font-mono">
                {selectedOpposition.paymentId ?? selectedOpposition.rrr ?? "—"}
              </span>
            </DetailField>
            <DetailField
              label="Opposition date"
              value={mapDateToString(selectedOpposition.date)}
            />
          </dl>
        </section>

        <section>
          <h3 class={sectionLabel}>Opposer information</h3>
          <dl class="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">
            <DetailField label="Name" value={selectedOpposition.name} />
            <DetailField label="Email" value={selectedOpposition.email} />
            <DetailField label="Phone" value={selectedOpposition.phone} />
            <DetailField
              label="Nationality"
              value={selectedOpposition.nationality}
            />
            <div class="sm:col-span-2">
              <DetailField label="Address" value={selectedOpposition.address} />
            </div>
          </dl>
        </section>

        <section>
          <h3 class={sectionLabel}>Grounds for opposition</h3>
          <p class="mt-3 whitespace-pre-wrap text-sm text-foreground">
            {selectedOpposition.reason}
          </p>
        </section>

        {#if selectedOpposition.supportingDocs && selectedOpposition.supportingDocs.length > 0}
          <section>
            <h3 class={sectionLabel}>Supporting documents</h3>
            <div class="mt-3 flex flex-wrap gap-2">
              {#each selectedOpposition.supportingDocs as doc, idx}
                <Button
                  variant="secondary"
                  size="sm"
                  class="gap-1.5"
                  href={doc}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <FileText class="h-4 w-4" />
                  Document {idx + 1}
                </Button>
              {/each}
            </div>
          </section>
        {/if}

        {#if counterStatements.length > 0}
          <section>
            <h3 class={sectionLabel}>Counter statements</h3>
            <div class="mt-3 space-y-3">
              {#each counterStatements as cs, idx}
                <div class={panelClass}>
                  <div class="flex items-start justify-between gap-4">
                    <p class="text-sm font-semibold text-foreground">
                      Counter statement {idx + 1}
                    </p>
                    <p class="text-xs text-muted-foreground">
                      {mapDateToString(cs.submittedDate)}
                    </p>
                  </div>
                  <p class="mt-2 whitespace-pre-wrap text-sm text-foreground">
                    {cs.text}
                  </p>
                  {#if cs.attachments && cs.attachments.length > 0}
                    <div class="mt-3 flex flex-wrap gap-2">
                      {#each cs.attachments as attachment, attachmentIndex}
                        <Button
                          variant="ghost"
                          size="sm"
                          class="gap-1.5 bg-background hover:bg-background/60"
                          href={attachment}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <FileText class="h-4 w-4" />
                          Document {attachmentIndex + 1}
                        </Button>
                      {/each}
                    </div>
                  {/if}
                </div>
              {/each}
            </div>
          </section>
        {/if}

        {#if selectedOpposition.statutoryDeclarations && selectedOpposition.statutoryDeclarations.length > 0}
          <section>
            <h3 class={sectionLabel}>Statutory declarations</h3>
            <div class="mt-3 space-y-3">
              {#each selectedOpposition.statutoryDeclarations as sd, idx}
                <div class={panelClass}>
                  <div class="flex items-start justify-between gap-4">
                    <div class="flex flex-wrap items-center gap-2">
                      <p class="text-sm font-semibold text-foreground">
                        Declaration {idx + 1}
                      </p>
                      <span
                        class="{statusChip} {sd.role === 'applicant'
                          ? 'bg-green-100 text-green-900'
                          : 'bg-slate-200 text-slate-800'}"
                      >
                        {sd.role === "applicant" ? "Applicant" : "Opposer"}
                      </span>
                    </div>
                    <p class="text-xs text-muted-foreground">
                      {mapDateToString(sd.submittedDate ?? sd.dateCreated)}
                    </p>
                  </div>
                  {#if sd.text || sd.comment}
                    <p class="mt-2 whitespace-pre-wrap text-sm text-foreground">
                      {sd.text ?? sd.comment}
                    </p>
                  {/if}
                  {#if sd.attachments && sd.attachments.length > 0}
                    <div class="mt-3 flex flex-wrap gap-2">
                      {#each sd.attachments as attachment, attachmentIndex}
                        <Button
                          variant="ghost"
                          size="sm"
                          class="gap-1.5 bg-background hover:bg-background/60"
                          href={attachment}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <FileText class="h-4 w-4" />
                          Document {attachmentIndex + 1}
                        </Button>
                      {/each}
                    </div>
                  {/if}
                </div>
              {/each}
            </div>
          </section>
        {/if}
      </div>

      {#if !selectedOpposition.hasCounterStatement || selectedOpposition.oppositionStatus === 31}
        <Button
          class="mt-8 w-full {primaryButton}"
          on:click={() => {
            const fileNumber = selectedOpposition.fileNumber;
            const oppId = selectedOpposition.id;
            window.location.href = `/opposition?step=counterstatement&fileNumber=${fileNumber}&oppositionId=${oppId}`;
          }}
        >
          File counter statement
        </Button>
      {/if}

      {#if counterStatementFiled && !hasApplicantDeclaration}
        <Button
          class="mt-8 w-full {primaryButton}"
          on:click={() => {
            const fileNumber = selectedOpposition.fileNumber;
            const oppId = selectedOpposition.id;
            window.location.href = `/opposition?step=statutorydeclaration&role=applicant&fileNumber=${fileNumber}&oppositionId=${oppId}`;
          }}
        >
          File statutory declaration
        </Button>
      {/if}
    {/if}
  </Sheet.Content>
</Sheet.Root>
