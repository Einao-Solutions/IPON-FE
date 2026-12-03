<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import {
    ApplicationStatuses,
    baseURL,
    ClericalUpdateTypes,
    FileTypes,
    type DesignCreator,
  } from "$lib/helpers";
  import { page } from "$app/stores";
  import { get } from "svelte/store";
  import Icon from "@iconify/svelte";
  import { loggedInUser, loggedInToken } from "$lib/store";
  import { text } from "d3";
  import { showTreatUpdateAppButton } from "../../../dataview/datahelpers";
  import { toast } from "svelte-sonner";
  import { countriesMap, tradeMarkClassesMap } from "$lib/constants";
  import { boolean } from "zod";
  import type { DesignTypes } from "$lib/designutils";
  import { mapDesignTypeToString } from "$lib/designutils";
  import { authFetch } from "$lib/utils/authFetch";

  let error: string | null = null;
  let isProcessing = false;
  let isLoading = false;
  let updateType: ClericalUpdateTypes | null = null;
  let fileType: FileTypes | null = null;
  let inventors: InventorInfo[] = [];
  let openInventors: Record<number, boolean> = {};
  let inventorsMarkedForDeletion: number[] = [];
  let firstPriorityInfo: PriorityInfo = { number: "", country: "", date: "" };
  let priorityInfoList: PriorityInfo[] = [];
  let patentTypeValue: number | null = null;
  let currentFirstPriorityInfo: PriorityInfo[] = [];
  let currentPriorityInfo: PriorityInfo[] = [];
  let currentDesignAttachments: string[] = [];

  interface FileInfo {
    fileTitle: string;
    representation: File | null;
    representationUrl: string | null;
    fileClass: number;
    fileStatus: ApplicationStatuses | null;
    classDescription: string | null;
    fileId: string | null;
    paymentRRR: string | null;
    cost: number | null;
    serviceFee: number | null;
    applicantName: string;
    applicantPhone: string | null;
    applicantEmail: string | null;
    applicantAddress: string | null;
    applicantNationality: string | null;
    correspondenceName: string | null;
    correspondencePhone: string | null;
    correspondenceEmail: string | null;
    correspondenceAddress: string | null;
    updateType: ClericalUpdateTypes | null;
    fileType: FileTypes | null;
    trademarkLogo: string | null;
    disclaimer: string | null;
    noveltyStatement?: string | null;
    designType: number | null;
    designCreators: DesignCreator[] | null;
    designAttachments: string[] | null;
    trademarkType?: number | null;
    inventors?: InventorInfo[] | null;
    patentType?: number | null;
    additionalDescription?: string | null;
  }
  interface NewData {
    fileTitle: string;
    Representation: File | null;
    representationUrl: string | null;
    PowerOfAttorney: File | null;
    OtherAttachment: File | null;
    fileClass: number;
    classDescription: string | null;
    fileId: string | null;
    paymentRRR: string | null;
    cost: number | null;
    serviceFee: number | null;
    applicantName: string;
    applicantPhone: string | null;
    applicantEmail: string | null;
    applicantAddress: string | null;
    applicantNationality: string | null;
    correspondenceName: string | null;
    correspondencePhone: string | null;
    correspondenceEmail: string | null;
    correspondenceAddress: string | null;
    updateType: ClericalUpdateTypes | null;
    trademarkLogo: string | null;
    trademarkType: number | null;
    wordMark: string | null;
    disclaimer: string | null;
    noveltyStatement?: string | null;
    designType: DesignTypes | null;
    designCreators: DesignCreator[] | [];
    titleOfDesign?: string | null;
    DesignAttachments: File[];
    additionalDescription?: string | null;
  }
  interface InventorInfo {
    id: string;
    name: string;
    address?: string;
    email?: string;
    phone?: string;
    country?: string;
    state?: string;
    city?: string;
  }
  interface PriorityInfo {
    number: string;
    country: string;
    date: string;
  }
  let fileInfo: FileInfo = {
    fileTitle: "",
    representation: null,
    representationUrl: null,
    fileClass: 0,
    fileStatus: null,
    classDescription: null,
    fileId: null,
    paymentRRR: null,
    cost: null,
    serviceFee: null,
    applicantName: "",
    applicantPhone: null,
    applicantEmail: null,
    applicantAddress: null,
    applicantNationality: null,
    correspondenceName: null,
    correspondencePhone: null,
    correspondenceEmail: null,
    correspondenceAddress: null,
    updateType: null,
    trademarkType: null,
    trademarkLogo: null,
    fileType: null,
    disclaimer: null,
    noveltyStatement: null,
    designType: null,
    designCreators: [],
    designAttachments: [],
    inventors: [],
    patentType: null,
    additionalDescription: null,
  };

  const pageData = get(page);

  onMount(async () => {
    const fileNumber = pageData.url.searchParams.get("fileId") ?? "";
    const fileTypeParam = pageData.url.searchParams.get("fileType");
    const parsed = Number(fileTypeParam);
    const validValues = Object.values(FileTypes).filter(
      (v) => typeof v === "number",
    ) as number[];
    fileType =
      !Number.isNaN(parsed) && validValues.includes(parsed)
        ? (parsed as FileTypes)
        : null;

    const updateTypeParam = pageData.url.searchParams.get("updateType") ?? "";
    const upt = Number(updateTypeParam);
    const validUp = Object.values(ClericalUpdateTypes).filter(
      (v) => typeof v === "number",
    ) as number[];

    updateType =
      !Number.isNaN(upt) && validUp.includes(upt)
        ? (upt as ClericalUpdateTypes)
        : null;

    await setData(fileNumber, fileType, updateType);

    // Initialize newData.designCreators with existing creators
    if (fileInfo.designCreators && fileInfo.designCreators.length > 0) {
      newData.designCreators = fileInfo.designCreators.map((creator) => ({
        id: creator.id || "",
        name: creator.name || "",
        email: creator.email || "",
        phone: creator.phone || "",
        address: creator.address || "",
        country: creator.country || "",
      }));
    }
  });
  interface ClassOption {
    id: number;
    name: string;
  }
  const classOptions: ClassOption[] = [
    {
      id: 1,
      name: "Class 1 - Chemicals used in industry, science, agriculture, etc.",
    },
    {
      id: 2,
      name: "Class 2 - Paints, varnishes, preservatives, colorants",
    },
    { id: 3, name: "Class 3 - Cleaning, cosmetics, soaps, perfumery" },
    { id: 4, name: "Class 4 - Industrial oils, greases, candles, fuels" },
    { id: 5, name: "Class 5 - Pharmaceuticals, veterinary, disinfectants" },
    { id: 6, name: "Class 6 - Common metals, building materials, safes" },
    { id: 7, name: "Class 7 - Machines, motors (not for land vehicles)" },
    { id: 8, name: "Class 8 - Hand tools, cutlery, razors" },
    { id: 9, name: "Class 9 - Scientific, electrical, computer apparatus" },
    { id: 10, name: "Class 10 - Medical, surgical, dental instruments" },
    { id: 11, name: "Class 11 - Lighting, heating, cooking appliances" },
    { id: 12, name: "Vehicles, locomotion apparatus" },
    { id: 13, name: "Class 13 - Firearms, ammunition, fireworks" },
    { id: 14, name: "Class 14 - Jewelry, watches, precious metals" },
    { id: 15, name: "Class 15 - Musical instruments and accessories" },
    { id: 16, name: "Class 16 - Paper, printed matter, stationery" },
    { id: 17, name: "Class 17 - Rubber, plastics, insulation materials" },
    { id: 18, name: "Class 18 - Leather goods, bags, umbrellas" },
    { id: 19, name: "Class 19 - Non-metallic building materials" },
    { id: 20, name: "Class 20 - Furniture, mirrors, non-metal articles" },
    { id: 21, name: "Class 21 - Household utensils, glassware, brushes" },
    { id: 22, name: "Class 22 - Ropes, tents, padding materials" },
    { id: 23, name: "Class 23 - Yarns and threads for textile use" },
    { id: 24, name: "Class 24 - Textiles, bed and table covers" },
    { id: 25, name: "Class 25 - Clothing, footwear, headgear" },
    { id: 26, name: "Class 26 - Lace, embroidery, buttons" },
    { id: 27, name: "Class 27 - Carpets, rugs, wall hangings" },
    { id: 28, name: "Class 28 - Games, toys, sports equipment" },
    { id: 29, name: "Class 29 - Meat, fish, dairy, prepared meals" },
    { id: 30, name: "Class 30 - Coffee, tea, bakery, spices" },
    { id: 31, name: "Class 31 - Agriculture, live animals, plants" },
    { id: 32, name: "Class 32 - Beers, non-alcoholic beverages" },
    { id: 33, name: "Class 33 - Alcoholic beverages (except beer)" },
    { id: 34, name: "Class 34 - Tobacco, smokers' articles" },
    { id: 35, name: "Class 35 - Advertising, business management" },
    { id: 36, name: "Class 36 - Insurance, financial, real estate" },
    { id: 37, name: "Class 37 - Construction, repair, installation" },
    { id: 38, name: "Class 38 - Telecommunications" },
    { id: 39, name: "Class 39 - Transport, packaging, travel" },
    { id: 40, name: "Class 40 - Treatment of materials, printing" },
    { id: 41, name: "Class 41 - Education, entertainment, training" },
    { id: 42, name: "Class 42 - Scientific, tech services, software dev" },
    { id: 43, name: "Class 43 - Food services, temporary accommodation" },
    { id: 44, name: "Class 44 - Medical, veterinary, agriculture" },
    { id: 45, name: "Class 45 - Legal, security, social services" },
  ];

  async function setData(
    fileNumber: string,
    fileType: FileTypes | null,
    updateType: ClericalUpdateTypes | null,
  ): Promise<void> {
    isLoading = true;
    try {
      const requestBody = {
        UserId: $loggedInUser?.id,
        FileNumber: fileNumber,
        FileType: fileType,
        UpdateType: updateType,
      };

      const res = await fetch(`${baseURL}/api/files/GetClericalUpdateCost`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${$loggedInToken}`,
        },
        body: JSON.stringify(requestBody),
      });
      if (!res.ok) {
        error = "Unable to retrieve cost info.";
        return;
      }
      const data = await res.json();

      // Assign to fileInfo using the FileInfo interface
      fileInfo = {
        fileTitle: data.fileTitle ?? "",
        representation: null,
        fileClass: data.fileClass ?? null,
        classDescription: data.classDescription ?? null,
        fileId: data.fileId ?? null,
        fileStatus: Number(data.fileStatus) as ApplicationStatuses,
        fileType: data.fileType,
        paymentRRR: data.paymentRRR ?? null,
        cost: data.cost ?? null,
        serviceFee: data.serviceFee ?? null,
        applicantName: data.applicantName ?? "",
        applicantPhone: data.applicantPhone ?? null,
        applicantEmail: data.applicantEmail ?? null,
        applicantAddress: data.applicantAddress ?? "",
        applicantNationality: data.applicantNationality ?? "",
        correspondenceName: data.correspondenceName ?? null,
        correspondencePhone: data.correspondencePhone ?? null,
        correspondenceEmail: data.correspondenceEmail ?? null,
        correspondenceAddress: data.correspondenceAddress ?? null,
        representationUrl: data.representationUrl ?? null,
        updateType: updateType,
        trademarkLogo: data.trademarkLogo ?? null,
        trademarkType: data.trademarkType ?? null,
        disclaimer: data.disclaimer ?? null,
        noveltyStatement: data.noveltyStatement ?? null,
        designType: data.designType ?? null,
        designCreators: data.designCreators ?? [],
        designAttachments: data.existingDesignAttachments ?? [],
        inventors: (data.inventors ?? []).map((inventor: InventorInfo) => ({
          ...inventor,
        })),
        additionalDescription: data.additionalDescription ?? null,
      };
      currentDesignAttachments = [...(fileInfo.designAttachments ?? [])];
      if (updateType === ClericalUpdateTypes.EditInventors && data.inventors) {
        inventors = data.inventors;
        openInventors = {};
        inventors.forEach((_, i) => (openInventors[i] = false));
      }
      if (updateType === ClericalUpdateTypes.PriorityInfo) {
        patentTypeValue = data.patentType ?? null;
        currentFirstPriorityInfo = Array.isArray(data.firstPriorityInfo)
          ? data.firstPriorityInfo.map((info: PriorityInfo) => ({ ...info }))
          : [];
        currentPriorityInfo = Array.isArray(data.priorityInfo)
          ? data.priorityInfo.map((info: PriorityInfo) => ({ ...info }))
          : [];

        if (
          isPCTorConventional() &&
          Array.isArray(data.firstPriorityInfo) &&
          data.firstPriorityInfo.length > 0
        ) {
          firstPriorityInfo = { ...data.firstPriorityInfo[0] };
        } else {
          firstPriorityInfo = { number: "", country: "", date: "" };
        }

        if (Array.isArray(data.priorityInfo) && data.priorityInfo.length > 0) {
          priorityInfoList = data.priorityInfo.map((p: PriorityInfo) => ({
            ...p,
          }));
        } else {
          priorityInfoList = [{ number: "", country: "", date: "" }];
        }
      }
    } catch (err) {
      error = "Error fetching change of name cost.";
      console.error(err);
    } finally {
      isLoading = false;
    }
  }

  let newData: NewData = {
    fileTitle: "",
    Representation: null,
    representationUrl: null,
    PowerOfAttorney: null,
    fileClass: 0,
    classDescription: null,
    fileId: null,
    paymentRRR: null,
    cost: null,
    serviceFee: null,
    applicantName: "",
    applicantPhone: null,
    applicantEmail: null,
    applicantAddress: null,
    applicantNationality: null,
    correspondenceName: null,
    correspondencePhone: null,
    correspondenceEmail: null,
    correspondenceAddress: null,
    updateType: null,
    trademarkLogo: null,
    trademarkType: null,
    wordMark: null,
    disclaimer: null,
    OtherAttachment: null,
    noveltyStatement: null,
    designType: null,
    titleOfDesign: null,
    designCreators: [],
    DesignAttachments: [],
  };

  function getFormTitle(type: ClericalUpdateTypes | null): string {
    switch (type) {
      case ClericalUpdateTypes.CorrespondenceInformation:
        return "Application for Clerical Update of Correspondence Information";

      case ClericalUpdateTypes.DesignInformation:
        return "Application for Clerical Update of Design Information";

      case ClericalUpdateTypes.CreatorInformation:
        return "Application for Clerical Update of Creator Information";

      case ClericalUpdateTypes.DesignAttachments:
        return "Application for Clerical Update of Design Attachments";

      case ClericalUpdateTypes.ApplicantName:
        return "Application for Clerical Update of Applicant Name";

      case ClericalUpdateTypes.ApplicantAddress:
        return "Application for Clerical Update of Applicant Address";

      case ClericalUpdateTypes.FileClass:
        return "Application for Clerical Update of File Class / Description";

      case ClericalUpdateTypes.FileTitle:
        return "Application for Clerical Update of File Title / Representation";

      case ClericalUpdateTypes.AddApplicant:
        return "Application for Clerical Update – Add Applicant";

      case ClericalUpdateTypes.RemoveApplicant:
        return "Application for Clerical Update – Remove Applicant";

      case ClericalUpdateTypes.AddAndRemoveApplicant:
        return "Application for Clerical Update – Add and Remove Applicant";

      case ClericalUpdateTypes.EditInventors:
        return "Application for Clerical Update of Inventors";

      case ClericalUpdateTypes.PriorityInfo:
        return "Application for Clerical Update of Priority Information";
      case ClericalUpdateTypes.TrademarkType:
        return "Application for Clerical Update of Trademark Type";
      default:
        return "Application for Clerical Update";
    }
  }

  function getFormNumber(type: ClericalUpdateTypes | null): string {
    switch (type) {
      case ClericalUpdateTypes.ApplicantName:
        return "[Form 22]";
      case ClericalUpdateTypes.ApplicantAddress:
        return "[Form 19]";
      default:
        return "";
    }
  }
  // Computed properties for section visibility
  $: isDesign = fileInfo.fileType === FileTypes.Design;
  $: isTrademark = fileInfo.fileType === FileTypes.Trademark;
  $: isPatent = fileInfo.fileType === FileTypes.Patent;

  function getDesignTypeString(des: number | null): string {
    if (des === 0) {
      return "Textile";
    } else if (des === 1) {
      return "Non-Textile";
    } else {
      return "";
    }
  }
  $: showNameSection =
    fileInfo.updateType === ClericalUpdateTypes.ApplicantName;
  $: showAddressSection =
    fileInfo.updateType === ClericalUpdateTypes.ApplicantAddress;
  $: showCorrespondenceSection =
    fileInfo.updateType === ClericalUpdateTypes.CorrespondenceInformation;
  $: showClassSection = fileInfo.updateType === ClericalUpdateTypes.FileClass;
  $: showTitleSection = fileInfo.updateType === ClericalUpdateTypes.FileTitle;
  $: showCreatorInfoSection =
    fileInfo.updateType === ClericalUpdateTypes.CreatorInformation;
  $: showTrademarkTypeSection =
    fileInfo.updateType === ClericalUpdateTypes.TrademarkType;
  $: showDesignInformationSection =
    fileInfo.updateType === ClericalUpdateTypes.DesignInformation;
  $: formTitle = getFormTitle(fileInfo.updateType);
  $: showDesignAttachmentsSection =
    fileInfo.updateType === ClericalUpdateTypes.DesignAttachments;
  $: formNumber = getFormNumber(fileInfo.updateType);

  // Add helpers to detect linked-field edits
  function norm(val: string | null | undefined): string {
    return (val ?? "").trim();
  }
  $: addressEdited =
    norm(newData.applicantAddress) !== "" &&
    norm(newData.applicantAddress) !== norm(fileInfo.applicantAddress);

  $: countryEdited =
    norm(newData.applicantNationality) !== "" &&
    norm(newData.applicantNationality) !== norm(fileInfo.applicantNationality);

  function fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  async function handleImageUpload(event: Event) {
    const target = event.target as HTMLInputElement;
    const file = target.files?.[0];
    if (!file) return;

    // Check file size (max 10MB)
    const maxSizeInBytes = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSizeInBytes) {
      error = "File size exceeds the maximum limit of 10MB.";
      newData.Representation = null;
      return;
    }

    // Check that file is actually an image
    if (!file.type.startsWith("image/")) {
      error = "Only image files (e.g., JPG, PNG) are allowed.";
      newData.Representation = null;
      return;
    }
    newData.Representation = file;
    error = "";
  }

  async function handleFileChange(
    event: Event,
    field: "PowerOfAttorney" | "OtherAttachment",
  ) {
    const target = event.target as HTMLInputElement;
    const file = target.files?.[0];
    if (!file) return;

    // Check file size (max 10MB)
    const maxSizeInBytes = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSizeInBytes) {
      error = "File size exceeds the maximum limit of 10MB.";
      newData[field] = null;
      return;
    }

    if (file.type !== "application/pdf") {
      error = "Only PDF files are allowed.";
      newData[field] = null;
      return;
    }

    newData[field] = file;
    error = "";
  }

  let showSuccessToast = false;

  async function handleSubmit() {
    console.log("Submit clicked");
    if (!validateForm()) return;
    isProcessing = true;
    const fileNumber = pageData.url.searchParams.get("fileId") ?? "";

    try {
      if (updateType == null) {
        error = "Update type is not specified.";
        isProcessing = false;
        return;
      }

      console.log(fileInfo.fileType, updateType, fileNumber);

      // Build formObj first (like patent clerical update)
      const formObj: Record<string, any> = {
        FileId: fileNumber,
        UpdateType: updateType,
        FileType: fileInfo.fileType ?? "",
        PaymentRRR: fileInfo.paymentRRR ?? "",
        OldApplicantName: fileInfo.applicantName ?? "",
        UserId: $loggedInUser?.id ?? $loggedInUser?.creatorId ?? "",
      };

      // Add specific fields based on update type
      if (updateType === ClericalUpdateTypes.CreatorInformation) {
        const filteredCreators = newData.designCreators.filter(
          (creator) =>
            creator.name ||
            creator.email ||
            creator.phone ||
            creator.address ||
            creator.country,
        );
      } else if (updateType === ClericalUpdateTypes.FileTitle) {
        if (newData.trademarkLogo) {
          formObj.TrademarkLogo = newData.trademarkLogo.toString();
        }
        if (newData.fileTitle) {
          formObj.FileTitle = newData.fileTitle;
        }
      } else if (updateType === ClericalUpdateTypes.ApplicantName) {
        formObj.ApplicantName = newData.applicantName ?? "";
      } else if (updateType === ClericalUpdateTypes.DesignAttachments) {
        // Removed attachment URLs
        if (removedDesignAttachments && removedDesignAttachments.length > 0) {
          formObj.RemoveDesignAttachmentUrls = removedDesignAttachments;
        }
      } else if (updateType === ClericalUpdateTypes.ApplicantAddress) {
        formObj.ApplicantAddress = newData.applicantAddress ?? "";
        formObj.ApplicantPhone = newData.applicantPhone ?? "";
        formObj.ApplicantEmail = newData.applicantEmail ?? "";
      } else if (updateType === ClericalUpdateTypes.TrademarkType) {
        formObj.TrademarkType =
          newData.trademarkType != null ? newData.trademarkType.toString() : "";
        formObj.ApplicantNationality = newData.applicantNationality ?? "";
      } else if (updateType === ClericalUpdateTypes.FileClass) {
        formObj.FileClass = String(newData.fileClass);
        formObj.ClassDescription = newData.classDescription ?? "";
        formObj.AdditionalDescription = newData.additionalDescription ?? "";
        formObj.Disclaimer = newData.disclaimer ?? "";
      } else if (updateType === ClericalUpdateTypes.CorrespondenceInformation) {
        formObj.CorrespondenceName = newData.correspondenceName ?? "";
        formObj.CorrespondencePhone = newData.correspondencePhone ?? "";
        formObj.CorrespondenceEmail = newData.correspondenceEmail ?? "";
        formObj.CorrespondenceAddress = newData.correspondenceAddress ?? "";
      } else if (updateType === ClericalUpdateTypes.DesignInformation) {
        formObj.TitleOfDesign = newData.titleOfDesign ?? "";
        // formObj.DesignType =
        //   newData.designType != null ? newData.designType : null;
        formObj.NoveltyStatement = newData.noveltyStatement ?? "";
      } else if (updateType === ClericalUpdateTypes.EditInventors) {
        // const removeIds = inventorsMarkedForDeletion
        //   .map((i) => inventors[i]?.id)
        //   .filter((id) => id != null);
        // if (removeIds.length > 0) {
        //   formObj.RemoveInventorIds = removeIds;
        // }
      } else if (updateType === ClericalUpdateTypes.PriorityInfo) {
        if (isPCTorConventional()) {
          formObj.FirstPriorityInfo = [firstPriorityInfo];
        }
        formObj.PriorityInfo = priorityInfoList;
      }

      localStorage.setItem("formData", JSON.stringify(formObj));

      // For non-free updates, build FormData with files and submit
      const formData = new FormData();
      for (const key in formObj) {
        if (
          Object.prototype.hasOwnProperty.call(formObj, key) &&
          formObj[key] !== undefined &&
          formObj[key] !== null
        ) {
          if (Array.isArray(formObj[key]) || typeof formObj[key] === "object") {
            formData.append(key, JSON.stringify(formObj[key]));
          } else {
            formData.append(key, String(formObj[key]));
          }
        }
      }
      if (updateType === ClericalUpdateTypes.CreatorInformation) {
        const filteredCreators = newData.designCreators.filter(
          (creator) =>
            creator.name ||
            creator.email ||
            creator.phone ||
            creator.address ||
            creator.country,
        );
        filteredCreators.forEach((creator, i) => {
          formData.append(`DesignCreators[${i}].id`, creator.id ?? "");
          formData.append(`DesignCreators[${i}].name`, creator.name ?? "");
          formData.append(`DesignCreators[${i}].email`, creator.email ?? "");
          formData.append(`DesignCreators[${i}].phone`, creator.phone ?? "");
          formData.append(
            `DesignCreators[${i}].address`,
            creator.address ?? "",
          );
          formData.append(
            `DesignCreators[${i}].country`,
            creator.country ?? "",
          );
        });
      }
      if (updateType === ClericalUpdateTypes.EditInventors) {
        const filteredInventors = inventors.filter(
          (_, i) => !inventorsMarkedForDeletion.includes(i),
        );
        filteredInventors.forEach((inventor, i) => {
          formData.append(`NewInventors[${i}].id`, inventor.id ?? "");
          formData.append(`NewInventors[${i}].name`, inventor.name ?? "");
          formData.append(`NewInventors[${i}].address`, inventor.address ?? "");
          formData.append(`NewInventors[${i}].email`, inventor.email ?? "");
          formData.append(`NewInventors[${i}].phone`, inventor.phone ?? "");
          formData.append(`NewInventors[${i}].country`, inventor.country ?? "");
          formData.append(`NewInventors[${i}].state`, inventor.state ?? "");
          formData.append(`NewInventors[${i}].city`, inventor.city ?? "");
        });

        inventorsMarkedForDeletion.forEach((i) => {
          const id = inventors[i]?.id;
          if (id) {
            formData.append("RemoveInventorIds", id);
          }
        });
      }
      if (updateType === ClericalUpdateTypes.PriorityInfo) {
        formData.delete("FirstPriorityInfo");
        formData.delete("PriorityInfo");

        if (isPCTorConventional()) {
          formData.append(
            `FirstPriorityInfo[0].number`,
            firstPriorityInfo.number ?? "",
          );
          formData.append(
            `FirstPriorityInfo[0].country`,
            firstPriorityInfo.country ?? "",
          );
          formData.append(
            `FirstPriorityInfo[0].date`,
            firstPriorityInfo.date ?? "",
          );
        }

        priorityInfoList.forEach((info, i) => {
          formData.append(`PriorityInfo[${i}].number`, info.number ?? "");
          formData.append(`PriorityInfo[${i}].country`, info.country ?? "");
          formData.append(`PriorityInfo[${i}].date`, info.date ?? "");
        });
      }
      // Add file attachments to FormData
      if (
        updateType === ClericalUpdateTypes.FileTitle &&
        newData.Representation
      ) {
        formData.append("Representation", newData.Representation);
      }
      if (
        updateType === ClericalUpdateTypes.DesignAttachments &&
        newData.DesignAttachments &&
        newData.DesignAttachments.length > 0
      ) {
        newData.DesignAttachments.forEach((file) => {
          formData.append("DesignAttachments", file);
        });
      }
      if (updateType === ClericalUpdateTypes.CorrespondenceInformation) {
        if (newData.PowerOfAttorney) {
          formData.append("PowerOfAttorney", newData.PowerOfAttorney);
        }
        if (newData.OtherAttachment) {
          formData.append("OtherAttachment", newData.OtherAttachment);
        }
      }
      // formData.append("UserId", $loggedInUser?.id ?? "");

      const result = await authFetch(`${baseURL}/api/files/ClericalUpdate`, {
        method: "POST",
        body: formData,
      });

      if (!result.ok) {
        const errorText = await result.text();
        let errorMessage = result.statusText;
        try {
          const errorJson = JSON.parse(errorText);
          errorMessage = errorJson.message || errorMessage;
        } catch {
          // Response wasn't JSON, use statusText
        }
        toast.error(`Error submitting clerical update: ${errorMessage}`);
        return;
      }

      const data = await result.text();
      localStorage.setItem("clericalId", data);
      await handlePayment();
    } catch (err) {
      error = "Form submission failed.";
      console.error(err);
    } finally {
      isProcessing = false;
    }
  }

  async function freeUpdate(data: FormData) {
    if (fileInfo.fileStatus === ApplicationStatuses.AwaitingSearch) {
      const result = await authFetch(`${baseURL}/api/files/ClericalUpdate`, {
        method: "POST",
        body: data,
      });
      if (!result.ok) {
        const error = await result.json();
        toast.error(`Error submitting clerical update: ${error.message}`);
        // isStatusUpdating = false;
        return;
      }
    }
  }

  async function handlePayment() {
    if (fileInfo.cost && fileInfo.paymentRRR) {
      await goto(
        `/payment/?type=clerical&rrr=${fileInfo.paymentRRR}&amount=${fileInfo.cost}`,
      );
    }
    if (fileInfo.fileStatus === ApplicationStatuses.AwaitingSearch) {
      await goto(`/payment/?type=clerical&rrr=Free&amount=0`);
    }
  }

  function goBack() {
    window.history.back();
  }

  function addCreator() {
    newData.designCreators = [
      ...newData.designCreators,
      {
        id: crypto.randomUUID(), // Backend will generate if empty
        name: "",
        email: "",
        phone: "",
        address: "",
        country: "",
      },
    ];
  }
  function addInventorForm() {
    inventors = [
      ...inventors,
      {
        id: crypto.randomUUID(),
        name: "",
        address: "",
        email: "",
        phone: "",
        country: "",
        state: "",
        city: "",
      },
    ];
    openInventors[inventors.length - 1] = true;
  }

  function toggleInventorDeletion(index: number) {
    if (inventorsMarkedForDeletion.includes(index)) {
      inventorsMarkedForDeletion = inventorsMarkedForDeletion.filter(
        (i) => i !== index,
      );
    } else {
      inventorsMarkedForDeletion = [...inventorsMarkedForDeletion, index];
    }
  }
  function isPCTorConventional(): boolean {
    return patentTypeValue === 0 || patentTypeValue === 2;
  }

  function addPriorityInfo() {
    priorityInfoList = [
      ...priorityInfoList,
      { number: "", country: "", date: "" },
    ];
  }

  function removePriorityInfo(index: number) {
    priorityInfoList = priorityInfoList.filter((_, i) => i !== index);
  }
  function removeCreator(index: number) {
    newData.designCreators = newData.designCreators.filter(
      (_, i) => i !== index,
    );
  }

  function validateForm(): boolean {
    // Enforce linked change between country and address
    // if ((addressEdited || countryEdited) && !(addressEdited && countryEdited)) {
    //   error =
    //     "If you change either New Applicant Country or New Applicant Address, you must change both.";
    //   return false;
    // }
    // Add creator validation
    if (showCreatorInfoSection) {
      if (newData.designCreators.length === 0) {
        error = "Please add at least one creator.";
        return false;
      }

      // Validate each creator has at least a name
      for (let i = 0; i < newData.designCreators.length; i++) {
        const creator = newData.designCreators[i];
        if (!creator.name || creator.name.trim() === "") {
          error = `Creator ${i + 1} must have a name.`;
          return false;
        }
      }
      if (showNameSection && !newData.applicantName) {
        error = "Please enter the new applicant name.";
        return false;
      }
      if (
        showAddressSection &&
        !(
          (newData.applicantAddress && newData.applicantAddress.trim()) ||
          (newData.applicantPhone && newData.applicantPhone.trim()) ||
          (newData.applicantEmail && newData.applicantEmail.trim())
        )
      ) {
        error =
          "Please provide at least one of: new applicant address, phone, or email.";
        return false;
      }
      error = null;
      return true;
    }
    if (updateType === ClericalUpdateTypes.EditInventors) {
      const activeInventors = inventors.filter(
        (_, i) => !inventorsMarkedForDeletion.includes(i),
      );
      if (activeInventors.length === 0) {
        error = "Please keep at least one inventor.";
        return false;
      }
      for (let i = 0; i < activeInventors.length; i++) {
        if (!activeInventors[i].name || activeInventors[i].name.trim() === "") {
          error = `Inventor ${i + 1} must have a name.`;
          return false;
        }
      }
    }
    error = null;
    return true;
  }

  $: isReadyForPayment = fileInfo.fileStatus != null;
  // Track removed existing attachments (by URL)
  let removedDesignAttachments: string[] = [];

  function removeExistingAttachment(index: number) {
    const url = fileInfo.designAttachments?.[index];
    if (!url) return;
    removedDesignAttachments = [...removedDesignAttachments, url];
    fileInfo.designAttachments =
      fileInfo.designAttachments?.filter((_, i) => i !== index) ?? [];
  }
  function undoRemoveExistingAttachment(url: string) {
    removedDesignAttachments = removedDesignAttachments.filter(
      (u) => u !== url,
    );
    fileInfo.designAttachments = [...(fileInfo.designAttachments ?? []), url];
  }
  function handleAddDesignAttachments(event: Event) {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    const maxSizeInBytes = 10 * 1024 * 1024;

    const invalid = files.find(
      (f) => !f.type.startsWith("image/") || f.size > maxSizeInBytes,
    );
    if (invalid) {
      error = "Only image files up to 10MB are allowed.";
      return;
    }

    newData.DesignAttachments = [...newData.DesignAttachments, ...files];
    // Allow selecting the same file again later
    input.value = "";
  }

  function removeNewAttachment(index: number) {
    newData.DesignAttachments = newData.DesignAttachments.filter(
      (_, i) => i !== index,
    );
  }

  $: updateHeading =
    formTitle.replace(/^Application for Clerical Update(?: of | – )?/, "") ||
    "Clerical update";

  interface RecordField {
    key: keyof FileInfo;
    label: string;
    value: string | number | null | undefined;
  }

  function getRecordFields(info: FileInfo): RecordField[] {
    const fields: RecordField[] = [
      { key: "fileTitle", label: "Title", value: info.fileTitle },
      { key: "applicantName", label: "Applicant name", value: info.applicantName },
      { key: "applicantAddress", label: "Applicant address", value: info.applicantAddress },
      { key: "applicantEmail", label: "Applicant email", value: info.applicantEmail },
      { key: "applicantPhone", label: "Applicant phone", value: info.applicantPhone },
      { key: "applicantNationality", label: "Applicant country", value: info.applicantNationality },
      { key: "correspondenceName", label: "Correspondence name", value: info.correspondenceName },
      { key: "correspondenceEmail", label: "Correspondence email", value: info.correspondenceEmail },
      { key: "correspondencePhone", label: "Correspondence phone", value: info.correspondencePhone },
      { key: "correspondenceAddress", label: "Correspondence address", value: info.correspondenceAddress },
    ];

    if (info.fileType === FileTypes.Trademark) {
      fields.push(
        { key: "trademarkType", label: "Trademark type", value: info.trademarkType === 0 ? "Local" : info.trademarkType === 1 ? "Foreign" : null },
        { key: "fileClass", label: "Class", value: info.fileClass },
        { key: "classDescription", label: "Class description", value: info.classDescription },
        { key: "additionalDescription", label: "Specification of goods", value: info.additionalDescription },
        { key: "disclaimer", label: "Disclaimer", value: info.disclaimer },
      );
    }
    if (info.fileType === FileTypes.Design) {
      fields.push(
        { key: "noveltyStatement", label: "Statement of novelty", value: info.noveltyStatement },
        { key: "designType", label: "Design type", value: getDesignTypeString(info.designType) },
      );
    }
    return fields;
  }

  function getComparisonKeys(
    type: ClericalUpdateTypes | null,
    status: ApplicationStatuses | null,
  ): (keyof FileInfo)[] {
    const representationOrDisclaimerOnly =
      status === ApplicationStatuses.AwaitingCertification ||
      status === ApplicationStatuses.Publication;
    switch (type) {
      case ClericalUpdateTypes.ApplicantName:
        return ["applicantName"];
      case ClericalUpdateTypes.ApplicantAddress:
        return ["applicantAddress", "applicantEmail", "applicantPhone"];
      case ClericalUpdateTypes.CorrespondenceInformation:
        return ["correspondenceName", "correspondenceEmail", "correspondencePhone", "correspondenceAddress"];
      case ClericalUpdateTypes.TrademarkType:
        return ["trademarkType", "applicantNationality"];
      case ClericalUpdateTypes.FileTitle:
        return representationOrDisclaimerOnly ? [] : ["fileTitle"];
      case ClericalUpdateTypes.FileClass:
        return representationOrDisclaimerOnly
          ? ["disclaimer"]
          : ["fileClass", "classDescription", "additionalDescription", "disclaimer"];
      case ClericalUpdateTypes.DesignInformation:
        return ["fileTitle", "noveltyStatement"];
      case ClericalUpdateTypes.CreatorInformation:
      case ClericalUpdateTypes.DesignAttachments:
      case ClericalUpdateTypes.EditInventors:
      case ClericalUpdateTypes.PriorityInfo:
        return [];
      default:
        return ["fileTitle", "applicantName"];
    }
  }

  $: recordFields = getRecordFields(fileInfo);
  $: comparisonKeys = getComparisonKeys(updateType, fileInfo.fileStatus);
  $: comparisonFields = comparisonKeys.flatMap(
    (key) => recordFields.filter((field) => field.key === key),
  );
  $: otherFields = recordFields.filter(
    (field) => !comparisonKeys.includes(field.key),
  );
  let currentPeople: InventorInfo[] = [];
  $: currentPeople = showCreatorInfoSection
    ? fileInfo.designCreators ?? []
    : fileInfo.inventors ?? [];

  function display(value: string | number | null | undefined): string {
    const shown = value == null ? "" : String(value).trim();
    return shown === "" ? "—" : shown;
  }

  // The form is long, so bring the error into view wherever the user is.
  let errorBanner: HTMLElement | null = null;
  $: if (error && errorBanner) {
    errorBanner.scrollIntoView({ behavior: "smooth", block: "center" });
  }
</script>

<!-- Success Toast Modal -->
{#if showSuccessToast}
  <div
    class="fixed inset-0 flex items-end justify-center z-50 pointer-events-none"
  >
    <div
      class="mb-8 bg-green-800 text-white px-6 py-4 rounded shadow-lg flex items-center gap-2 pointer-events-auto animate-fade-in-up"
    >
      <Icon icon="lucide:check-circle" width="1.5rem" height="1.5rem" />
      <span>Clerical update submitted successfully!</span>
    </div>
  </div>
{/if}
<div class="clerical-update min-h-screen rounded-lg p-4 sm:p-8">
  <div class="mx-auto flex w-full max-w-screen-2xl flex-col">
    <header class="cu-header">
      <button type="button" on:click={goBack} class="back-link">
        <Icon icon="mdi:arrow-left" class="h-4 w-4" />
        <span>Back</span>
      </button>
      <div class="cu-heading">
        <h1>{updateHeading}</h1>
        <p>Review the current details, then enter the corrected information.</p>
      </div>
      {#if fileInfo.fileId || formNumber}
        <div class="heading-meta">
          {#if fileInfo.fileId}
            <span class="meta-chip">
              <Icon icon="mdi:file-document-outline" class="h-3.5 w-3.5 shrink-0" />
              {fileInfo.fileId}
            </span>
          {/if}
          {#if formNumber}
            <span class="meta-chip">{formNumber.replace(/[\[\]]/g, "")}</span>
          {/if}
        </div>
      {/if}
    </header>

    {#if error}
      <div class="notice page-notice" role="alert" bind:this={errorBanner}>
        <Icon icon="mdi:alert-circle-outline" class="h-5 w-5 shrink-0" />
        <p>{error}</p>
      </div>
    {/if}

    <div class="cu-layout">
      <!-- Current record (reference) -->
      <aside class="cu-reference" aria-labelledby="current-information-heading">
        <section class="panel">
          <div class="panel-head">
            <span class="panel-icon">
              <Icon icon="mdi:file-document-outline" class="h-5 w-5" />
            </span>
            <div class="panel-title">
              <h2 id="current-information-heading">Current information</h2>
              <p>Existing details for this update</p>
            </div>
            <span class="read-only-label">Read only</span>
          </div>
          {#if isLoading}
            <div class="panel-loading" role="status">
              <Icon icon="line-md:loading-loop" class="h-7 w-7" />
              <span>Loading information…</span>
            </div>
          {:else}
            {#if comparisonFields.length > 0}
              <dl class="panel-body field-grid comparison-values">
                {#each comparisonFields as field (field.key)}
                  <div
                    class="data-item"
                    class:wide={!(showAddressSection && (field.key === "applicantEmail" || field.key === "applicantPhone"))}
                  >
                    <dt>{field.label}</dt>
                    <dd class:multiline={["applicantAddress", "classDescription", "additionalDescription", "disclaimer"].includes(field.key)}>
                      {display(field.value)}
                    </dd>
                  </div>
                {/each}
              </dl>
            {/if}

            {#if showTitleSection}
              <dl class="panel-body comparison-values">
                <div class="data-item">
                  <dt>Current representation</dt>
                  <dd>
                    {#if fileInfo.representationUrl}
                      <img
                        src={fileInfo.representationUrl}
                        alt="Current representation"
                        class="representation"
                      />
                    {:else}
                      —
                    {/if}
                  </dd>
                </div>
              </dl>
            {/if}

            {#if showCreatorInfoSection || updateType === ClericalUpdateTypes.EditInventors}
              <ul class="panel-body ref-list">
                {#each currentPeople as person, index}
                  <li class="reference-person">
                    <div class="reference-person-heading">
                      <span class="entry-index">{index + 1}</span>
                      <h3>{person.name || "Name not provided"}</h3>
                    </div>
                    <dl class="data-grid">
                      <div class="data-item">
                        <dt>Email</dt>
                        <dd>{display(person.email)}</dd>
                      </div>
                      <div class="data-item">
                        <dt>Phone</dt>
                        <dd>{display(person.phone)}</dd>
                      </div>
                      <div class="data-item wide">
                        <dt>Address</dt>
                        <dd>{display(person.address)}</dd>
                      </div>
                      <div class="data-item">
                        <dt>Country</dt>
                        <dd>{display(person.country)}</dd>
                      </div>
                      {#if !showCreatorInfoSection}
                        <div class="data-item">
                          <dt>State</dt>
                          <dd>{display(person.state)}</dd>
                        </div>
                        <div class="data-item">
                          <dt>City</dt>
                          <dd>{display(person.city)}</dd>
                        </div>
                      {/if}
                    </dl>
                  </li>
                {:else}
                  <li class="empty-text">No existing {showCreatorInfoSection ? "creators" : "inventors"} recorded.</li>
                {/each}
              </ul>
            {/if}

            {#if showDesignAttachmentsSection}
              <div class="panel-body thumb-grid">
                {#each currentDesignAttachments as attachment, index}
                  <div class="thumb">
                    <img src={attachment} alt={`Current design attachment ${index + 1}`} />
                  </div>
                {:else}
                  <p class="empty-text">No current attachments.</p>
                {/each}
              </div>
            {/if}

            {#if updateType === ClericalUpdateTypes.PriorityInfo}
              <div class="panel-body entry-stack">
                {#if isPCTorConventional()}
                  {#each currentFirstPriorityInfo as info}
                    <div class="reference-person">
                      <h3>First priority</h3>
                      <dl class="data-grid">
                        <div class="data-item wide"><dt>Priority number</dt><dd>{display(info.number)}</dd></div>
                        <div class="data-item"><dt>Country</dt><dd>{display(info.country)}</dd></div>
                        <div class="data-item"><dt>Date</dt><dd>{display(info.date)}</dd></div>
                      </dl>
                    </div>
                  {/each}
                {/if}
                {#each currentPriorityInfo as info, index}
                  <div class="reference-person">
                    <h3>Priority {index + 1}</h3>
                    <dl class="data-grid">
                      <div class="data-item wide"><dt>Priority number</dt><dd>{display(info.number)}</dd></div>
                      <div class="data-item"><dt>Country</dt><dd>{display(info.country)}</dd></div>
                      <div class="data-item"><dt>Date</dt><dd>{display(info.date)}</dd></div>
                    </dl>
                  </div>
                {/each}
                {#if currentPriorityInfo.length === 0 && (!isPCTorConventional() || currentFirstPriorityInfo.length === 0)}
                  <p class="empty-text">No priority information recorded.</p>
                {/if}
              </div>
            {/if}
          {/if}
        </section>
      </aside>

      <!-- New information (form) -->
      <section
        class="cu-form"
        class:has-priority={updateType === ClericalUpdateTypes.PriorityInfo}
        aria-labelledby="new-information-heading"
      >
        <div class="panel-head comparison-form-heading">
          <span class="panel-icon is-solid">
            <Icon icon="mdi:pencil-outline" class="h-5 w-5" />
          </span>
          <div class="panel-title">
            <h2 id="new-information-heading">New information</h2>
            <p>Enter the corrected details</p>
          </div>
        </div>
        {#if isLoading}
          <div class="panel panel-skeleton" aria-hidden="true">
            <span class="animate-pulse"></span>
            <span class="animate-pulse"></span>
            <span class="animate-pulse"></span>
          </div>
        {/if}

        <!-- Applicant name -->
        {#if showNameSection}
          <section class="panel">
            <div class="panel-body field-grid">
              <div class="field wide">
                <label class="field-label" for="new-applicant-name">
                  New applicant name <span class="req">*</span>
                </label>
                <input
                  id="new-applicant-name"
                  type="text"
                  bind:value={newData.applicantName}
                  placeholder="Enter new applicant name"
                  class="control"
                  required
                />
                <p class="field-hint">
                  This will replace the current applicant name.
                </p>
              </div>
            </div>
          </section>
        {/if}

        <!-- Trademark type -->
        {#if showTrademarkTypeSection}
          <section class="panel">
            <div class="panel-body field-grid">
              <div class="field">
                <label class="field-label" for="new-trademark-type">
                  New trademark type <span class="req">*</span>
                </label>
                <select
                  id="new-trademark-type"
                  bind:value={newData.trademarkType}
                  on:change={() => {
                    if (newData.trademarkType === 0) {
                      newData.applicantNationality = "Nigeria";
                    }
                  }}
                  class="control"
                  required
                >
                  <option value={null} disabled>Select trademark type</option>
                  <option value={0}>Local</option>
                  <option value={1}>Foreign</option>
                </select>
                <p class="field-hint">
                  This will replace the current trademark type.
                </p>
              </div>
              <div class="field">
                <label class="field-label" for="new-applicant-country">
                  New applicant country
                </label>
                <select
                  id="new-applicant-country"
                  bind:value={newData.applicantNationality}
                  class="control"
                  required
                  disabled={newData.trademarkType === 0}
                >
                  <option value={null} disabled>Select nationality</option>
                  {#each Object.entries(countriesMap) as [code, name]}
                    <option value={name}>{name}</option>
                  {/each}
                </select>
                <p class="field-hint">
                  {#if newData.trademarkType === 0}
                    Local trademarks are automatically set to Nigeria.
                  {:else}
                    Optional: select a new country for the applicant.
                  {/if}
                </p>
              </div>
            </div>
          </section>
        {/if}

        <!-- Correspondence -->
        {#if showCorrespondenceSection}
          <section class="panel">
            <div class="panel-body field-grid">
              <div class="field">
                <label class="field-label" for="new-correspondence-name">
                  New correspondence name
                </label>
                <input
                  id="new-correspondence-name"
                  type="text"
                  bind:value={newData.correspondenceName}
                  placeholder={fileInfo.correspondenceName}
                  class="control"
                />
              </div>
              <div class="field">
                <label class="field-label" for="new-correspondence-email">
                  New correspondence email
                </label>
                <input
                  id="new-correspondence-email"
                  type="email"
                  bind:value={newData.correspondenceEmail}
                  placeholder={fileInfo.correspondenceEmail}
                  class="control"
                />
              </div>
              <div class="field">
                <label class="field-label" for="new-correspondence-phone">
                  New correspondence phone
                </label>
                <input
                  id="new-correspondence-phone"
                  type="tel"
                  bind:value={newData.correspondencePhone}
                  placeholder={fileInfo.correspondencePhone}
                  class="control"
                />
              </div>
              <div class="field">
                <label class="field-label" for="new-correspondence-address">
                  New correspondence address
                </label>
                <input
                  id="new-correspondence-address"
                  type="text"
                  bind:value={newData.correspondenceAddress}
                  placeholder={fileInfo.correspondenceAddress}
                  class="control"
                />
              </div>
            </div>
          </section>

          <section class="panel">
            <div class="panel-head">
              <span class="panel-icon is-solid">
                <Icon icon="mdi:paperclip" class="h-5 w-5" />
              </span>
              <div class="panel-title">
                <h2>Supporting documents</h2>
                <p>PDF files only, up to 10MB each</p>
              </div>
            </div>
            <div class="panel-body field-grid">
              <div class="field">
                <label class="field-label" for="power-of-attorney">
                  New power of attorney (PDF)
                </label>
                <input
                  id="power-of-attorney"
                  type="file"
                  accept=".pdf"
                  on:change={(e) => handleFileChange(e, "PowerOfAttorney")}
                  class="control control-file"
                  required
                />
                <p class="field-hint">
                  Upload a PDF of the Power of Attorney (max 10MB).
                </p>
                {#if newData.PowerOfAttorney}
                  <p class="upload-ok">
                    <Icon
                      icon="mdi:check-circle-outline"
                      class="h-4 w-4 shrink-0"
                    />
                    <span>File uploaded: {newData.PowerOfAttorney.name}</span>
                  </p>
                {/if}
              </div>
              <div class="field">
                <label class="field-label" for="other-attachment">
                  Other attachment (PDF)
                </label>
                <input
                  id="other-attachment"
                  type="file"
                  accept=".pdf"
                  on:change={(e) => handleFileChange(e, "OtherAttachment")}
                  class="control control-file"
                />
                <p class="field-hint">
                  Optional: any other relevant document (max 10MB).
                </p>
                {#if newData.OtherAttachment}
                  <p class="upload-ok">
                    <Icon
                      icon="mdi:check-circle-outline"
                      class="h-4 w-4 shrink-0"
                    />
                    <span>File uploaded: {newData.OtherAttachment.name}</span>
                  </p>
                {/if}
              </div>
            </div>
          </section>
        {/if}

        <!-- Design attachments -->
        {#if showDesignAttachmentsSection}
          <section class="panel">

            <div class="panel-body">
              <h3 class="subhead">Current attachments</h3>
              {#if fileInfo.designAttachments && fileInfo.designAttachments.length > 0}
                <div class="thumb-grid">
                  {#each fileInfo.designAttachments as attachment, index}
                    <div class="thumb">
                      <img src={String(attachment)} alt="Design attachment" />
                      <button
                        type="button"
                        class="thumb-action"
                        on:click={() => removeExistingAttachment(index)}
                        title="Remove this attachment"
                      >
                        <Icon icon="mdi:trash-can-outline" class="h-4 w-4" />
                        Remove
                      </button>
                    </div>
                  {/each}
                </div>
              {:else}
                <p class="empty-text">No current attachments.</p>
              {/if}

              {#if removedDesignAttachments.length > 0}
                <h3 class="subhead subhead-spaced">
                  Removed (will be deleted)
                </h3>
                <div class="thumb-grid">
                  {#each removedDesignAttachments as removedUrl}
                    <div class="thumb is-removed">
                      <img src={removedUrl} alt="Removed attachment" />
                      <button
                        type="button"
                        class="thumb-action is-undo"
                        on:click={() =>
                          undoRemoveExistingAttachment(removedUrl)}
                        title="Undo remove"
                      >
                        <Icon icon="mdi:undo-variant" class="h-4 w-4" />
                        Undo
                      </button>
                    </div>
                  {/each}
                </div>
              {/if}
            </div>

            <div class="panel-body panel-divided">
              <div class="field">
                <label class="field-label" for="new-design-attachments">
                  Add new attachments
                </label>
                <input
                  id="new-design-attachments"
                  type="file"
                  accept="image/*"
                  multiple
                  on:change={handleAddDesignAttachments}
                  class="control control-file"
                />
                <p class="field-hint">Images only, max 10MB each.</p>
              </div>
              {#if newData.DesignAttachments.length > 0}
                <div class="thumb-grid thumb-grid-spaced">
                  {#each newData.DesignAttachments as file, index}
                    <div class="thumb">
                      <img
                        src={URL.createObjectURL(file)}
                        alt={file.name}
                        on:load={(e) => {
                          if (e.target instanceof HTMLImageElement) {
                            URL.revokeObjectURL(e.target.src);
                          }
                        }}
                      />
                      <p class="thumb-name" title={file.name}>{file.name}</p>
                      <button
                        type="button"
                        class="thumb-action"
                        on:click={() => removeNewAttachment(index)}
                        title="Remove new attachment"
                      >
                        <Icon icon="mdi:trash-can-outline" class="h-4 w-4" />
                        Remove
                      </button>
                    </div>
                  {/each}
                </div>
              {/if}
            </div>
          </section>
        {/if}

        <!-- Creators -->
        {#if showCreatorInfoSection}
          <section class="panel">

            <div class="panel-body entry-stack">
              {#each newData.designCreators as creator, index}
                <div class="entry">
                  <div class="entry-head">
                    <span class="entry-index">{index + 1}</span>
                    <span class="entry-copy">
                      <span class="entry-name">
                        {creator.name || "New creator"}
                      </span>
                    </span>
                    <button
                      type="button"
                      class="btn-quiet is-danger"
                      on:click={() => removeCreator(index)}
                      title="Remove creator"
                    >
                      <Icon icon="mdi:trash-can-outline" class="h-4 w-4" />
                      Remove
                    </button>
                  </div>
                  <div class="entry-body field-grid">
                    <div class="field">
                      <label class="field-label" for={`creator-${index}-name`}>
                        Full name
                      </label>
                      <input
                        id={`creator-${index}-name`}
                        type="text"
                        bind:value={creator.name}
                        class="control"
                        placeholder="e.g. John Doe"
                      />
                    </div>
                    <div class="field">
                      <label class="field-label" for={`creator-${index}-email`}>
                        Email address
                      </label>
                      <input
                        id={`creator-${index}-email`}
                        type="email"
                        bind:value={creator.email}
                        class="control"
                        placeholder="e.g. john@example.com"
                      />
                    </div>
                    <div class="field">
                      <label class="field-label" for={`creator-${index}-phone`}>
                        Phone number
                      </label>
                      <input
                        id={`creator-${index}-phone`}
                        type="tel"
                        bind:value={creator.phone}
                        class="control"
                        placeholder="e.g. +1 202 555 0147"
                      />
                    </div>
                    <div class="field">
                      <label
                        class="field-label"
                        for={`creator-${index}-country`}
                      >
                        Nationality
                      </label>
                      <select
                        id={`creator-${index}-country`}
                        bind:value={creator.country}
                        class="control"
                      >
                        <option value="">Select country</option>
                        {#each Object.entries(countriesMap) as [code, name]}
                          <option value={code}>{name}</option>
                        {/each}
                      </select>
                    </div>
                    <div class="field wide">
                      <label
                        class="field-label"
                        for={`creator-${index}-address`}
                      >
                        Address
                      </label>
                      <input
                        id={`creator-${index}-address`}
                        type="text"
                        bind:value={creator.address}
                        class="control"
                        placeholder="e.g. 123 Main St, New York, NY 10001"
                      />
                    </div>
                  </div>
                </div>
              {/each}

              {#if newData.designCreators.length === 0}
                <div class="empty-state">
                  <Icon icon="mdi:account-group-outline" class="h-9 w-9" />
                  <p>No creators added yet</p>
                  <span>Use “Add creator” to get started.</span>
                </div>
              {/if}

              <button type="button" class="btn-add" on:click={addCreator}>
                <Icon icon="mdi:plus" class="h-4 w-4" />
                Add creator
              </button>
            </div>
          </section>
        {/if}

        <!-- Applicant address -->
        {#if showAddressSection}
          <section class="panel">
            <div class="panel-body field-grid">
              <div class="field wide">
                <label class="field-label" for="new-applicant-address">
                  New applicant address
                </label>
                <textarea
                  id="new-applicant-address"
                  bind:value={newData.applicantAddress}
                  placeholder="Enter new applicant address"
                  rows="3"
                  class="control"
                ></textarea>
                <p class="field-hint">
                  Enter the new address for the applicant.
                </p>
              </div>
              <div class="field">
                <label class="field-label" for="new-applicant-email">
                  New applicant email
                </label>
                <input
                  id="new-applicant-email"
                  type="email"
                  bind:value={newData.applicantEmail}
                  placeholder={fileInfo.applicantEmail}
                  class="control"
                />
                <p class="field-hint">
                  Optional: new email address for the applicant.
                </p>
              </div>
              <div class="field">
                <label class="field-label" for="new-applicant-phone">
                  New applicant phone
                </label>
                <input
                  id="new-applicant-phone"
                  type="tel"
                  bind:value={newData.applicantPhone}
                  placeholder={fileInfo.applicantPhone}
                  class="control"
                />
                <p class="field-hint">
                  Optional: new phone number for the applicant.
                </p>
              </div>
            </div>
          </section>
        {/if}

        <!-- Class / description / disclaimer -->
        {#if showClassSection}
          <section class="panel">
            <div class="panel-body field-grid">
              {#if fileInfo.fileStatus !== ApplicationStatuses.AwaitingCertification && fileInfo.fileStatus !== ApplicationStatuses.Publication}
                <div class="field wide">
                  <label class="field-label" for="new-file-class">
                    Select new class
                  </label>
                  <select
                    id="new-file-class"
                    bind:value={newData.fileClass}
                    on:change={() => {
                      newData.classDescription =
                        tradeMarkClassesMap.get(newData.fileClass) ?? null;
                    }}
                    class="control"
                  >
                    <option value={0} disabled>Select class</option>
                    {#each classOptions as option}
                      <option value={option.id}>{option.name}</option>
                    {/each}
                  </select>
                  <p class="field-hint">Choose the new class for the file.</p>
                </div>
                <div class="field wide">
                  <label class="field-label" for="new-class-description">
                    New class description
                  </label>
                  <textarea
                    id="new-class-description"
                    bind:value={newData.classDescription}
                    placeholder={fileInfo.classDescription}
                    rows="3"
                    disabled
                    class="control"
                  ></textarea>
                  <p class="field-hint">
                    Auto-filled based on the selected class.
                  </p>
                </div>
                <div class="field wide">
                  <label class="field-label" for="new-specification">
                    New specification of goods
                  </label>
                  <textarea
                    id="new-specification"
                    bind:value={newData.additionalDescription}
                    placeholder={fileInfo.additionalDescription}
                    rows="3"
                    class="control"
                  ></textarea>
                  <p class="field-hint">
                    Optional: new specification of goods/services.
                  </p>
                </div>
              {/if}
              <div class="field wide">
                <label class="field-label" for="new-disclaimer">
                  New disclaimer
                </label>
                <textarea
                  id="new-disclaimer"
                  bind:value={newData.disclaimer}
                  placeholder={fileInfo.disclaimer}
                  rows="3"
                  class="control"
                ></textarea>
              </div>
            </div>
            <p class="panel-note">
              <Icon icon="mdi:information-outline" class="h-4 w-4 shrink-0" />
              <span>
                Files in Publication and Awaiting Certification can only update
                disclaimer.
              </span>
            </p>
          </section>
        {/if}

        <!-- Title / representation -->
        {#if showTitleSection}
          <section class="panel">
            <div class="panel-body field-grid">
              {#if fileInfo.fileStatus !== ApplicationStatuses.AwaitingCertification && fileInfo.fileStatus !== ApplicationStatuses.Publication}
                <div class="field">
                  <label class="field-label" for="new-file-title">
                    New file title
                  </label>
                  <input
                    id="new-file-title"
                    type="text"
                    bind:value={newData.fileTitle}
                    placeholder="Enter new file title/wordmark"
                    class="control"
                  />
                </div>
              {/if}
              <div class="field">
                <label class="field-label" for="new-representation-type">
                  New representation type
                </label>
                <select
                  id="new-representation-type"
                  bind:value={newData.trademarkLogo}
                  class="control"
                >
                  <option value={null} disabled>--Select type--</option>
                  <option value="WordMark">Wordmark</option>
                  <option value="WordAndDevice">Word and Device</option>
                  <option value="Device">Device</option>
                </select>
                <p class="field-hint">Select the type of trademark logo.</p>
              </div>

              {#if newData.trademarkLogo === "Device" || newData.trademarkLogo === "WordAndDevice"}
                <div class="field wide">
                  <label class="field-label" for="new-representation">
                    Upload new representation <span class="req">*</span>
                  </label>
                  <input
                    id="new-representation"
                    type="file"
                    accept="image/*"
                    on:change={handleImageUpload}
                    class="control control-file"
                    required
                  />
                  <p class="field-hint">
                    Only image files (e.g. JPG, PNG) are allowed, max 10MB.
                  </p>
                  {#if newData.Representation}
                    <p class="upload-ok">
                      <Icon
                        icon="mdi:check-circle-outline"
                        class="h-4 w-4 shrink-0"
                      />
                      <span>File uploaded: {newData.Representation.name}</span>
                    </p>
                    {#if newData.Representation.type.startsWith("image/")}
                      <img
                        src={URL.createObjectURL(newData.Representation)}
                        alt="Preview"
                        class="representation"
                        on:load={(e) => {
                          // Revoke the object URL after image loads to avoid memory leaks
                          if (e.target instanceof HTMLImageElement) {
                            URL.revokeObjectURL(e.target.src);
                          }
                        }}
                      />
                    {/if}
                  {/if}
                </div>
              {/if}
            </div>
            <p class="panel-note">
              <Icon icon="mdi:information-outline" class="h-4 w-4 shrink-0" />
              <span>
                Files in Publication and Awaiting Certification can only update
                representation.
              </span>
            </p>
          </section>
        {/if}

        <!-- Design information -->
        {#if showDesignInformationSection}
          <section class="panel">
            <div class="panel-body field-grid">
              <div class="field wide">
                <label class="field-label" for="new-design-title">
                  New title of design
                </label>
                <input
                  id="new-design-title"
                  type="text"
                  bind:value={newData.titleOfDesign}
                  placeholder={fileInfo.fileTitle}
                  class="control"
                />
              </div>
              <div class="field wide">
                <label class="field-label" for="new-novelty-statement">
                  New statement of novelty
                </label>
                <input
                  id="new-novelty-statement"
                  type="text"
                  bind:value={newData.noveltyStatement}
                  placeholder={fileInfo.noveltyStatement}
                  class="control"
                />
              </div>
            </div>
          </section>
        {/if}

        <!-- Inventors -->
        {#if updateType === ClericalUpdateTypes.EditInventors}
          <section class="panel">
            <div class="panel-body entry-stack">
              {#each inventors as inventor, i}
                {@const marked = inventorsMarkedForDeletion.includes(i)}
                <div class="entry" class:is-marked={marked}>
                  <div class="entry-head">
                    <button
                      type="button"
                      class="entry-toggle"
                      aria-expanded={!!openInventors[i]}
                      on:click={() => (openInventors[i] = !openInventors[i])}
                    >
                      <span class="entry-index">{i + 1}</span>
                      <span class="entry-copy">
                        <span class="entry-name">
                          {inventor.name || `Inventor ${i + 1}`}
                        </span>
                        {#if marked}
                          <span class="entry-flag">To be deleted</span>
                        {/if}
                      </span>
                      <Icon
                        icon="mdi:chevron-down"
                        class="h-5 w-5 shrink-0 transition-transform {openInventors[
                          i
                        ]
                          ? 'rotate-180'
                          : ''}"
                      />
                    </button>
                    <button
                      type="button"
                      class="btn-quiet"
                      class:is-danger={!marked}
                      on:click={() => toggleInventorDeletion(i)}
                      title={marked ? "Undo Remove" : "Delete Inventor"}
                    >
                      <Icon
                        icon={marked
                          ? "mdi:undo-variant"
                          : "mdi:trash-can-outline"}
                        class="h-4 w-4"
                      />
                      {marked ? "Undo" : "Delete"}
                    </button>
                  </div>
                  {#if openInventors[i]}
                    <div class="entry-body field-grid">
                      <div class="field">
                        <label class="field-label" for={`inventor-${i}-name`}>
                          Name
                        </label>
                        <input
                          id={`inventor-${i}-name`}
                          type="text"
                          bind:value={inventor.name}
                          class="control"
                          required
                        />
                      </div>
                      <div class="field">
                        <label
                          class="field-label"
                          for={`inventor-${i}-address`}
                        >
                          Address
                        </label>
                        <input
                          id={`inventor-${i}-address`}
                          type="text"
                          bind:value={inventor.address}
                          class="control"
                          required
                        />
                      </div>
                      <div class="field">
                        <label class="field-label" for={`inventor-${i}-email`}>
                          Email
                        </label>
                        <input
                          id={`inventor-${i}-email`}
                          type="email"
                          bind:value={inventor.email}
                          class="control"
                          required
                        />
                      </div>
                      <div class="field">
                        <label class="field-label" for={`inventor-${i}-phone`}>
                          Phone
                        </label>
                        <input
                          id={`inventor-${i}-phone`}
                          type="tel"
                          bind:value={inventor.phone}
                          class="control"
                          required
                        />
                      </div>
                      <div class="field">
                        <label
                          class="field-label"
                          for={`inventor-${i}-nationality`}
                        >
                          Nationality
                        </label>
                        <select
                          id={`inventor-${i}-nationality`}
                          bind:value={inventor.country}
                          class="control"
                          required
                        >
                          <option value="" disabled>Select nationality</option>
                          {#each Object.entries(countriesMap) as [code, name]}
                            <option value={name}>{name}</option>
                          {/each}
                        </select>
                      </div>
                      <div class="field">
                        <label class="field-label" for={`inventor-${i}-state`}>
                          State
                        </label>
                        <input
                          id={`inventor-${i}-state`}
                          type="text"
                          bind:value={inventor.state}
                          class="control"
                          required
                        />
                      </div>
                      <div class="field">
                        <label class="field-label" for={`inventor-${i}-city`}>
                          City
                        </label>
                        <input
                          id={`inventor-${i}-city`}
                          type="text"
                          bind:value={inventor.city}
                          class="control"
                          required
                        />
                      </div>
                    </div>
                  {/if}
                </div>
              {/each}

              <button type="button" class="btn-add" on:click={addInventorForm}>
                <Icon icon="mdi:plus" class="h-4 w-4" />
                Add inventor
              </button>
            </div>
          </section>
        {/if}

        <!-- Priority information -->
        {#if updateType === ClericalUpdateTypes.PriorityInfo && patentTypeValue !== null && fileInfo.patentType !== 1}
          {#if isPCTorConventional()}
            <section class="panel">
              <div class="panel-head">
                <span class="panel-icon is-solid">
                  <Icon icon="mdi:flag-outline" class="h-5 w-5" />
                </span>
                <div class="panel-title">
                  <h2>First priority information</h2>
                  <p>The earliest priority claim for this file</p>
                </div>
              </div>
              <div class="panel-body field-grid cols-3">
                <div class="field">
                  <label class="field-label" for="first-priority-number">
                    Priority number
                  </label>
                  <input
                    id="first-priority-number"
                    type="text"
                    bind:value={firstPriorityInfo.number}
                    class="control"
                  />
                </div>
                <div class="field">
                  <label class="field-label" for="first-priority-country">
                    Country
                  </label>
                  <select
                    id="first-priority-country"
                    bind:value={firstPriorityInfo.country}
                    class="control"
                  >
                    <option value="" disabled>Select country</option>
                    {#each Object.entries(countriesMap) as [code, name]}
                      <option value={name}>{name}</option>
                    {/each}
                  </select>
                </div>
                <div class="field">
                  <label class="field-label" for="first-priority-date">
                    Date
                  </label>
                  <input
                    id="first-priority-date"
                    type="date"
                    bind:value={firstPriorityInfo.date}
                    class="control"
                  />
                </div>
              </div>
            </section>
          {/if}

          <section class="panel">
            <div class="panel-head">
              <span class="panel-icon is-solid">
                <Icon icon="mdi:calendar-clock-outline" class="h-5 w-5" />
              </span>
              <div class="panel-title">
                <h2>Priority information</h2>
                <p>Edit, add or remove priority claims</p>
              </div>
            </div>
            <div class="panel-body entry-stack">
              {#each priorityInfoList as info, i}
                <div class="entry">
                  <div class="entry-head">
                    <span class="entry-index">{i + 1}</span>
                    <span class="entry-copy">
                      <span class="entry-name">Priority {i + 1}</span>
                    </span>
                    <button
                      type="button"
                      class="btn-quiet is-danger"
                      on:click={() => removePriorityInfo(i)}
                    >
                      <Icon icon="mdi:trash-can-outline" class="h-4 w-4" />
                      Delete
                    </button>
                  </div>
                  <div class="entry-body field-grid cols-3">
                    <div class="field">
                      <label class="field-label" for={`priority-${i}-number`}>
                        Priority number
                      </label>
                      <input
                        id={`priority-${i}-number`}
                        type="text"
                        bind:value={info.number}
                        placeholder="Priority Number"
                        class="control"
                      />
                    </div>
                    <div class="field">
                      <label class="field-label" for={`priority-${i}-country`}>
                        Country
                      </label>
                      <select
                        id={`priority-${i}-country`}
                        bind:value={info.country}
                        class="control"
                      >
                        <option value="" disabled>Select country</option>
                        {#each Object.entries(countriesMap) as [code, name]}
                          <option value={name}>{name}</option>
                        {/each}
                      </select>
                    </div>
                    <div class="field">
                      <label class="field-label" for={`priority-${i}-date`}>
                        Date
                      </label>
                      <input
                        id={`priority-${i}-date`}
                        type="date"
                        bind:value={info.date}
                        class="control"
                      />
                    </div>
                  </div>
                </div>
              {/each}
              <button type="button" class="btn-add" on:click={addPriorityInfo}>
                <Icon icon="mdi:plus" class="h-4 w-4" />
                Add priority info
              </button>
            </div>
          </section>
        {/if}
        {#if updateType === ClericalUpdateTypes.PriorityInfo && patentTypeValue !== null && fileInfo.patentType === 1}
          <div class="notice" role="alert">
            <Icon icon="mdi:block-helper" class="h-5 w-5 shrink-0" />
            <p>
              <strong>Not allowed.</strong>
              Clerical update for Priority Information is not allowed for Non-Conventional
              patent files.
            </p>
          </div>
        {/if}

      </section>

      <details class="file-details">
        <summary>
          <Icon icon="mdi:file-document-outline" class="h-4 w-4 shrink-0" />
          <span>Other file details</span>
          <span class="details-chevron">
            <Icon icon="mdi:chevron-down" class="h-4 w-4" />
          </span>
        </summary>
        <dl class="other-details-grid data-grid">
          {#each otherFields as field (field.key)}
            <div class="data-item">
              <dt>{field.label}</dt>
              <dd>{display(field.value)}</dd>
            </div>
          {/each}
          {#if isTrademark && !showTitleSection}
            <div class="data-item">
              <dt>Current representation</dt>
              <dd>
                {#if fileInfo.representationUrl}
                  <img src={fileInfo.representationUrl} alt="Current representation" class="representation" />
                {:else}
                  —
                {/if}
              </dd>
            </div>
          {/if}
        </dl>
      </details>

      <footer class="cu-actions">
        <div class="action-copy">
          <span>Review your changes</span>
          <p>Confirm the new information is correct before continuing.</p>
        </div>
        <button
          type="button"
          on:click={handleSubmit}
          class="btn-primary"
          disabled={isProcessing || !isReadyForPayment}
        >
          {#if isProcessing}
            <Icon icon="line-md:loading-loop" class="h-4 w-4" />
            Processing...
          {:else}
            <Icon icon="mdi:credit-card-outline" class="h-4 w-4" />
            Continue to payment
          {/if}
        </button>
      </footer>
    </div>
  </div>
</div>

<style>
  @keyframes fade-in-up {
    from {
      opacity: 0;
      transform: translateY(40px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
  .animate-fade-in-up {
    animation: fade-in-up 0.4s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .clerical-update { --cu-green: #166534; color: #1f2937; background: #f8fafc; }

  /* Header */
  .cu-header { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 16px; margin-bottom: 24px; padding: 4px 0 20px; border-bottom: 1px solid #e2e8f0; }
  .back-link { display: inline-flex; min-height: 44px; flex-shrink: 0; align-items: center; gap: 8px; padding: 10px 14px; border: 1px solid #d1d5db; border-radius: 6px; background: #fff; color: #4b5563; font-size: 13px; }
  .back-link:hover { background: #f0fdf4; color: var(--cu-green); }
  .cu-heading { min-width: 0; flex: 1; }
  .cu-heading h1 { color: #202923; font-size: 20px; line-height: 1.4; font-weight: 600; overflow-wrap: anywhere; }
  .cu-heading p { margin-top: 4px; color: #64748b; font-size: 13px; line-height: 1.5; }
  .heading-meta { display: flex; max-width: 100%; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 5px; }
  .meta-chip { display: inline-flex; max-width: 100%; align-items: center; gap: 6px; padding: 4px 8px; border: 1px solid #e2e8f0; border-radius: 4px; background: #fff; color: #475569; font-size: 11px; font-weight: 500; overflow-wrap: anywhere; }

  /* Layout */
  .cu-layout { display: grid; grid-template-columns: minmax(0, 1fr); overflow: hidden; border: 1px solid #e2e8f0; border-radius: 8px; background: #fff; }
  .cu-reference, .cu-form { container-type: inline-size; display: flex; min-width: 0; flex-direction: column; gap: 24px; padding: 28px; }
  .cu-reference { border-bottom: 1px solid #e2e8f0; }
  .cu-form:not(.has-priority) > .panel:first-of-type > .panel-body:first-child { padding-top: 0; }

  /* Panels */
  .panel { min-width: 0; }
  .panel-head { display: flex; align-items: center; gap: 12px; padding-bottom: 16px; border-bottom: 1px solid #e2e8f0; }
  .panel-icon { display: flex; width: 36px; height: 36px; flex-shrink: 0; align-items: center; justify-content: center; border: 1px solid #e2e8f0; border-radius: 6px; background: #fff; color: #64748b; }
  .panel-icon.is-solid { border-color: #dcfce7; background: #f0fdf4; color: var(--cu-green); }
  .panel-title { min-width: 0; flex: 1; }
  .panel-title h2 { color: #1f2937; font-size: 14px; font-weight: 600; }
  .panel-title p { margin-top: 4px; color: #64748b; font-size: 12px; line-height: 1.5; }
  .panel-body { padding: 24px 0 0; }
  .panel-divided { margin-top: 20px; border-top: 1px solid #e2e8f0; }
  .panel-note { display: flex; align-items: flex-start; gap: 8px; margin-top: 20px; padding: 12px; border: 1px solid #e2e8f0; border-radius: 6px; background: #f8fafc; color: #64748b; font-size: 12px; line-height: 1.5; }
  .panel-loading { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 48px 18px; color: #68766d; font-size: 13px; }
  .panel-skeleton { display: flex; flex-direction: column; gap: 14px; padding: 18px; }
  .panel-skeleton span { height: 44px; border-radius: 6px; background: #edf2ee; }
  .panel-skeleton span:first-child { width: 45%; height: 18px; }

  /* Current record */
  .data-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px 20px; }
  .data-item { min-width: 0; padding-bottom: 14px; border-bottom: 1px solid #e2e8f0; }
  .data-item.wide { grid-column: 1 / -1; }
  .data-item dt { color: #64748b; font-size: 11px; font-weight: 500; }
  .data-item dd { margin-top: 3px; color: #334155; font-size: 13px; line-height: 1.5; overflow-wrap: anywhere; }
  .comparison-values .data-item { padding: 0; border: 0; }
  .comparison-values dt { color: #475569; font-size: 12px; font-weight: 600; }
  .comparison-values dd { min-height: 44px; margin-top: 6px; padding: 11px 12px; border: 1px solid #f1f5f9; border-radius: 6px; background: #f8fafc; color: #334155; font-size: 14px; white-space: pre-wrap; }
  .comparison-values dd.multiline { min-height: 82px; }
  .read-only-label { flex-shrink: 0; color: #64748b; font-size: 11px; }
  .representation { max-width: 100%; max-height: 192px; margin-top: 4px; border: 1px solid #dce4de; border-radius: 6px; background: #fff; object-fit: contain; }
  .ref-list { display: flex; flex-direction: column; gap: 16px; }
  .reference-person { min-width: 0; padding: 16px; border: 1px solid #e2e8f0; border-radius: 6px; background: #fbfcfd; }
  .reference-person-heading { display: flex; align-items: center; gap: 8px; }
  .reference-person h3 { color: #334155; font-size: 13px; font-weight: 600; overflow-wrap: anywhere; }
  .reference-person .data-grid { margin-top: 16px; }
  .reference-person .data-item { padding-bottom: 0; border-bottom: 0; }
  .file-details { grid-column: 1 / -1; min-width: 0; border-top: 1px solid #e2e8f0; }
  .file-details summary { display: flex; min-height: 56px; align-items: center; gap: 8px; padding: 16px 28px; color: #475569; font-size: 12px; font-weight: 600; cursor: pointer; list-style: none; }
  .file-details summary::-webkit-details-marker { display: none; }
  .file-details summary:hover { background: #f8fafc; }
  .file-details summary:focus-visible { outline: 2px solid var(--cu-green); outline-offset: -3px; }
  .details-chevron { margin-left: auto; }
  .file-details[open] .details-chevron { transform: rotate(180deg); }
  .other-details-grid { padding: 8px 28px 24px; }

  /* Fields */
  .field-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 22px 18px; align-items: start; }
  .field-grid.cols-3 { grid-template-columns: repeat(auto-fit, minmax(min(100%, 160px), 1fr)); }
  .field { display: flex; min-width: 0; flex-direction: column; gap: 6px; }
  .field.wide { grid-column: 1 / -1; }
  .field-label { color: #374151; font-size: 12px; font-weight: 600; }
  .req { color: #b42318; }
  .field-hint { color: #64748b; font-size: 12px; line-height: 1.5; }
  .control { width: 100%; min-width: 0; max-width: 100%; min-height: 44px; padding: 10px 12px; border: 1px solid #d1d5db; border-radius: 6px; background: #fff; color: #1f2937; font-size: 14px; line-height: 1.4; transition: border-color 150ms ease, box-shadow 150ms ease; }
  .control::placeholder { color: #9aa59e; }
  .control:focus { border-color: var(--cu-green); outline: none; box-shadow: 0 0 0 3px rgba(22, 101, 52, 0.12); }
  .control:disabled { background: #f1f4f2; color: #68766d; cursor: not-allowed; }
  textarea.control { resize: vertical; }
  .control-file { padding: 6px; color: #59665e; font-size: 13px; cursor: pointer; }
  .control-file::file-selector-button { margin-right: 12px; padding: 7px 12px; border: 1px solid #d1d9d4; border-radius: 6px; background: #f5f8f6; color: var(--cu-green); font-size: 13px; font-weight: 600; cursor: pointer; }
  .upload-ok { display: flex; align-items: flex-start; gap: 6px; color: var(--cu-green); font-size: 13px; overflow-wrap: anywhere; }
  .upload-ok span { min-width: 0; }

  /* Repeating entries (creators, inventors, priorities) */
  .entry-stack { display: flex; flex-direction: column; gap: 12px; }
  .entry { overflow: hidden; border: 1px solid #e2e8f0; border-radius: 6px; background: #fff; }
  .entry-head { display: flex; align-items: center; gap: 10px; padding: 8px 12px; background: #f8fafc; }
  .entry-toggle { display: flex; min-width: 0; min-height: 40px; flex: 1; align-items: center; gap: 10px; border-radius: 6px; color: #59665e; text-align: left; }
  .entry-index { display: flex; width: 24px; height: 24px; flex-shrink: 0; align-items: center; justify-content: center; border-radius: 6px; background: #f1f5f9; color: #475569; font-size: 12px; font-weight: 600; }
  .entry-copy { display: flex; min-width: 0; flex: 1; flex-direction: column; gap: 2px; }
  .entry-name { overflow: hidden; color: #26362d; font-size: 13px; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
  .entry-flag { color: #b42318; font-size: 11px; font-weight: 600; }
  .entry-body { padding: 14px; border-top: 1px solid #e4e9e5; }
  .entry.is-marked { border-color: #efd2ce; }
  .entry.is-marked .entry-head { background: #fdf6f5; }
  .entry.is-marked .entry-body { background: #fdf6f5; opacity: 0.7; }
  .empty-state { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 28px 12px; color: #9aa59e; text-align: center; }
  .empty-state p { margin-top: 4px; color: #59665e; font-size: 13px; font-weight: 600; }
  .empty-state span { color: #758079; font-size: 12px; }
  .empty-text { color: #758079; font-size: 13px; }

  /* Attachments */
  .subhead { margin-bottom: 10px; color: #54635a; font-size: 12px; font-weight: 600; }
  .subhead-spaced { margin-top: 20px; }
  .thumb-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(132px, 1fr)); gap: 12px; }
  .thumb-grid-spaced { margin-top: 14px; }
  .thumb { display: flex; min-width: 0; flex-direction: column; overflow: hidden; border: 1px solid #dce4de; border-radius: 6px; background: #fff; }
  .thumb img { width: 100%; aspect-ratio: 4 / 3; background: #f8faf8; object-fit: contain; }
  .thumb.is-removed img { opacity: 0.45; }
  .thumb-name { overflow: hidden; padding: 6px 8px; color: #68766d; font-size: 11px; text-overflow: ellipsis; white-space: nowrap; }
  .thumb-action { display: flex; min-height: 40px; align-items: center; justify-content: center; gap: 6px; margin-top: auto; border-top: 1px solid #e4e9e5; color: #b42318; font-size: 12px; font-weight: 600; }
  .thumb-action:hover { background: #fdf4f3; }
  .thumb-action.is-undo { color: var(--cu-green); }
  .thumb-action.is-undo:hover { background: #f1f6f2; }

  /* Buttons */
  .btn-primary { display: inline-flex; min-height: 44px; align-items: center; justify-content: center; gap: 8px; padding: 10px 28px; border: 1px solid var(--cu-green); border-radius: 6px; background: var(--cu-green); color: #fff; font-size: 14px; font-weight: 600; }
  .btn-primary:hover:not(:disabled) { border-color: #14532d; background: #14532d; }
  .btn-primary:disabled { border-color: #a9b6ad; background: #a9b6ad; cursor: not-allowed; }
  .btn-quiet { display: inline-flex; min-height: 40px; flex-shrink: 0; align-items: center; gap: 6px; padding: 6px 10px; border: 1px solid #d1d9d4; border-radius: 6px; background: #fff; color: var(--cu-green); font-size: 12px; font-weight: 600; }
  .btn-quiet:hover { background: #f5f8f6; }
  .btn-quiet.is-danger { border-color: #efd2ce; color: #b42318; }
  .btn-quiet.is-danger:hover { background: #fdf4f3; }
  .btn-add { display: flex; width: 100%; min-height: 44px; align-items: center; justify-content: center; gap: 8px; border: 1px dashed #cbd5e1; border-radius: 6px; background: #fff; color: var(--cu-green); font-size: 13px; font-weight: 600; }
  .btn-add:hover { border-color: var(--cu-green); background: #f0fdf4; }
  .back-link:focus-visible, .btn-primary:focus-visible, .btn-quiet:focus-visible, .btn-add:focus-visible, .entry-toggle:focus-visible, .thumb-action:focus-visible { outline: 2px solid var(--cu-green); outline-offset: 2px; }
  .thumb-action:focus-visible { outline-offset: -2px; }

  /* Feedback */
  .notice { display: flex; align-items: flex-start; gap: 10px; padding: 12px 14px; border: 1px solid #efd2ce; border-left: 3px solid #b42318; border-radius: 6px; background: #fdf6f5; color: #8f1d14; font-size: 13px; line-height: 1.5; scroll-margin-top: 88px; }
  .notice p { min-width: 0; overflow-wrap: anywhere; }
  .page-notice { margin-bottom: 20px; }
  .cu-actions { grid-column: 1 / -1; display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 20px 28px; border-top: 1px solid #e2e8f0; }
  .action-copy { min-width: 0; }
  .action-copy span { color: #26362d; font-size: 13px; font-weight: 600; }
  .action-copy p { margin-top: 3px; color: #68766d; font-size: 12px; line-height: 1.5; }

  @media (min-width: 768px) {
    .cu-layout { grid-template-columns: minmax(0, 45fr) minmax(0, 55fr); }
    .cu-reference { border-right: 1px solid #e2e8f0; border-bottom: 0; }
    .other-details-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  }
  @container (max-width: 440px) {
    .cu-form .field-grid, .cu-form .field-grid.cols-3, .reference-person .data-grid { grid-template-columns: minmax(0, 1fr); }
    .read-only-label { display: none; }
  }
  @container (max-width: 320px) {
    .comparison-values.field-grid { grid-template-columns: minmax(0, 1fr); }
  }
  @media (max-width: 639px) {
    .cu-header { gap: 12px; margin-bottom: 18px; padding-bottom: 18px; }
    .cu-heading { flex-basis: calc(100% - 100px); }
    .cu-heading h1 { font-size: 18px; }
    .heading-meta { flex-basis: 100%; margin-top: 0; }
    .cu-reference, .cu-form { padding: 16px; }
    .file-details summary { padding-right: 16px; padding-left: 16px; }
    .other-details-grid { padding-right: 16px; padding-left: 16px; }
    .field-grid { grid-template-columns: minmax(0, 1fr); }
    .entry-body { padding: 12px; }
    /* 16px keeps iOS from zooming the page when a field is focused */
    .control { font-size: 16px; }
    .control-file { font-size: 13px; }
    .cu-actions { align-items: stretch; flex-direction: column; gap: 12px; padding: 16px; }
    .cu-actions .btn-primary { width: 100%; }
  }
  @media (max-width: 479px) {
    .data-grid { grid-template-columns: minmax(0, 1fr); }
  }
  @media (prefers-reduced-motion: reduce) {
    .control { transition: none; }
    .animate-fade-in-up { animation: none; }
  }
</style>
