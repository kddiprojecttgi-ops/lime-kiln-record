/**
 * strings.js
 * -----------------------------------------------------------------------------
 * Centralized UI text strings for the Lime Kiln Record application.
 * Edit any value below to customize labels, headings, placeholders,
 * buttons, or notification messages without modifying application logic.
 * -----------------------------------------------------------------------------
 */

export const STRINGS = {
  // Page & Brand Header
  appTitle: "ထုံးဖို မှတ်တမ်းစာရင်း",
  brandName: "ထုံးဖို မှတ်တမ်း",

  // Top Navigation Links
  navAddRecord: "မှတ်တမ်းထည့်ရန်",
  navRecordsTable: "မှတ်တမ်းဇယား",
  navManageOptions: "စာရင်းစီမံရန်",
  btnReloadPage: "ပြန်လည်စတင်မည်",
  btnPrintPdf: "PDF ထုတ်ရန်",
  reloadOverlayTitle: "အချက်အလက်များ ပြန်လည်ရယူနေပါသည်",
  reloadStepConnect: "ချိတ်ဆက်မှု စစ်ဆေးနေသည်...",
  reloadStepRecords: "မှတ်တမ်းဇယား ရယူနေသည်...",
  reloadStepOptions: "ရွေးချယ်မှုစာရင်းများ ပြင်ဆင်နေသည်...",
  reloadStepDone: "ပြန်လည်စတင်ပြီးပါပြီ",
  reloadStepOffline: "Local Storage မှ ပြန်လည်ဖွင့်ပြီးပါပြီ",
  msgReloadComplete: "နောက်ဆုံးရ အချက်အလက်များကို ပြန်လည်ရယူပြီးပါပြီ။",

  // Month abbreviations used for Date format: DD-MMM-YYYY (e.g. 20-Jan-2026)
  monthNamesShort: [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ],

  // Add New Record Form (Above Table)
  addRecordSectionTitle: "မှတ်တမ်းအသစ် ထည့်သွင်းရန်",
  addRecordSectionDesc: "နေ့စဉ်ထင်းတင်ကားနှင့် ဖိုအချက်အလက်များကို ဖြည့်သွင်းပါ",
  labelFormDate: "ရက်စွဲ",
  labelFormTruck: "ကားနံပါတ်",
  labelFormForest: "ထင်းတော",
  labelFormKiln: "ဖိုနံပါတ်",
  labelFormWoodRetreive: "စုပုံ ပြန်ထုတ်",
  labelFormRemarks: "မှတ်ချက်",
  labelOptionalTag: "(မထည့်လည်းရ)",
  placeholderSelectTruck: "ကားနံပါတ် ရွေးချယ်ပါ",
  placeholderSelectForest: "ထင်းတော ရွေးချယ်ပါ",
  placeholderSelectKiln: "ဖိုနံပါတ် ရွေးချယ်ပါ",
  placeholderSelectWoodRetreive: "စုပုံ ပြန်ထုတ် ရွေးချယ်ပါ (လိုအပ်ပါက)",
  placeholderRemarks: "မှတ်ချက် ရေးသားရန် (လိုအပ်ပါက)",
  btnAddRecord: "သိမ်းဆည်းမည်",

  // Table Section & Column Headers
  tableSectionTitle: "ထုံးဖို မှတ်တမ်းဇယား",
  tableCountTemplate: "စုစုပေါင်း {total} ခုမှ {filtered} ခု ပြသထားသည်",
  paginationSummaryTemplate: "စာမျက်နှာ {page} / {totalPages} ({start}–{end} / {total})",
  btnPrevPage: "ရှေ့စာမျက်နှာ",
  btnNextPage: "နောက်စာမျက်နှာ",
  btnClearFilters: "စစ်ထုတ်မှု ရှင်းမည်",

  // Exact Table Column Titles
  colNo: "No",
  colDate: "နေ့စွဲ",
  colTruck: "ကားနံပါတ်",
  colForest: "ထင်းတော",
  colKiln: "ဖိုနံပါတ်",
  colWoodRetreive: "စုပုံ ပြန်ထုတ်",
  colRemarks: "မှတ်ချက်",
  colActions: "လုပ်ဆောင်ချက်",

  // Column Filter Dropdown Labels
  filterAllOption: "အားလုံး",
  filterSelectedCountTemplate: "{count} ခု ရွေးထား",
  filterStartDateLabel: "မှ",
  filterEndDateLabel: "ထိ",
  filterRemarksPlaceholder: "မှတ်ချက် ရှာရန်...",
  btnClearColumnFilter: "အားလုံး (ရှင်းမည်)",
  btnCloseFilter: "ပိတ်မည်",
  activeFiltersSummaryLabel: "ပေါင်းစပ်စစ်ထုတ်မှု -",

  // Row Actions
  btnEdit: "ပြင်ဆင်ရန်",
  btnDelete: "ဖျက်ရန်",
  emptyRemarksFallback: "—",

  // Empty & Loading States
  loadingRecordsText: "မှတ်တမ်းများ ခေါ်ယူနေပါသည်...",
  emptyStateTitle: "မှတ်တမ်း မရှိသေးပါ",
  emptyStateDesc: "အထက်ပါ ဖောင်မှတစ်ဆင့် ထုံးဖိုမှတ်တမ်းအသစ် ထည့်သွင်းနိုင်ပါသည်။",
  filteredEmptyTitle: "ရှာဖွေမှုနှင့် ကိုက်ညီသော မှတ်တမ်း မတွေ့ပါ",
  filteredEmptyDesc: "စစ်ထုတ်ထားသော စာသားများကို ပြန်လည်ရှင်းလင်းပြီး ထပ်မံကြည့်ရှုပါ။",

  // Dropdown Options Management Form (Under Table)
  optionsSectionTitle: "ရွေးချယ်မှုစာရင်းများ စီမံခန့်ခွဲရန်",
  optionsSectionDesc: "အထက်ပါ ဇယားဖောင်တွင် ရွေးချယ်အသုံးပြုမည့် ကားနံပါတ်၊ ထင်းတော၊ ဖိုနံပါတ်နှင့် စုပုံ ပြန်ထုတ်များကို ထည့်သွင်း/ဖျက်သိမ်းနိုင်ပါသည်",
  btnExpandOptions: "ဖွင့်ရန်",
  btnCollapseOptions: "ပိတ်ရန်",

  optionTitleTruck: "ကားနံပါတ်",
  optionPlaceholderTruck: "ကားနံပါတ်အသစ် (ဥပမာ 5K-1234)",
  optionTitleForest: "ထင်းတော",
  optionPlaceholderForest: "ထင်းတောအမည်အသစ်",
  optionTitleKiln: "ဖိုနံပါတ်",
  optionPlaceholderKiln: "ဖိုနံပါတ်အသစ် (ဥပမာ ဖို-၁)",
  optionTitleWoodRetreive: "စုပုံ ပြန်ထုတ်",
  optionPlaceholderWoodRetreive: "စုပုံ ပြန်ထုတ်အသစ် (ဥပမာ စုပုံ)",

  btnAddOption: "ထည့်မည်",
  btnDeleteOption: "ဖျက်",
  optionEmptyList: "စာရင်းမရှိသေးပါ",
  optionCountSuffix: "ခု",

  // Backup & Restore Section (Under Options, Collapsed by Default)
  backupSectionTitle: "Backup & Restore",
  backupSectionDesc: "မှတ်တမ်းဇယားနှင့် ရွေးချယ်မှုစာရင်းများကို JSON ဖိုင်ဖြင့် အရန်သိမ်းဆည်းခြင်းနှင့် ပြန်လည်ထည့်သွင်းခြင်း",
  backupExportDesc: "မှတ်တမ်းဇယား (ကားနံပါတ်၊ ထင်းတော၊ ဖိုနံပါတ်၊ စုပုံ ပြန်ထုတ်၊ မှတ်ချက်) နှင့် ရွေးချယ်မှုစာရင်းများ အားလုံးကို JSON backup ဖိုင်အဖြစ် ဒေါင်းလုဒ်လုပ်သိမ်းဆည်းနိုင်ပါသည်။",
  btnDownloadBackup: "Download Full Backup",
  backupRestoreDesc: "ယခင် export လုပ်ထားသော JSON backup ဖိုင်ကို ရွေးချယ်ပြီး ပြန်လည်ထည့်သွင်းနိုင်ပါသည်။ ထပ်နေသော မှတ်တမ်းများကို အလိုအလျောက် ကျော်သွားမည် ဖြစ်ပါသည်။",
  btnRestoreBackup: "Restore from Backup File",
  btnRestoringBackup: "ပြန်လည်ထည့်သွင်းနေသည်...",
  backupFootnote: "PostgreSQL အတွက် အချိန်မှန် အလိုအလျောက် backup နှင့် point-in-time recovery များကို Supabase project dashboard တွင် သီးခြား စီစဉ်သတ်မှတ်နိုင်ပါသည်။",
  msgBackupDownloaded: "Backup JSON ဖိုင်ကို ဒေါင်းလုဒ်လုပ်ပြီးပါပြီ ({records} မှတ်တမ်း)။",
  msgRestoreSuccess: "Restore ပြီးစီးပါပြီ — မှတ်တမ်း {addedRecords} ခု၊ စာရင်း {addedOptions} ခု ထည့်သွင်းပြီး {skipped} ခု ကျော်လွှားခဲ့ပါသည်။",
  msgRestoreNothingNew: "ထပ်နေသော မှတ်တမ်းများဖြစ်၍ အသစ်ထည့်သွင်းရန် မရှိပါ ({skipped} ခု ကျော်လွှားခဲ့ပါသည်)။",
  msgRestoreInvalidFile: "Backup JSON ဖိုင်ပုံစံ မမှန်ကန်ပါ သို့မဟုတ် မှတ်တမ်းအချက်အလက် မပါဝင်ပါ။",
  msgRestoreFileTooLarge: "Backup ဖိုင်အရွယ်အစား ကြီးလွန်းပါသည် (အများဆုံး 10 MB သာ ခွင့်ပြုပါသည်)။",
  msgRestoreError: "Backup ဖိုင်မှ ပြန်လည်ထည့်သွင်းရာတွင် အမှားအယွင်း ရှိနေပါသည်။",

  // Edit Record Modal
  editModalTitle: "မှတ်တမ်း ပြင်ဆင်ရန်",
  btnSaveChanges: "ပြင်ဆင်ချက် သိမ်းမည်",
  btnCancel: "မလုပ်တော့ပါ",

  // Delete Confirmation Modal
  confirmModalTitle: "ဖျက်သိမ်းရန် အတည်ပြုပါ",
  confirmDeleteRecordText: "ဤမှတ်တမ်းကို ဖျက်သိမ်းရန် သေချာပါသလား? ဖျက်ပြီးပါက ပြန်လည်ရယူနိုင်မည် မဟုတ်ပါ။",
  confirmDeleteOptionText: "စာရင်းမှ \"{value}\" ကို ဖျက်သိမ်းရန် သေချာပါသလား? (ရှိပြီးသား မှတ်တမ်းဟောင်းများ ပျက်သွားမည် မဟုတ်ပါ)",
  btnConfirmDelete: "ဖျက်သိမ်းမည်",

  // Print / PDF Report Labels
  printReportTitle: "ထုံးဖို မှတ်တမ်းစာရင်း အစီရင်ခံစာ",
  printDateLabel: "ထုတ်ယူသည့်နေ့စွဲ -",
  printTotalLabel: "စုစုပေါင်းမှတ်တမ်း -",
  printActiveFiltersLabel: "စစ်ထုတ်မှု -",
  printNoFiltersText: "အားလုံး (စစ်ထုတ်မှုမရှိ)",

  // Validation & Feedback Messages
  msgRecordAdded: "မှတ်တမ်းအသစ်ကို အောင်မြင်စွာ သိမ်းဆည်းပြီးပါပြီ။",
  msgRecordUpdated: "မှတ်တမ်းကို အောင်မြင်စွာ ပြင်ဆင်ပြီးပါပြီ။",
  msgRecordDeleted: "မှတ်တမ်းကို ဖျက်သိမ်းပြီးပါပြီ။",
  msgOptionAdded: "\"{value}\" ကို စာရင်းသို့ ထည့်သွင်းပြီးပါပြီ။",
  msgOptionDeleted: "\"{value}\" ကို စာရင်းမှ ဖျက်သိမ်းပြီးပါပြီ။",
  msgFillRequiredFields: "ကျေးဇူးပြု၍ ရက်စွဲ၊ ကားနံပါတ်၊ ထင်းတောနှင့် ဖိုနံပါတ်တို့ကို ပြည့်စုံစွာ ရွေးချယ်ပါ။",
  msgInvalidDate: "ကျေးဇူးပြု၍ မှန်ကန်သော ရက်စွဲပုံစံ (YYYY-MM-DD) ကို ရွေးချယ်ပါ။",
  msgEnterOptionValue: "ကျေးဇူးပြု၍ ထည့်သွင်းလိုသော စာသားကို ရိုက်ထည့်ပါ။",
  msgDuplicateOption: "\"{value}\" သည် စာရင်းထဲတွင် ရှိပြီးသား ဖြစ်ပါသည်။",

  // Supabase Connection / Sync Notices
  syncLocalFallbackNotice: "Supabase ဇယားများ (lime_kiln_records, kiln_dropdown_options) မတွေ့ရသေးပါ သို့မဟုတ် ချိတ်ဆက်ခွင့် မရှိသေးပါ။ လက်ရှိတွင် Browser Local Storage ဖြင့် ယာယီသိမ်းဆည်းထားပါသည်။",
  syncBtnRetry: "Supabase ပြန်ချိတ်မည်",
  syncConnectingStatus: "အင်တာနက်ချိတ်ဆက်နေသည် (ချိတ်မရလျှင် VPN သုံးပါ)",
  syncConnectedStatus: "အင်တာနက်ချိတ်ဆက်ပြီးပြီ",
  syncLocalStatus: "Local Storage (ယာယီ)",
  syncErrorSave: "Supabase သို့ သိမ်းဆည်းရာတွင် အမှားအယွင်း ရှိနေပါသည်။",
};
