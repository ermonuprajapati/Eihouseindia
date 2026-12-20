/**
 * EI HOUSE UNIVERSAL DIGITAL CREDENTIAL PLATFORM — GOOGLE APPS SCRIPT BACKEND
 *
 * Separate versioned source intended to run alongside legacy `Code.gs` without modifying:
 * - Legacy spreadsheet tabs: Registrations, Attendance, Certificates, Settings, Email Logs
 * - Legacy Certificates 11-column schema or `EIH-PCB-YYYYMMDD-####` IDs
 * - Legacy generator: `runCertificateAutomation()`
 * - Legacy triggers:
 *   1. sendWebinarReminder3Days_
 *   2. sendWebinarReminder1Hour_
 *   3. handleCertificateAutomationEdit
 *   4. handleNewRegistration
 *   5. sendWebinarReminder1Day_
 *
 * Required Script Property (configured in Apps Script Project Settings — NEVER hardcode):
 * - EIH_CERT_VERIFY_SECRET
 * Optional Script Properties:
 * - EIH_SPREADSHEET_ID (defaults to existing spreadsheet 1XiF3qCPyy_cZl8pDVW1TUYQFjgOkzljbTbL2vVBcYKw)
 * - EIH_APPROVED_TEMPLATE_ID (defaults to approved WEBINAR copy 1wNYGX7iXWaovQTarK_kwkbO8OJBDZrCMLf69O-MEFxM)
 * - EIH_NEUTRAL_TEMPLATE_ID (required category-neutral Slides copy for non-WEBINAR categories unless EIH_TEMPLATE_ID_<KEY> is set)
 * - EIH_TEMPLATE_ID_<KEY> (optional per-category or custom templateKey Slides copy, e.g. EIH_TEMPLATE_ID_COURSE)
 * - EIH_QR_OBJECT_ID (optional verified Slides objectId for QR placeholder replacement)
 * - EIH_NEUTRAL_QR_OBJECT_ID (optional verified QR objectId for EIH_NEUTRAL_TEMPLATE_ID if distinct from EIH_QR_OBJECT_ID)
 *
 * One-time manual setup (never auto-run during public verify):
 * - Run `initCredentialPlatform()` once from the Apps Script editor to create:
 *   - `CredentialRegistry`
 *   - `IssuanceAuditLog`
 */

var CRED_DEFAULT_SPREADSHEET_ID = '1XiF3qCPyy_cZl8pDVW1TUYQFjgOkzljbTbL2vVBcYKw';
var CRED_APPROVED_TEMPLATE_ID = '1wNYGX7iXWaovQTarK_kwkbO8OJBDZrCMLf69O-MEFxM';
var CRED_MASTER_TEMPLATE_ID = '1EeSEfxPUnXan0rrcBUX9nyzPRbozFLvr0k5tVn6g1sw';
var CRED_NEUTRAL_COPY_NAME = 'EI House Universal Credential - Approved Neutral Template';
var CRED_NEUTRAL_FOOTER_TEXT =
  'This credential is issued by Engineering Innovation House (EI House) in recognition of the achievement or programme stated above. Verify authenticity through the QR code or verification ID at eihouseindia.in.';

var CRED_REGISTRY_TAB = 'CredentialRegistry';
var CRED_AUDIT_TAB = 'IssuanceAuditLog';
var CRED_LEGACY_CERT_TAB = 'Certificates';
var CRED_REGISTRATIONS_TAB = 'Registrations';
var CRED_ATTENDANCE_TAB = 'Attendance';
var CRED_SETTINGS_TAB = 'Settings';

var CRED_DEFAULT_ISSUER = 'Engineering Innovation House (EI House)';
var CRED_LOCK_TIMEOUT_MS = 15000;

var CRED_REGISTRY_HEADERS = [
  'certificateId',
  'tokenHash',
  'sourceKeyHash',
  'category',
  'credentialTitle',
  'participantName',
  'issueDate',
  'status',
  'deliveryState',
  'issuerName',
  'createdAt',
  'updatedAt',
  'revokedAt',
  'revocationReason',
];

var CRED_AUDIT_HEADERS = [
  'logId',
  'timestamp',
  'certificateId',
  'event',
  'actor',
  'outcome',
  'errorCode',
];

var CRED_SLIDE_TEXT_IDS = {
  PARTICIPANT_NAME: 'p1_i51',
  WEBINAR_TITLE: 'p1_i53',
  DATE: 'p1_i54',
  ATTENDANCE: 'p1_i26',
  CERTIFICATE_ID: 'p1_i44',
  ISSUE_DATE: 'p1_i22',
};

var CRED_CATEGORIES = [
  'WEBINAR',
  'COURSE',
  'INTERNSHIP',
  'WORKSHOP',
  'TRAINING',
  'ACHIEVEMENT',
  'OTHER',
];

var CRED_PLATFORM_ACTIONS = [
  'verify',
  'getEligible',
  'listCredentials',
  'reserveCredential',
  'renderPdf',
  'checkCredentialStatus',
  'markDeliveryStatus',
  'revokeCredential',
  'inspectOwnerReadiness',
];

/**
 * NOTE ON SINGLE-ROUTER ARCHITECTURE (NO GLOBAL `doPost` / `doGet` IN THIS FILE):
 * Legacy `Code.gs` already owns the global Web App `doPost(e)` entry point.
 * To prevent duplicate global declarations, this file intentionally does NOT declare
 * `doPost(e)` or `doGet()`. Route recognized credential actions from `Code.gs`
 * into `credHandleDoPost_(e)`.
 */

/**
 * Explicit one-time initializer for the sidecar tabs (`CredentialRegistry` and `IssuanceAuditLog`).
 * Never alters existing legacy tabs (`Registrations`, `Attendance`, `Certificates`, `Settings`, `Email Logs`).
 * Never enables `Certificate System Status`.
 */
function initCredentialPlatform() {
  var lock = LockService.getScriptLock();
  lock.waitLock(CRED_LOCK_TIMEOUT_MS);
  try {
    var ss = credOpenSpreadsheet_();
    var regSheet = credEnsureTabWithHeaders_(ss, CRED_REGISTRY_TAB, CRED_REGISTRY_HEADERS);
    var auditSheet = credEnsureTabWithHeaders_(ss, CRED_AUDIT_TAB, CRED_AUDIT_HEADERS);
    credAppendAuditLog_(ss, '', 'INIT_CREDENTIAL_PLATFORM', 'ADMIN_SCRIPT', 'INITIALIZED', '');
    SpreadsheetApp.flush();
    return {
      success: true,
      registryTab: regSheet.getName(),
      auditTab: auditSheet.getName(),
    };
  } finally {
    lock.releaseLock();
  }
}

function inspectTemplateElements_(templateId) {
  if (!templateId || templateId === CRED_MASTER_TEMPLATE_ID) {
    throw new Error('Original master template cannot be inspected or modified directly.');
  }
  var presentation = Slides.Presentations.get(templateId);
  var slides = presentation.slides || [];
  if (!slides.length) {
    throw new Error('Template presentation has no slides.');
  }
  var firstSlide = slides[0];
  var elements = (firstSlide.pageElements || []).map(function (el) {
    return {
      objectId: el.objectId,
      title: el.title || '',
      description: el.description || '',
      text: credExtractElementText_(el),
      hasShape: Boolean(el.shape),
      hasImage: Boolean(el.image),
      size: el.size || null,
      transform: el.transform || null,
    };
  });
  return {
    templateId: templateId,
    slideObjectId: firstSlide.objectId,
    elements: elements,
  };
}

/**
 * Inspects the approved WEBINAR template copy via Slides API to report page element IDs and QR placeholder geometry.
 * Read-only diagnostic helper for administrators; never opens or modifies the original master template.
 */
function inspectApprovedTemplateElements() {
  return inspectTemplateElements_(credGetApprovedTemplateId_());
}

/**
 * Recursively collects leaf pageElements (including children inside Slide groups).
 */
function credFlattenPageElements_(elements) {
  var result = [];
  var list = elements || [];
  for (var i = 0; i < list.length; i++) {
    var el = list[i];
    if (!el) continue;
    if (el.elementGroup && el.elementGroup.children && el.elementGroup.children.length) {
      var nested = credFlattenPageElements_(el.elementGroup.children);
      for (var j = 0; j < nested.length; j++) {
        result.push(nested[j]);
      }
    } else {
      result.push(el);
    }
  }
  return result;
}

/**
 * Validates required dynamic text shapes, QR placement, and absence of static WEBINAR artwork on non-webinar templates.
 */
function credValidateTemplateSlide_(firstSlide, isNonWebinar) {
  var pageElements = credFlattenPageElements_((firstSlide && firstSlide.pageElements) || []);
  var elementById = {};
  for (var i = 0; i < pageElements.length; i++) {
    elementById[pageElements[i].objectId] = pageElements[i];
  }

  var requiredShapeIds = [
    CRED_SLIDE_TEXT_IDS.PARTICIPANT_NAME,
    CRED_SLIDE_TEXT_IDS.WEBINAR_TITLE,
    CRED_SLIDE_TEXT_IDS.CERTIFICATE_ID,
    CRED_SLIDE_TEXT_IDS.ISSUE_DATE,
  ];
  if (!isNonWebinar) {
    requiredShapeIds.push(CRED_SLIDE_TEXT_IDS.DATE, CRED_SLIDE_TEXT_IDS.ATTENDANCE);
  }

  var missingRequiredShapeIds = [];
  for (var j = 0; j < requiredShapeIds.length; j++) {
    var reqId = requiredShapeIds[j];
    if (!elementById[reqId] || !elementById[reqId].shape) {
      missingRequiredShapeIds.push(reqId);
    }
  }

  var dynamicIdSet = {};
  Object.keys(CRED_SLIDE_TEXT_IDS).forEach(function (k) {
    dynamicIdSet[CRED_SLIDE_TEXT_IDS[k]] = true;
  });

  var staticWebinarTextLeaks = [];
  for (var k = 0; k < pageElements.length; k++) {
    var el = pageElements[k];
    if (!el || !el.shape || dynamicIdSet[el.objectId]) continue;
    var text = credExtractElementText_(el).trim();
    if (!text) continue;
    if (/\bWEBINAR\b|VERIFIED\s+ATTENDANCE/i.test(text)) {
      staticWebinarTextLeaks.push({
        objectId: el.objectId,
        text: text.slice(0, 120),
      });
    }
  }

  var qrPlacement = credResolveQrPlacement_(firstSlide, Boolean(isNonWebinar));
  return {
    ready:
      missingRequiredShapeIds.length === 0 &&
      staticWebinarTextLeaks.length === 0 &&
      Boolean(qrPlacement && qrPlacement.ok),
    missingRequiredShapeIds: missingRequiredShapeIds,
    preservedObjectIds: {
      participantName: Boolean(
        elementById[CRED_SLIDE_TEXT_IDS.PARTICIPANT_NAME] &&
          elementById[CRED_SLIDE_TEXT_IDS.PARTICIPANT_NAME].shape
      ),
      credentialTitle: Boolean(
        elementById[CRED_SLIDE_TEXT_IDS.WEBINAR_TITLE] &&
          elementById[CRED_SLIDE_TEXT_IDS.WEBINAR_TITLE].shape
      ),
      certificateId: Boolean(
        elementById[CRED_SLIDE_TEXT_IDS.CERTIFICATE_ID] &&
          elementById[CRED_SLIDE_TEXT_IDS.CERTIFICATE_ID].shape
      ),
      issueDate: Boolean(
        elementById[CRED_SLIDE_TEXT_IDS.ISSUE_DATE] &&
          elementById[CRED_SLIDE_TEXT_IDS.ISSUE_DATE].shape
      ),
      dateText: Boolean(
        elementById[CRED_SLIDE_TEXT_IDS.DATE] && elementById[CRED_SLIDE_TEXT_IDS.DATE].shape
      ),
      qrObjectId: qrPlacement && qrPlacement.ok ? qrPlacement.objectId : null,
    },
    optionalDateShapePresent: Boolean(
      elementById[CRED_SLIDE_TEXT_IDS.DATE] && elementById[CRED_SLIDE_TEXT_IDS.DATE].shape
    ),
    optionalAttendanceShapePresent: Boolean(
      elementById[CRED_SLIDE_TEXT_IDS.ATTENDANCE] &&
        elementById[CRED_SLIDE_TEXT_IDS.ATTENDANCE].shape
    ),
    staticWebinarTextLeaks: staticWebinarTextLeaks,
    qrPlacement: qrPlacement,
  };
}

/**
 * Searches Google Drive for previously generated neutral template copies without creating duplicates.
 */
function credFindExistingNeutralCopies_(masterId, approvedId) {
  var candidateNames = [
    CRED_NEUTRAL_COPY_NAME,
    'EI House Universal Credential  Approved Neutral Template',
    'EI House Universal Credential — Approved Neutral Template',
  ];
  var seen = {};
  var found = [];
  for (var i = 0; i < candidateNames.length; i++) {
    var iter = DriveApp.getFilesByName(candidateNames[i]);
    while (iter.hasNext()) {
      var f = iter.next();
      var id = f.getId();
      if (!id || seen[id] || id === masterId || id === approvedId) continue;
      if (f.isTrashed && f.isTrashed()) continue;
      seen[id] = true;
      found.push({
        id: id,
        name: f.getName(),
        url: 'https://docs.google.com/presentation/d/' + id + '/edit',
      });
    }
  }
  return found;
}

/**
 * Owner-only manual helper to safely create a NEW category-neutral Google Slides copy
 * from the approved WEBINAR template (`1wNYGX7iXWaovQTarK_kwkbO8OJBDZrCMLf69O-MEFxM`).
 *
 * Safety & Idempotency:
 * - Never opens or modifies original master (`1EeSEfxPUnXan0rrcBUX9nyzPRbozFLvr0k5tVn6g1sw`)
 *   or approved WEBINAR template (`1wNYGX7iXWaovQTarK_kwkbO8OJBDZrCMLf69O-MEFxM`).
 * - Idempotent: if an existing generated copy or configured `EIH_NEUTRAL_TEMPLATE_ID` already exists,
 *   returns it without creating a duplicate unless `{ forceCreateNewCopy: true }` is explicitly passed.
 * - Never sets `EIH_NEUTRAL_TEMPLATE_ID` automatically; owner reviews and runs
 *   `validateAndConfigureNeutralTemplate(newTemplateId)` explicitly after verification.
 */
function createNeutralTemplateCopyFromApproved(options) {
  var approvedId = credGetApprovedTemplateId_();
  if (!approvedId || approvedId === CRED_MASTER_TEMPLATE_ID) {
    throw new Error('Safety violation: Refusing to copy from original master template.');
  }

  var props = PropertiesService.getScriptProperties();
  var configuredNeutralId = String(props.getProperty('EIH_NEUTRAL_TEMPLATE_ID') || '').trim();
  if (
    configuredNeutralId &&
    configuredNeutralId !== CRED_MASTER_TEMPLATE_ID &&
    configuredNeutralId !== approvedId &&
    !(options && options.forceCreateNewCopy === true)
  ) {
    try {
      var existingConfiguredFile = DriveApp.getFileById(configuredNeutralId);
      if (!existingConfiguredFile.isTrashed || !existingConfiguredFile.isTrashed()) {
        var existingPres = Slides.Presentations.get(configuredNeutralId);
        var existingSlide = existingPres.slides && existingPres.slides[0];
        var existingValidation = existingSlide ? credValidateTemplateSlide_(existingSlide, true) : null;
        return {
          created: false,
          alreadyExists: true,
          alreadyConfigured: true,
          requiresExplicitDecision: true,
          templateId: configuredNeutralId,
          url: 'https://docs.google.com/presentation/d/' + configuredNeutralId + '/edit',
          validation: existingValidation,
          message:
            'EIH_NEUTRAL_TEMPLATE_ID is already configured. Pass { forceCreateNewCopy: true } only if you explicitly decide to generate an additional copy.',
        };
      }
    } catch (_ignoredConfigured) {
      // Proceed to check Drive by name if configured ID is no longer accessible
    }
  }

  var existingCopies = credFindExistingNeutralCopies_(CRED_MASTER_TEMPLATE_ID, approvedId);
  if (existingCopies.length > 0 && !(options && options.forceCreateNewCopy === true)) {
    var firstExisting = existingCopies[0];
    var inspectExisting = null;
    try {
      var exPres = Slides.Presentations.get(firstExisting.id);
      var exSlide = exPres.slides && exPres.slides[0];
      inspectExisting = exSlide ? credValidateTemplateSlide_(exSlide, true) : null;
    } catch (_exErr) {
      inspectExisting = null;
    }
    Logger.log(
      'NEUTRAL COPY ALREADY EXISTS | id=' +
        firstExisting.id +
        ' | validationReady=' +
        Boolean(inspectExisting && inspectExisting.ready)
    );
    return {
      created: false,
      alreadyExists: true,
      alreadyConfigured: false,
      requiresExplicitDecision: true,
      templateId: firstExisting.id,
      url: firstExisting.url,
      existingCopies: existingCopies,
      validation: inspectExisting,
      message:
        'A previously generated neutral template copy already exists. Review it and run validateAndConfigureNeutralTemplate("' +
        firstExisting.id +
        '"), or pass { forceCreateNewCopy: true } to explicitly create another copy.',
    };
  }

  var copiedFile = DriveApp.getFileById(approvedId).makeCopy(CRED_NEUTRAL_COPY_NAME);
  var newId = copiedFile.getId();
  var presentation = Slides.Presentations.get(newId);
  var slides = presentation.slides || [];
  if (!slides.length) {
    throw new Error('Copied neutral template has no slides: ' + newId);
  }
  var firstSlide = slides[0];
  var preQr = credResolveQrPlacement_(firstSlide, false);
  var protectedDynamicIds = {};
  protectedDynamicIds[CRED_SLIDE_TEXT_IDS.PARTICIPANT_NAME] = true;
  protectedDynamicIds[CRED_SLIDE_TEXT_IDS.WEBINAR_TITLE] = true;
  protectedDynamicIds[CRED_SLIDE_TEXT_IDS.CERTIFICATE_ID] = true;
  protectedDynamicIds[CRED_SLIDE_TEXT_IDS.ISSUE_DATE] = true;
  protectedDynamicIds[CRED_SLIDE_TEXT_IDS.DATE] = true;
  if (preQr && preQr.ok && preQr.objectId) {
    protectedDynamicIds[preQr.objectId] = true;
  }
  var configuredQrId = String(props.getProperty('EIH_QR_OBJECT_ID') || '').trim();
  if (configuredQrId) {
    protectedDynamicIds[configuredQrId] = true;
  }

  var allElements = credFlattenPageElements_(firstSlide.pageElements || []);
  var requests = [];
  var modificationsApplied = [];

  for (var i = 0; i < allElements.length; i++) {
    var el = allElements[i];
    if (!el || !el.objectId) continue;

    // Safely remove optional WEBINAR attendance value box (p1_i26)
    if (el.objectId === CRED_SLIDE_TEXT_IDS.ATTENDANCE) {
      if (el.shape && credExtractElementText_(el).length > 0) {
        requests.push({
          deleteText: { objectId: el.objectId, textRange: { type: 'ALL' } },
        });
      }
      requests.push({
        deleteObject: { objectId: el.objectId },
      });
      modificationsApplied.push({
        objectId: el.objectId,
        action: 'REMOVED_ATTENDANCE_BOX',
      });
      continue;
    }

    // Strictly preserve all required dynamic shapes & QR image untouched
    if (protectedDynamicIds[el.objectId] || !el.shape) {
      continue;
    }

    var rawText = credExtractElementText_(el).trim();
    if (!rawText) continue;

    if (/VERIFIED\s+ATTENDANCE/i.test(rawText) && rawText.length <= 60) {
      requests.push({
        deleteObject: { objectId: el.objectId },
      });
      modificationsApplied.push({
        objectId: el.objectId,
        action: 'REMOVED_VERIFIED_ATTENDANCE_LABEL',
        previousText: rawText,
      });
      continue;
    }

    var replacementText = null;
    if (/technical webinar|attendance is calculated|not a degree qualification/i.test(rawText)) {
      replacementText = CRED_NEUTRAL_FOOTER_TEXT;
    } else if (/^\s*WEBINAR\s+DATE\s*:?\s*$/i.test(rawText)) {
      replacementText = 'DATE';
    } else if (/^\s*WEBINAR\s*$/i.test(rawText)) {
      replacementText = 'CERTIFICATE';
    } else if (/\bWEBINAR\b/i.test(rawText)) {
      replacementText = rawText
        .replace(/\bWEBINAR\s+DATE\b/gi, 'DATE')
        .replace(/\bWEBINARS?\b/gi, 'PROGRAM')
        .trim();
    }

    if (replacementText !== null) {
      requests.push({
        deleteText: { objectId: el.objectId, textRange: { type: 'ALL' } },
      });
      if (replacementText.length > 0) {
        requests.push({
          insertText: {
            objectId: el.objectId,
            insertionIndex: 0,
            text: replacementText,
          },
        });
      }
      modificationsApplied.push({
        objectId: el.objectId,
        action: 'REPLACED_STATIC_TEXT',
        previousText: rawText.slice(0, 120),
        newText: replacementText,
      });
    }
  }

  var batchError = null;
  if (requests.length > 0) {
    try {
      Slides.Presentations.batchUpdate({ requests: requests }, newId);
    } catch (err) {
      batchError = String(err && err.message ? err.message : err);
    }
  }

  var updatedPresentation = Slides.Presentations.get(newId);
  var updatedSlide = updatedPresentation.slides && updatedPresentation.slides[0];
  var validation = updatedSlide ? credValidateTemplateSlide_(updatedSlide, true) : null;

  var result = {
    created: true,
    configured: false,
    templateId: newId,
    name: CRED_NEUTRAL_COPY_NAME,
    url: 'https://docs.google.com/presentation/d/' + newId + '/edit',
    modificationsApplied: modificationsApplied,
    preservedObjectIds: validation ? validation.preservedObjectIds : null,
    validation: validation,
    batchError: batchError,
    nextStep:
      validation && validation.ready && !batchError
        ? 'Review the slide visually at the URL above. Once approved, run validateAndConfigureNeutralTemplate("' +
          newId +
          '") to save EIH_NEUTRAL_TEMPLATE_ID.'
        : 'Manual Slides review needed before running validateAndConfigureNeutralTemplate("' +
          newId +
          '"). Script Properties were NOT modified.',
  };

  Logger.log(JSON.stringify(result));
  return result;
}

/**
 * Owner-only helper to validate a neutral Slides copy and configure `EIH_NEUTRAL_TEMPLATE_ID`
 * (and `EIH_NEUTRAL_QR_OBJECT_ID` only if its QR objectId differs from `EIH_QR_OBJECT_ID`).
 * Fails closed without saving any Script Property if any validation check fails.
 * Never modifies `EIH_APPROVED_TEMPLATE_ID`, `EIH_QR_OBJECT_ID`, `EIH_CERT_VERIFY_SECRET`,
 * `EIH_LEGACY_ELIGIBILITY_VERIFIED`, or `Settings`.
 */
function validateAndConfigureNeutralTemplate(templateId) {
  var id = String(templateId || '').trim();
  var approvedId = credGetApprovedTemplateId_();

  if (!id) {
    var existingCopies = credFindExistingNeutralCopies_(CRED_MASTER_TEMPLATE_ID, approvedId);
    if (existingCopies.length === 1) {
      id = existingCopies[0].id;
    } else {
      return {
        configured: false,
        valid: false,
        code: existingCopies.length === 0 ? 'NEUTRAL_COPY_NOT_FOUND' : 'AMBIGUOUS_NEUTRAL_COPIES',
        templateId: null,
        existingCopies: existingCopies,
        message:
          existingCopies.length === 0
            ? 'No generated neutral template copy found. Run createNeutralTemplateCopyFromApproved() first or pass templateId explicitly.'
            : 'Multiple neutral template copies found (' +
              existingCopies.length +
              '). Pass the desired templateId explicitly to validateAndConfigureNeutralTemplate(templateId).',
      };
    }
  }

  if (
    !id ||
    !credIsValidDriveTemplateId_(id) ||
    id === CRED_MASTER_TEMPLATE_ID ||
    id === CRED_APPROVED_TEMPLATE_ID ||
    id === approvedId
  ) {
    return {
      configured: false,
      valid: false,
      code: 'UNAUTHORIZED_TEMPLATE_ID',
      templateId: id || null,
      message:
        'Invalid templateId or refuses to overwrite master / approved WEBINAR template. Script Properties NOT modified.',
    };
  }

  var fileMeta = DriveApp.getFileById(id);
  if (fileMeta.isTrashed && fileMeta.isTrashed()) {
    return {
      configured: false,
      valid: false,
      code: 'TEMPLATE_TRASHED',
      templateId: id,
      message: 'Target Slides file is trashed. Script Properties NOT modified.',
    };
  }

  var presentation = Slides.Presentations.get(id);
  var slides = presentation.slides || [];
  if (!slides.length) {
    return {
      configured: false,
      valid: false,
      code: 'TEMPLATE_EMPTY',
      templateId: id,
      message: 'Target Slides presentation has no slides. Script Properties NOT modified.',
    };
  }

  var validation = credValidateTemplateSlide_(slides[0], true);
  if (
    !validation.ready ||
    validation.missingRequiredShapeIds.length > 0 ||
    validation.staticWebinarTextLeaks.length > 0 ||
    !validation.qrPlacement ||
    !validation.qrPlacement.ok ||
    !validation.qrPlacement.objectId
  ) {
    return {
      configured: false,
      valid: false,
      code: 'TEMPLATE_VALIDATION_FAILED',
      templateId: id,
      validation: validation,
      message:
        'Neutral template failed validation (missing required shapes, static WEBINAR text leak, or QR placement issue). EIH_NEUTRAL_TEMPLATE_ID was NOT modified.',
    };
  }

  var props = PropertiesService.getScriptProperties();
  props.setProperty('EIH_NEUTRAL_TEMPLATE_ID', id);
  var configuredProperties = ['EIH_NEUTRAL_TEMPLATE_ID'];

  var existingQrId = String(props.getProperty('EIH_QR_OBJECT_ID') || '').trim();
  var neutralQrId = String(validation.qrPlacement.objectId || '').trim();
  if (neutralQrId && neutralQrId !== existingQrId) {
    props.setProperty('EIH_NEUTRAL_QR_OBJECT_ID', neutralQrId);
    configuredProperties.push('EIH_NEUTRAL_QR_OBJECT_ID');
  }

  var response = {
    configured: true,
    valid: true,
    templateId: id,
    url: 'https://docs.google.com/presentation/d/' + id + '/edit',
    configuredProperties: configuredProperties,
    validation: validation,
  };
  Logger.log(JSON.stringify(response));
  return response;
}

/**
 * Inspects the configured category-neutral template copy (EIH_NEUTRAL_TEMPLATE_ID) via Slides API.
 * Read-only diagnostic helper for administrators; validates it is distinct from master and WEBINAR copies,
 * verifies required dynamic shapes, checks for leftover static WEBINAR artwork, and verifies QR placement.
 */
function inspectNeutralTemplateElements() {
  var neutralId = String(
    PropertiesService.getScriptProperties().getProperty('EIH_NEUTRAL_TEMPLATE_ID') || ''
  ).trim();
  if (!neutralId) {
    throw new Error('EIH_NEUTRAL_TEMPLATE_ID is not configured in Script Properties.');
  }
  if (
    !credIsValidDriveTemplateId_(neutralId) ||
    neutralId === CRED_MASTER_TEMPLATE_ID ||
    neutralId === CRED_APPROVED_TEMPLATE_ID ||
    neutralId === credGetApprovedTemplateId_()
  ) {
    throw new Error('EIH_NEUTRAL_TEMPLATE_ID is invalid or points to master/WEBINAR template.');
  }
  var presentation = Slides.Presentations.get(neutralId);
  var slides = presentation.slides || [];
  if (!slides.length) {
    throw new Error('Neutral template presentation has no slides.');
  }
  var inspection = inspectTemplateElements_(neutralId);
  inspection.validation = credValidateTemplateSlide_(slides[0], true);
  return inspection;
}

/**
 * Main authenticated POST router.
 */
function credHandleDoPost_(e) {
  try {
    var rawBody = e && e.postData && e.postData.contents ? String(e.postData.contents) : '';
    if (!rawBody) {
      return credJsonResponse_({ success: false, status: 'ERROR', message: 'Empty request body.' });
    }

    var payload = JSON.parse(rawBody);
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return credJsonResponse_({ success: false, status: 'ERROR', message: 'Invalid JSON payload.' });
    }

    if (!credVerifyServerSecret_(payload.token)) {
      return credJsonResponse_({
        success: false,
        status: 'UNAUTHORIZED',
        message: 'Unauthorized server request.',
      });
    }

    var action = String(payload.action || '').trim();
    switch (action) {
      case 'verify':
        return credJsonResponse_(credActionVerify_(payload));
      case 'getEligible':
        return credJsonResponse_(credActionGetEligible_(payload));
      case 'listCredentials':
        return credJsonResponse_(credActionListCredentials_(payload));
      case 'reserveCredential':
        return credJsonResponse_(credActionReserveCredential_(payload));
      case 'renderPdf':
        return credJsonResponse_(credActionRenderPdf_(payload));
      case 'checkCredentialStatus':
        return credJsonResponse_(credActionCheckCredentialStatus_(payload));
      case 'markDeliveryStatus':
        return credJsonResponse_(credActionMarkDeliveryStatus_(payload));
      case 'revokeCredential':
        return credJsonResponse_(credActionRevokeCredential_(payload));
      case 'inspectOwnerReadiness':
        return credJsonResponse_(credActionInspectOwnerReadiness_());
      default:
        return credJsonResponse_({
          success: false,
          status: 'ERROR',
          message: 'Unsupported action.',
        });
    }
  } catch (err) {
    return credJsonResponse_({
      success: false,
      status: 'ERROR',
      message: err && err.message ? String(err.message).slice(0, 180) : 'Internal credential backend error.',
    });
  }
}

/**
 * Action 1: `verify`
 * Strictly requires `credentialTokenHash` (64-char SHA-256 hex). Rejects ID-only requests.
 * Returns only the public allowlist; scrubs INVALID fields and never returns revocationReason.
 */
function credActionVerify_(payload) {
  var tokenHash = String(payload.credentialTokenHash || '').trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(tokenHash)) {
    return credBuildInvalidVerifyResponse_(true);
  }

  var requestedCertId = payload.certificateId
    ? String(payload.certificateId).trim().toUpperCase()
    : '';

  var ss = credOpenSpreadsheet_();
  var regSheet = ss.getSheetByName(CRED_REGISTRY_TAB);
  if (!regSheet) {
    return credBuildInvalidVerifyResponse_(true);
  }

  var rowObj = credFindRowByColumn_(regSheet, 'tokenHash', tokenHash);
  if (!rowObj) {
    return credBuildInvalidVerifyResponse_(true);
  }

  var certId = String(rowObj.data.certificateId || '').trim().toUpperCase();
  if (requestedCertId && certId !== requestedCertId) {
    return credBuildInvalidVerifyResponse_(true);
  }

  var rawStatus = String(rowObj.data.status || '').trim().toUpperCase();
  var category = credNormalizeCategory_(rowObj.data.category, certId);
  var title = String(rowObj.data.credentialTitle || '').trim() || null;

  if (rawStatus === 'REVOKED') {
    return {
      success: true,
      valid: false,
      status: 'REVOKED',
      certificateId: certId || null,
      category: category,
      credentialTitle: title,
      webinarTitle: category === 'WEBINAR' ? title : null,
      participantName: String(rowObj.data.participantName || '').trim() || null,
      issueDate: credFormatIssueDateCell_(rowObj.data.issueDate) || null,
      issuerName: String(rowObj.data.issuerName || '').trim() || CRED_DEFAULT_ISSUER,
    };
  }

  if (rawStatus !== 'VALID') {
    return credBuildInvalidVerifyResponse_(true);
  }

  return {
    success: true,
    valid: true,
    status: 'VALID',
    certificateId: certId || null,
    category: category,
    credentialTitle: title,
    webinarTitle: category === 'WEBINAR' ? title : null,
    participantName: String(rowObj.data.participantName || '').trim() || null,
    issueDate: credFormatIssueDateCell_(rowObj.data.issueDate) || null,
    issuerName: String(rowObj.data.issuerName || '').trim() || CRED_DEFAULT_ISSUER,
  };
}

/**
 * Action 2: `getEligible`
 * Aligned with the verified legacy EI House Google Sheets schema:
 * - Settings (A:B): Webinar Name, Webinar Date, Duration, Attendance Minimum Percentage,
 *   Certificate System Status, Time Zone
 * - Registrations: Registration ID, Email Address, Full Name, Registration Status (12-col sheet)
 * - Attendance: Registration ID, Email Address, Full Name, Attendance Status, Join Time,
 *   Leave Time, Duration (Minutes), Certificate Eligibility, Verified By, Remarks
 * - Certificates: 11-column schema preserved untouched
 *
 * Fails closed (`ELIGIBILITY_SCHEMA_NOT_VERIFIED`) unless Script Property
 * `EIH_LEGACY_ELIGIBILITY_VERIFIED` is explicitly set to `'true'` by the owner after verifying
 * live spreadsheet headers. Never sets `EIH_LEGACY_ELIGIBILITY_VERIFIED` in code.
 * Non-webinar credential categories remain independent of legacy webinar attendance rules.
 */
function credFindMissingHeaders_(sheet, requiredHeaders) {
  if (!sheet || sheet.getLastRow() < 1 || sheet.getLastColumn() < 1) {
    return requiredHeaders.slice();
  }
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var headerSet = {};
  for (var i = 0; i < headers.length; i++) {
    var key = String(headers[i] || '').trim();
    if (key) headerSet[key] = true;
  }
  var missing = [];
  for (var j = 0; j < requiredHeaders.length; j++) {
    if (!headerSet[requiredHeaders[j]]) {
      missing.push(requiredHeaders[j]);
    }
  }
  return missing;
}

function credActionGetEligible_(payload) {
  var ss = credOpenSpreadsheet_();
  var settingsMap = credReadSettingsMap_(ss);
  var systemStatus = String(settingsMap['Certificate System Status'] || 'DISABLED')
    .trim()
    .toUpperCase();
  var approvedTemplateConfigured = credGetApprovedTemplateId_() !== CRED_MASTER_TEMPLATE_ID;
  var allowDisabledPreview = Boolean(payload && payload.includeDisabledPreview === true);
  var legacySchemaVerified =
    String(
      PropertiesService.getScriptProperties().getProperty('EIH_LEGACY_ELIGIBILITY_VERIFIED') || ''
    )
      .trim()
      .toLowerCase() === 'true';

  if (!legacySchemaVerified && allowDisabledPreview) {
    var regCheckSheet = ss.getSheetByName(CRED_REGISTRATIONS_TAB);
    var attCheckSheet = ss.getSheetByName(CRED_ATTENDANCE_TAB);
    var missingReg = credFindMissingHeaders_(regCheckSheet, [
      'Registration ID',
      'Email Address',
      'Full Name',
      'Registration Status',
    ]);
    var missingAtt = credFindMissingHeaders_(attCheckSheet, [
      'Registration ID',
      'Email Address',
      'Full Name',
      'Attendance Status',
      'Duration (Minutes)',
      'Certificate Eligibility',
      'Verified By',
    ]);
    if (missingReg.length === 0 && missingAtt.length === 0) {
      legacySchemaVerified = true;
    } else {
      return {
        success: false,
        code: 'ELIGIBILITY_SCHEMA_NOT_VERIFIED',
        systemStatus: systemStatus,
        approvedTemplateConfigured: approvedTemplateConfigured,
        totalScanned: 0,
        eligible: [],
        unverifiedConditions: [
          missingReg.length > 0 ? 'Missing Registrations headers: ' + missingReg.join(', ') : '',
          missingAtt.length > 0 ? 'Missing Attendance headers: ' + missingAtt.join(', ') : '',
        ].filter(Boolean),
        message: 'Live Registrations or Attendance headers do not match required schema.',
      };
    }
  }

  if (!legacySchemaVerified) {
    return {
      success: false,
      code: 'ELIGIBILITY_SCHEMA_NOT_VERIFIED',
      systemStatus: systemStatus,
      approvedTemplateConfigured: approvedTemplateConfigured,
      totalScanned: 0,
      eligible: [],
      unverifiedConditions: [
        'Owner must confirm live spreadsheet Settings, Registrations, and Attendance headers match legacy schema before setting EIH_LEGACY_ELIGIBILITY_VERIFIED=true',
      ],
      message:
        'Legacy webinar eligibility gate is fail-closed until the owner verifies live spreadsheet headers and explicitly sets EIH_LEGACY_ELIGIBILITY_VERIFIED=true.',
    };
  }

  var webinarName = String(settingsMap['Webinar Name'] || '').trim();
  var timeZone = String(settingsMap['Time Zone'] || 'Asia/Kolkata').trim() || 'Asia/Kolkata';
  var referenceNow = payload && payload._referenceNow ? new Date(payload._referenceNow) : new Date();
  var webinarDateStr = credNormalizeWebinarDateStr_(settingsMap['Webinar Date'], timeZone);
  var webinarFinished = credIsWebinarFinished_(settingsMap['Webinar Date'], timeZone, referenceNow);
  if (!webinarFinished && allowDisabledPreview && typeof parseWebinarEndTimestamp_ === 'function') {
    var endWindow = parseWebinarEndTimestamp_(settingsMap);
    if (
      endWindow &&
      endWindow.ok &&
      !isNaN(referenceNow.getTime()) &&
      referenceNow.getTime() >= endWindow.endMs
    ) {
      webinarFinished = true;
    }
  }
  var systemGatePassed = systemStatus === 'ENABLED' || allowDisabledPreview;
  var webinarDurationMinutes = credParseStrictPositiveNumber_(settingsMap['Duration']);
  var minPctResult = credParseAttendanceMinPercentage_(
    settingsMap['Attendance Minimum Percentage']
  );

  // Conditions 1, 2, 9, 10: fail closed if system DISABLED (unless Universal Admin preview),
  // webinar not finished, Webinar Name missing, Settings Duration invalid, or min percentage invalid.
  if (
    !systemGatePassed ||
    !webinarFinished ||
    !webinarName ||
    isNaN(webinarDurationMinutes) ||
    !minPctResult.valid
  ) {
    return {
      success: true,
      systemStatus: systemStatus,
      webinarFinished: webinarFinished,
      approvedTemplateConfigured: approvedTemplateConfigured,
      eligible: [],
      totalScanned: 0,
    };
  }

  var minPercentage = minPctResult.value;
  var regSheet = ss.getSheetByName(CRED_REGISTRATIONS_TAB);
  var attSheet = ss.getSheetByName(CRED_ATTENDANCE_TAB);
  var certSheet = ss.getSheetByName(CRED_LEGACY_CERT_TAB);
  var credRegistrySheet = ss.getSheetByName(CRED_REGISTRY_TAB);

  if (!regSheet || regSheet.getLastRow() <= 1 || !attSheet || attSheet.getLastRow() <= 1) {
    return {
      success: true,
      systemStatus: systemStatus,
      webinarFinished: webinarFinished,
      approvedTemplateConfigured: approvedTemplateConfigured,
      eligible: [],
      totalScanned: 0,
    };
  }

  // Index existing issued Registration IDs in legacy Certificates (Condition 12)
  var issuedLegacyRegIds = {};
  if (certSheet && certSheet.getLastRow() > 1) {
    var certRows = credReadAllObjects_(certSheet);
    for (var j = 0; j < certRows.length; j++) {
      var c = certRows[j].data;
      var cRegId = credNormalizeRegistrationId_(c['Registration ID']);
      var cCertId = String(c['Certificate ID'] || '').trim();
      var cStatus = String(c['Certificate Status'] || '').trim().toUpperCase();
      if (
        cRegId &&
        (cCertId.length > 0 || cStatus === 'ISSUED' || cStatus === 'VALID' || cStatus === 'GENERATED')
      ) {
        issuedLegacyRegIds[cRegId] = cCertId || cStatus || 'ISSUED';
      }
    }
  }

  // Index CredentialRegistry by sourceKeyHash so already-SENT/REVOKED rows are also excluded
  var registryBySourceKey = {};
  if (credRegistrySheet && credRegistrySheet.getLastRow() > 1) {
    var regEntries = credReadAllObjects_(credRegistrySheet);
    for (var k = 0; k < regEntries.length; k++) {
      var entry = regEntries[k].data;
      var sk = String(entry.sourceKeyHash || '').trim().toLowerCase();
      if (sk) {
        registryBySourceKey[sk] = {
          certificateId: String(entry.certificateId || ''),
          status: String(entry.status || '').trim().toUpperCase(),
          deliveryState: String(entry.deliveryState || '').trim().toUpperCase(),
        };
      }
    }
  }

  // Index Attendance rows strictly by normalized Registration ID (Condition 4 requires count === 1)
  var attRows = credReadAllObjects_(attSheet);
  var attendanceByRegId = {};
  for (var a = 0; a < attRows.length; a++) {
    var attData = attRows[a].data;
    var attRegId = credNormalizeRegistrationId_(attData['Registration ID']);
    if (!attRegId) continue;
    if (!attendanceByRegId[attRegId]) {
      attendanceByRegId[attRegId] = [];
    }
    attendanceByRegId[attRegId].push(attData);
  }

  // Read Registrations and count occurrences of each normalized Registration ID
  var regRows = credReadAllObjects_(regSheet);
  var regCountById = {};
  for (var r = 0; r < regRows.length; r++) {
    var countRegId = credNormalizeRegistrationId_(regRows[r].data['Registration ID']);
    if (countRegId) {
      regCountById[countRegId] = (regCountById[countRegId] || 0) + 1;
    }
  }

  var eventSlug = webinarName
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  var eventId = 'WEBINAR-' + webinarDateStr + (eventSlug ? '-' + eventSlug : '');
  var issueDate = Utilities.formatDate(referenceNow, timeZone, 'yyyy-MM-dd');

  var eligible = [];
  var totalScanned = regRows.length;

  for (var m = 0; m < regRows.length; m++) {
    var reg = regRows[m].data;
    var regIdDisplay = String(reg['Registration ID'] || '').trim();
    var regIdKey = credNormalizeRegistrationId_(regIdDisplay);
    if (!regIdKey || regCountById[regIdKey] !== 1) continue;

    // Condition 12: Exclude existing issued Registration IDs
    if (issuedLegacyRegIds[regIdKey]) continue;

    // Condition 3: Registration Status must be REGISTERED
    var regStatus = String(reg['Registration Status'] || '').trim().toUpperCase();
    if (regStatus !== 'REGISTERED') continue;

    // Condition 11: Participant Full Name and Email Address must be present
    var participantName = String(reg['Full Name'] || '').trim();
    var email = String(reg['Email Address'] || '').trim().toLowerCase();
    if (!participantName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) continue;

    // Condition 4: Exactly one Attendance row must exist for this Registration ID
    var matchingAttendance = attendanceByRegId[regIdKey] || [];
    if (matchingAttendance.length !== 1) continue;

    var att = matchingAttendance[0];

    // Safety guard: Never allow TEST registrations or test attendance rows to receive real certificates
    if (credIsTestWebinarCandidate_(regIdDisplay, participantName, email, att)) {
      continue;
    }

    // Condition 5: Attendance Status must be PRESENT
    var attendanceStatus = String(att['Attendance Status'] || '').trim().toUpperCase();
    if (attendanceStatus !== 'PRESENT') continue;

    // Condition 6: Certificate Eligibility must be VERIFIED ATTENDANCE
    var certEligibility = String(att['Certificate Eligibility'] || '').trim().toUpperCase();
    if (certEligibility !== 'VERIFIED ATTENDANCE') continue;

    // Condition 7: Verified By must be non-empty
    var verifiedBy = String(att['Verified By'] || '').trim();
    if (!verifiedBy) continue;

    // Condition 8: Duration (Minutes) must be valid and not exceed scheduled webinar duration
    var attendedMinutes = credParseAttendedMinutes_(att['Duration (Minutes)']);
    if (isNaN(attendedMinutes) || attendedMinutes > webinarDurationMinutes) continue;

    // Conditions 9 & 10: (Duration (Minutes) / Settings Duration) * 100 >= Attendance Minimum Percentage
    var pct = (attendedMinutes / webinarDurationMinutes) * 100;
    if (pct + 1e-9 < minPercentage) continue;

    var sourceKeyHash = credSha256Hex_('WEBINAR:' + eventId + ':' + email);
    var existingReg = registryBySourceKey[sourceKeyHash] || null;
    if (existingReg && (existingReg.deliveryState === 'SENT' || existingReg.status === 'REVOKED')) {
      continue;
    }

    eligible.push({
      registrationId: regIdDisplay,
      eventId: eventId,
      category: 'WEBINAR',
      credentialTitle: webinarName,
      participantName: participantName,
      recipientEmail: email,
      issueDate: issueDate,
      attendancePercent: Math.round(pct * 100) / 100,
      verifiedBy: verifiedBy,
      legacyCertificateId: null,
      registryStatus: existingReg ? existingReg.status : null,
      registryDeliveryState: existingReg ? existingReg.deliveryState : null,
      existingCertificateId: existingReg ? existingReg.certificateId : null,
    });
  }

  return {
    success: true,
    systemStatus: systemStatus,
    webinarFinished: webinarFinished,
    approvedTemplateConfigured: approvedTemplateConfigured,
    totalScanned: totalScanned,
    eligible: eligible,
  };
}

/**
 * Safe admin read-only view of CredentialRegistry statuses.
 * Never returns `tokenHash`, `sourceKeyHash`, or raw tokens.
 */
function credActionListCredentials_(payload) {
  var ss = credOpenSpreadsheet_();
  var regSheet = ss.getSheetByName(CRED_REGISTRY_TAB);
  if (!regSheet || regSheet.getLastRow() <= 1) {
    return {
      success: true,
      initialized: Boolean(regSheet),
      credentials: [],
    };
  }

  var maxItems = Math.min(Math.max(Number(payload.limit) || 100, 1), 250);
  var rows = credReadAllObjects_(regSheet);
  var credentials = [];

  for (var i = rows.length - 1; i >= 0 && credentials.length < maxItems; i--) {
    var d = rows[i].data;
    credentials.push({
      certificateId: String(d.certificateId || ''),
      category: String(d.category || 'OTHER'),
      credentialTitle: String(d.credentialTitle || ''),
      participantName: String(d.participantName || ''),
      issueDate: credFormatIssueDateCell_(d.issueDate),
      status: String(d.status || ''),
      deliveryState: String(d.deliveryState || ''),
      issuerName: String(d.issuerName || CRED_DEFAULT_ISSUER),
      createdAt: credFormatIsoTimestampCell_(d.createdAt),
      updatedAt: credFormatIsoTimestampCell_(d.updatedAt),
      revokedAt: credFormatIsoTimestampCell_(d.revokedAt),
    });
  }

  return {
    success: true,
    initialized: true,
    credentials: credentials,
  };
}

/**
 * Action 3: `reserveCredential`
 * Atomic idempotent reservation under ScriptLock.
 * Outcomes: CREATED | ROTATED_FOR_RETRY | ALREADY_SENT | COLLISION_RETRY | ABORTED_REVOKED
 */
function credActionReserveCredential_(payload) {
  var sourceKeyHash = String(payload.sourceKeyHash || '').trim().toLowerCase();
  var tokenHash = String(payload.tokenHash || '').trim().toLowerCase();
  var certificateId = String(payload.certificateId || '').trim().toUpperCase();
  var category = String(payload.category || '').trim().toUpperCase();
  var credentialTitle = String(payload.credentialTitle || '').trim();
  var participantName = String(payload.participantName || '').trim();
  var issueDate = String(payload.issueDate || '').trim();
  var issuerName = String(payload.issuerName || CRED_DEFAULT_ISSUER).trim();
  var forceRotate = Boolean(payload.forceRotate);
  var expectedCertId = payload.expectedCertificateId
    ? String(payload.expectedCertificateId).trim().toUpperCase()
    : '';

  if (!/^[a-f0-9]{64}$/.test(sourceKeyHash) || !/^[a-f0-9]{64}$/.test(tokenHash)) {
    return { success: false, status: 'ERROR', message: 'Invalid sourceKeyHash or tokenHash.' };
  }
  if (!/^EIH-CRED-\d{4}-[A-Z0-9]{6}$/.test(certificateId)) {
    return { success: false, status: 'ERROR', message: 'Invalid Universal Credential ID format.' };
  }
  if (CRED_CATEGORIES.indexOf(category) === -1) {
    return { success: false, status: 'ERROR', message: 'Unsupported credential category.' };
  }
  if (!credentialTitle || !participantName || !/^\d{4}-\d{2}-\d{2}$/.test(issueDate)) {
    return { success: false, status: 'ERROR', message: 'Missing required credential metadata.' };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(CRED_LOCK_TIMEOUT_MS);
  try {
    var ss = credOpenSpreadsheet_();
    var regSheet = ss.getSheetByName(CRED_REGISTRY_TAB);
    if (!regSheet) {
      return {
        success: false,
        status: 'ERROR',
        message: 'CredentialRegistry tab not initialized. Run initCredentialPlatform() first.',
      };
    }

    var nowIso = new Date().toISOString();
    var existing = credFindRowByColumn_(regSheet, 'sourceKeyHash', sourceKeyHash);

    if (expectedCertId && (!existing || String(existing.data.certificateId || '').trim().toUpperCase() !== expectedCertId)) {
      credAppendAuditLog_(ss, expectedCertId, 'RESERVE_RECOVERY', 'NODE_ISSUER', 'SOURCE_MISMATCH', 'SOURCE_MISMATCH');
      SpreadsheetApp.flush();
      return {
        success: false,
        code: 'SOURCE_MISMATCH',
        message: 'Supplied event ID and recipient email do not match the target Credential ID.',
      };
    }

    if (existing) {
      var existingCertId = String(existing.data.certificateId || '').trim().toUpperCase();
      var existingStatus = String(existing.data.status || 'VALID').trim().toUpperCase();
      var existingDelivery = String(existing.data.deliveryState || '').trim().toUpperCase();

      if (existingStatus === 'REVOKED') {
        credAppendAuditLog_(ss, existingCertId, 'RESERVE', 'NODE_ISSUER', 'ABORTED_REVOKED', 'REVOKED');
        SpreadsheetApp.flush();
        return {
          success: true,
          outcome: 'ABORTED_REVOKED',
          certificateId: existingCertId,
          status: 'REVOKED',
        };
      }

      if (existingDelivery === 'SENT' && !forceRotate) {
        credAppendAuditLog_(ss, existingCertId, 'RESERVE', 'NODE_ISSUER', 'ALREADY_SENT', '');
        SpreadsheetApp.flush();
        return {
          success: true,
          outcome: 'ALREADY_SENT',
          certificateId: existingCertId,
          status: existingStatus,
        };
      }

      // Rotate tokenHash on existing row while retaining certificateId and sourceKeyHash
      credUpdateRowColumns_(regSheet, existing.rowIndex, {
        tokenHash: tokenHash,
        category: category,
        credentialTitle: credentialTitle,
        participantName: participantName,
        issueDate: issueDate,
        issuerName: issuerName,
        deliveryState: 'RESERVED',
        updatedAt: nowIso,
      });

      credAppendAuditLog_(ss, existingCertId, 'TOKEN_ROTATED', 'NODE_ISSUER', 'ROTATED_FOR_RETRY', '');
      SpreadsheetApp.flush();
      return {
        success: true,
        outcome: 'ROTATED_FOR_RETRY',
        certificateId: existingCertId,
        status: existingStatus,
      };
    }

    // Enforce global ID uniqueness across CredentialRegistry and legacy Certificates
    if (credCertificateIdExists_(ss, regSheet, certificateId)) {
      credAppendAuditLog_(ss, certificateId, 'RESERVE', 'NODE_ISSUER', 'COLLISION_RETRY', 'ID_COLLISION');
      SpreadsheetApp.flush();
      return {
        success: true,
        outcome: 'COLLISION_RETRY',
      };
    }

    credAppendObjectRow_(regSheet, CRED_REGISTRY_HEADERS, {
      certificateId: certificateId,
      tokenHash: tokenHash,
      sourceKeyHash: sourceKeyHash,
      category: category,
      credentialTitle: credentialTitle,
      participantName: participantName,
      issueDate: issueDate,
      status: 'VALID',
      deliveryState: 'RESERVED',
      issuerName: issuerName,
      createdAt: nowIso,
      updatedAt: nowIso,
      revokedAt: '',
      revocationReason: '',
    });

    credAppendAuditLog_(ss, certificateId, 'RESERVE', 'NODE_ISSUER', 'CREATED', '');
    SpreadsheetApp.flush();
    return {
      success: true,
      outcome: 'CREATED',
      certificateId: certificateId,
      status: 'VALID',
    };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Action 4: `renderPdf`
 * Uses ONLY the approved template copy (never original master).
 * Checks revocation before rendering, inserts high-res unique QR, removes old generic QR,
 * populates approved text fields, exports PDF base64, and always trashes temporary copy.
 */
function credActionRenderPdf_(payload) {
  var certificateId = String(payload.certificateId || '').trim().toUpperCase();
  var qrPngBase64 = String(payload.qrPngBase64 || '').trim();
  var fields = payload.fields && typeof payload.fields === 'object' ? payload.fields : {};

  if (!certificateId || !qrPngBase64) {
    return { success: false, status: 'ERROR', message: 'certificateId and qrPngBase64 are required.' };
  }

  var ss = credOpenSpreadsheet_();
  var regSheet = ss.getSheetByName(CRED_REGISTRY_TAB);
  if (regSheet) {
    var existing = credFindRowByColumn_(regSheet, 'certificateId', certificateId);
    if (existing && String(existing.data.status || '').toUpperCase() === 'REVOKED') {
      return {
        success: false,
        code: 'REVOKED',
        message: 'Credential is revoked; PDF rendering aborted.',
      };
    }
  }

  var categoryUpper = String(fields.category || '').trim().toUpperCase();
  var templateResolution = credResolveRenderTemplate_(categoryUpper, payload.templateKey);
  if (!templateResolution.ok) {
    return {
      success: false,
      code: templateResolution.code,
      message: templateResolution.message,
    };
  }
  var approvedTemplateId = templateResolution.templateId;
  if (approvedTemplateId === CRED_MASTER_TEMPLATE_ID) {
    throw new Error('Safety violation: Refusing to operate on original Slides master template.');
  }

  var tempCopyFile = DriveApp.getFileById(approvedTemplateId).makeCopy(
    'TEMP_EIH_CRED_' + certificateId + '_' + Date.now()
  );
  var tempId = tempCopyFile.getId();

  try {
    var presMeta = Slides.Presentations.get(tempId);
    var firstSlide = presMeta.slides && presMeta.slides[0];
    if (!firstSlide) {
      throw new Error('Approved template presentation contains no slides.');
    }

    var isNonWebinar = categoryUpper !== 'WEBINAR';
    var templateValidation = credValidateTemplateSlide_(firstSlide, isNonWebinar);
    if (templateValidation.missingRequiredShapeIds.length > 0) {
      return {
        success: false,
        code: 'TEMPLATE_FIELDS_MISSING',
        message:
          'Required template shape elements missing on slide 1: ' +
          templateValidation.missingRequiredShapeIds.join(', ') +
          '.',
      };
    }
    if (isNonWebinar && templateValidation.staticWebinarTextLeaks.length > 0) {
      return {
        success: false,
        code: 'TEMPLATE_WEBINAR_ARTWORK_DETECTED',
        message:
          'Non-webinar template contains static WEBINAR artwork labels (' +
          templateValidation.staticWebinarTextLeaks
            .map(function (item) {
              return item.objectId;
            })
            .join(', ') +
          '). Remove or replace static webinar labels before rendering non-webinar certificates.',
      };
    }

    var pageElements = firstSlide.pageElements || [];
    var elementById = {};
    for (var i = 0; i < pageElements.length; i++) {
      elementById[pageElements[i].objectId] = pageElements[i];
    }

    // 1. Populate or explicitly clear verified text object IDs via Slides API batchUpdate
    var hasDateText =
      Object.prototype.hasOwnProperty.call(fields, 'dateText') && fields.dateText !== undefined;
    var hasAttendanceText =
      Object.prototype.hasOwnProperty.call(fields, 'attendanceText') &&
      fields.attendanceText !== undefined;

    var requests = [];
    var textMap = {};
    textMap[CRED_SLIDE_TEXT_IDS.PARTICIPANT_NAME] = String(fields.participantName || '').trim();
    textMap[CRED_SLIDE_TEXT_IDS.WEBINAR_TITLE] = String(fields.credentialTitle || '').trim();
    textMap[CRED_SLIDE_TEXT_IDS.CERTIFICATE_ID] = certificateId;
    textMap[CRED_SLIDE_TEXT_IDS.ISSUE_DATE] = String(fields.issueDate || '').trim();
    textMap[CRED_SLIDE_TEXT_IDS.DATE] = hasDateText
      ? String(fields.dateText).trim()
      : String(fields.issueDate || '').trim();
    // Only populate attendance for WEBINAR when verified text is supplied; explicitly clear otherwise.
    textMap[CRED_SLIDE_TEXT_IDS.ATTENDANCE] =
      categoryUpper === 'WEBINAR' && hasAttendanceText ? String(fields.attendanceText).trim() : '';

    Object.keys(textMap).forEach(function (objectId) {
      var el = elementById[objectId];
      if (!el || !el.shape) return;
      var newText = textMap[objectId];

      var existingText = credExtractElementText_(el);
      if (existingText.length > 0) {
        requests.push({
          deleteText: {
            objectId: objectId,
            textRange: { type: 'ALL' },
          },
        });
      }
      if (newText.length > 0) {
        requests.push({
          insertText: {
            objectId: objectId,
            insertionIndex: 0,
            text: newText,
          },
        });
      }
    });

    if (requests.length > 0) {
      Slides.Presentations.batchUpdate({ requests: requests }, tempId);
    }

    // 2. Programmatically locate QR placeholder element; FAIL CLOSED if missing or ambiguous
    var qrPlacement = templateValidation.qrPlacement;
    if (!qrPlacement.ok) {
      return {
        success: false,
        code: qrPlacement.code || 'QR_PLACEHOLDER_NOT_FOUND',
        message: qrPlacement.message || 'Verified QR placeholder element could not be located.',
      };
    }

    var qrBytes = Utilities.base64Decode(qrPngBase64);
    var qrBlob = Utilities.newBlob(qrBytes, 'image/png', certificateId + '_qr.png');

    var slidesAppPres = SlidesApp.openById(tempId);
    var slide = slidesAppPres.getSlides()[0];

    var oldEl = slide.getPageElementById(qrPlacement.objectId);
    if (!oldEl) {
      return {
        success: false,
        code: 'QR_PLACEHOLDER_NOT_FOUND',
        message: 'QR placeholder element disappeared before replacement.',
      };
    }
    oldEl.remove();

    slide.insertImage(
      qrBlob,
      qrPlacement.leftPt,
      qrPlacement.topPt,
      qrPlacement.widthPt,
      qrPlacement.heightPt
    );
    slidesAppPres.saveAndClose();

    var pdfBlob = DriveApp.getFileById(tempId).getAs('application/pdf');
    var pdfBase64 = Utilities.base64Encode(pdfBlob.getBytes());

    return {
      success: true,
      certificateId: certificateId,
      pdfBase64: pdfBase64,
    };
  } finally {
    try {
      DriveApp.getFileById(tempId).setTrashed(true);
    } catch (_trashErr) {
      // Best-effort cleanup of temporary presentation copy
    }
  }
}

/**
 * Action 5: `checkCredentialStatus`
 * Lightweight pre-email-dispatch check under ScriptLock so credentials revoked during
 * long Slides PDF rendering never proceed to email dispatch.
 */
function credActionCheckCredentialStatus_(payload) {
  var certificateId = String(payload.certificateId || '').trim().toUpperCase();
  if (!certificateId) {
    return { success: false, status: 'ERROR', message: 'certificateId is required.' };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(CRED_LOCK_TIMEOUT_MS);
  try {
    var ss = credOpenSpreadsheet_();
    var regSheet = ss.getSheetByName(CRED_REGISTRY_TAB);
    if (!regSheet) {
      return { success: false, status: 'ERROR', message: 'CredentialRegistry tab not initialized.' };
    }

    var existing = credFindRowByColumn_(regSheet, 'certificateId', certificateId);
    if (!existing) {
      return { success: false, status: 'ERROR', message: 'Credential not found.' };
    }

    var currentStatus = String(existing.data.status || '').trim().toUpperCase();
    var currentDelivery = String(existing.data.deliveryState || '').trim().toUpperCase();

    if (currentStatus === 'REVOKED') {
      if (currentDelivery !== 'ABORTED_REVOKED') {
        credUpdateRowColumns_(regSheet, existing.rowIndex, {
          deliveryState: 'ABORTED_REVOKED',
          updatedAt: new Date().toISOString(),
        });
        credAppendAuditLog_(ss, certificateId, 'PRE_EMAIL_CHECK', 'NODE_ISSUER', 'ABORTED_REVOKED', 'REVOKED');
        SpreadsheetApp.flush();
      }
      return {
        success: true,
        certificateId: certificateId,
        status: 'REVOKED',
        deliveryState: 'ABORTED_REVOKED',
      };
    }

    return {
      success: true,
      certificateId: certificateId,
      status: currentStatus,
      deliveryState: currentDelivery,
    };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Action 6: `markDeliveryStatus`
 * Updates `deliveryState` without ever rotating or altering `tokenHash`.
 * Never marks a REVOKED credential as SENT or flips REVOKED back to VALID.
 */
function credActionMarkDeliveryStatus_(payload) {
  var certificateId = String(payload.certificateId || '').trim().toUpperCase();
  var deliveryState = String(payload.deliveryState || '').trim().toUpperCase();
  var errorCode = credSanitizeAuditCode_(payload.errorCode);
  var allowedStates = ['RESERVED', 'PDF_FAILED', 'EMAIL_FAILED', 'SENT', 'ABORTED_REVOKED'];

  if (!certificateId || allowedStates.indexOf(deliveryState) === -1) {
    return { success: false, status: 'ERROR', message: 'Invalid certificateId or deliveryState.' };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(CRED_LOCK_TIMEOUT_MS);
  try {
    var ss = credOpenSpreadsheet_();
    var regSheet = ss.getSheetByName(CRED_REGISTRY_TAB);
    if (!regSheet) {
      return { success: false, status: 'ERROR', message: 'CredentialRegistry tab not initialized.' };
    }

    var existing = credFindRowByColumn_(regSheet, 'certificateId', certificateId);
    if (!existing) {
      return { success: false, status: 'ERROR', message: 'Credential not found.' };
    }

    var currentStatus = String(existing.data.status || '').trim().toUpperCase();
    if (currentStatus === 'REVOKED' && deliveryState === 'SENT') {
      credUpdateRowColumns_(regSheet, existing.rowIndex, {
        deliveryState: 'ABORTED_REVOKED',
        updatedAt: new Date().toISOString(),
      });
      credAppendAuditLog_(ss, certificateId, 'DELIVERY_STATUS', 'NODE_ISSUER', 'ABORTED_REVOKED', 'REVOKED');
      SpreadsheetApp.flush();
      return {
        success: false,
        code: 'REVOKED',
        certificateId: certificateId,
        status: 'REVOKED',
        deliveryState: 'ABORTED_REVOKED',
        message: 'Credential is revoked and cannot be marked SENT.',
      };
    }

    credUpdateRowColumns_(regSheet, existing.rowIndex, {
      deliveryState: deliveryState,
      updatedAt: new Date().toISOString(),
    });

    credAppendAuditLog_(ss, certificateId, 'DELIVERY_STATUS', 'NODE_ISSUER', deliveryState, errorCode);
    SpreadsheetApp.flush();
    return {
      success: true,
      certificateId: certificateId,
      deliveryState: deliveryState,
    };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Action 6: `revokeCredential`
 * Immediately marks status = REVOKED under ScriptLock.
 */
function credActionRevokeCredential_(payload) {
  var certificateId = String(payload.certificateId || '').trim().toUpperCase();
  var reason = String(payload.reason || '').trim().slice(0, 300);

  if (!certificateId || reason.length < 3) {
    return { success: false, status: 'ERROR', message: 'Valid certificateId and reason are required.' };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(CRED_LOCK_TIMEOUT_MS);
  try {
    var ss = credOpenSpreadsheet_();
    var regSheet = ss.getSheetByName(CRED_REGISTRY_TAB);
    if (!regSheet) {
      return { success: false, status: 'ERROR', message: 'CredentialRegistry tab not initialized.' };
    }

    var existing = credFindRowByColumn_(regSheet, 'certificateId', certificateId);
    if (!existing) {
      return { success: false, status: 'ERROR', message: 'Credential not found.' };
    }

    var nowIso = new Date().toISOString();
    credUpdateRowColumns_(regSheet, existing.rowIndex, {
      status: 'REVOKED',
      revokedAt: nowIso,
      revocationReason: reason,
      updatedAt: nowIso,
    });

    // Audit log records only event & outcome — never private revocationReason or PII
    credAppendAuditLog_(ss, certificateId, 'REVOKE', 'ADMIN_API', 'REVOKED', '');
    SpreadsheetApp.flush();

    return {
      success: true,
      certificateId: certificateId,
      status: 'REVOKED',
    };
  } finally {
    lock.releaseLock();
  }
}

/* ==================== INTERNAL HELPERS ==================== */

function credOpenSpreadsheet_() {
  var propId = PropertiesService.getScriptProperties().getProperty('EIH_SPREADSHEET_ID');
  var ssId = propId && propId.trim() ? propId.trim() : CRED_DEFAULT_SPREADSHEET_ID;
  return SpreadsheetApp.openById(ssId);
}

function credGetApprovedTemplateId_() {
  var propId = PropertiesService.getScriptProperties().getProperty('EIH_APPROVED_TEMPLATE_ID');
  var templateId = propId && propId.trim() ? propId.trim() : CRED_APPROVED_TEMPLATE_ID;
  if (templateId === CRED_MASTER_TEMPLATE_ID) {
    throw new Error('Original master template cannot be used directly.');
  }
  return templateId;
}

function credIsValidDriveTemplateId_(candidateId) {
  return typeof candidateId === 'string' && /^[A-Za-z0-9_-]{20,120}$/.test(candidateId.trim());
}

/**
 * Resolves and strictly validates the Slides template copy ID for `renderPdf`.
 * - WEBINAR defaults to the approved Webinar template copy (never original master).
 * - Non-WEBINAR categories NEVER silently fall back to WEBINAR artwork; they require
 *   a separately configured & validated EIH_TEMPLATE_ID_<KEY> or EIH_NEUTRAL_TEMPLATE_ID.
 */
function credResolveRenderTemplate_(rawCategory, rawTemplateKey) {
  var category = String(rawCategory || '').trim().toUpperCase();
  if (CRED_CATEGORIES.indexOf(category) === -1) {
    return {
      ok: false,
      code: 'INVALID_TEMPLATE_KEY',
      message: 'Valid credential category is required for template selection.',
    };
  }

  var normalizedKey = category;
  if (rawTemplateKey !== undefined && rawTemplateKey !== null) {
    if (typeof rawTemplateKey !== 'string') {
      return {
        ok: false,
        code: 'INVALID_TEMPLATE_KEY',
        message: 'templateKey must be a string.',
      };
    }
    var trimmedKey = rawTemplateKey.trim().toUpperCase();
    if (trimmedKey) {
      if (!/^[A-Z0-9_-]{2,48}$/.test(trimmedKey)) {
        return {
          ok: false,
          code: 'INVALID_TEMPLATE_KEY',
          message: 'Invalid templateKey format.',
        };
      }
      normalizedKey = trimmedKey;
    }
  }

  var props = PropertiesService.getScriptProperties();
  var webinarApprovedId = credGetApprovedTemplateId_();

  if (category === 'WEBINAR') {
    if (normalizedKey === 'WEBINAR') {
      if (!credIsValidDriveTemplateId_(webinarApprovedId) || webinarApprovedId === CRED_MASTER_TEMPLATE_ID) {
        return {
          ok: false,
          code: 'UNAUTHORIZED_TEMPLATE_ID',
          message: 'Configured Webinar template ID is unauthorized or invalid.',
        };
      }
      return { ok: true, templateId: webinarApprovedId, templateKey: 'WEBINAR' };
    }

    var customWebinarId = String(props.getProperty('EIH_TEMPLATE_ID_' + normalizedKey) || '').trim();
    if (!customWebinarId) {
      return {
        ok: false,
        code: 'TEMPLATE_NOT_CONFIGURED',
        message: 'No template configured for templateKey ' + normalizedKey + '.',
      };
    }
    if (!credIsValidDriveTemplateId_(customWebinarId) || customWebinarId === CRED_MASTER_TEMPLATE_ID) {
      return {
        ok: false,
        code: 'UNAUTHORIZED_TEMPLATE_ID',
        message: 'Configured template ID is unauthorized or invalid.',
      };
    }
    return { ok: true, templateId: customWebinarId, templateKey: normalizedKey };
  }

  if (normalizedKey === 'WEBINAR') {
    return {
      ok: false,
      code: 'UNAUTHORIZED_TEMPLATE_ID',
      message: 'Webinar template cannot be used for non-webinar category ' + category + '.',
    };
  }

  var specificId = String(props.getProperty('EIH_TEMPLATE_ID_' + normalizedKey) || '').trim();
  var canUseNeutralFallback =
    normalizedKey === category || normalizedKey === 'NEUTRAL' || normalizedKey === 'GENERAL';
  var neutralId = canUseNeutralFallback
    ? String(props.getProperty('EIH_NEUTRAL_TEMPLATE_ID') || '').trim()
    : '';
  var resolvedId = specificId || neutralId;

  if (!resolvedId) {
    return {
      ok: false,
      code: 'TEMPLATE_NOT_CONFIGURED',
      message:
        'Category-neutral template is not configured for ' +
        category +
        '. Configure EIH_NEUTRAL_TEMPLATE_ID (or EIH_TEMPLATE_ID_' +
        normalizedKey +
        ') in Script Properties.',
    };
  }

  if (
    !credIsValidDriveTemplateId_(resolvedId) ||
    resolvedId === CRED_MASTER_TEMPLATE_ID ||
    resolvedId === CRED_APPROVED_TEMPLATE_ID ||
    resolvedId === webinarApprovedId
  ) {
    return {
      ok: false,
      code: 'UNAUTHORIZED_TEMPLATE_ID',
      message:
        'Configured template ID is invalid or unauthorized for non-webinar category ' +
        category +
        '.',
    };
  }

  return { ok: true, templateId: resolvedId, templateKey: normalizedKey };
}

function credVerifyServerSecret_(candidateToken) {
  var expected = PropertiesService.getScriptProperties().getProperty('EIH_CERT_VERIFY_SECRET');
  if (!expected || !expected.trim() || typeof candidateToken !== 'string') {
    return false;
  }
  return credConstantTimeEqual_(candidateToken.trim(), expected.trim());
}

function credConstantTimeEqual_(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length === 0 || a.length !== b.length) {
    return false;
  }
  var diff = 0;
  for (var i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function credBuildInvalidVerifyResponse_(successFlag) {
  return {
    success: Boolean(successFlag),
    valid: false,
    status: 'INVALID',
    certificateId: null,
    category: null,
    credentialTitle: null,
    webinarTitle: null,
    participantName: null,
    issueDate: null,
    issuerName: null,
  };
}

function credJsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function credIsDateObject_(rawVal) {
  return Boolean(
    rawVal &&
      (rawVal instanceof Date || Object.prototype.toString.call(rawVal) === '[object Date]')
  );
}

function credFormatIssueDateCell_(rawVal) {
  if (rawVal === null || rawVal === undefined) return '';
  if (credIsDateObject_(rawVal)) {
    if (isNaN(rawVal.getTime())) return '';
    var tz =
      typeof Session !== 'undefined' && Session.getScriptTimeZone
        ? Session.getScriptTimeZone() || 'Asia/Kolkata'
        : 'Asia/Kolkata';
    return Utilities.formatDate(rawVal, tz, 'yyyy-MM-dd');
  }
  var str = String(rawVal).trim();
  if (!str) return '';
  var isoMatch = /^(\d{4}-\d{2}-\d{2})(?:$|T)/.exec(str);
  if (isoMatch) return isoMatch[1];
  return str;
}

function credFormatIsoTimestampCell_(rawVal) {
  if (rawVal === null || rawVal === undefined) return '';
  if (credIsDateObject_(rawVal)) {
    return isNaN(rawVal.getTime()) ? '' : rawVal.toISOString();
  }
  return String(rawVal).trim();
}

function credNormalizeCategory_(rawCategory, certId) {
  var upper = String(rawCategory || '').trim().toUpperCase();
  if (CRED_CATEGORIES.indexOf(upper) !== -1) {
    return upper;
  }
  if (/^EIH-PCB-/.test(String(certId || ''))) {
    return 'WEBINAR';
  }
  return 'OTHER';
}

function credSha256Hex_(input) {
  var rawBytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    input,
    Utilities.Charset.UTF_8
  );
  var out = '';
  for (var i = 0; i < rawBytes.length; i++) {
    var byteVal = (rawBytes[i] + 256) % 256;
    var hex = byteVal.toString(16);
    out += hex.length === 1 ? '0' + hex : hex;
  }
  return out;
}

function credNormalizeRegistrationId_(raw) {
  return String(raw || '').replace(/\s+/g, ' ').trim().toUpperCase();
}

function credNormalizeWebinarDateStr_(rawWebinarDate, timeZone) {
  if (rawWebinarDate === null || rawWebinarDate === undefined || typeof rawWebinarDate === 'boolean' || typeof rawWebinarDate === 'number') {
    return '';
  }
  var tz = String(timeZone || 'Asia/Kolkata').trim() || 'Asia/Kolkata';
  if (credIsDateObject_(rawWebinarDate)) {
    if (isNaN(rawWebinarDate.getTime())) return '';
    return Utilities.formatDate(rawWebinarDate, tz, 'yyyy-MM-dd');
  }
  var rawStr = String(rawWebinarDate).replace(/\s+/g, ' ').trim();
  if (!rawStr || /^\d+$/.test(rawStr)) return '';

  var isoDateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(rawStr);
  if (isoDateMatch) {
    var y = Number(isoDateMatch[1]);
    var m = Number(isoDateMatch[2]);
    var d = Number(isoDateMatch[3]);
    var check = new Date(Date.UTC(y, m - 1, d));
    if (
      check.getUTCFullYear() === y &&
      check.getUTCMonth() === m - 1 &&
      check.getUTCDate() === d
    ) {
      return rawStr;
    }
    return '';
  }

  var monthLookup = {
    january: 1, jan: 1,
    february: 2, feb: 2,
    march: 3, mar: 3,
    april: 4, apr: 4,
    may: 5,
    june: 6, jun: 6,
    july: 7, jul: 7,
    august: 8, aug: 8,
    september: 9, sep: 9, sept: 9,
    october: 10, oct: 10,
    november: 11, nov: 11,
    december: 12, dec: 12,
  };

  var dmyMatch = /^(\d{1,2})\s+([A-Za-z]+),?\s+(\d{4})$/.exec(rawStr);
  if (dmyMatch) {
    var dmyDay = Number(dmyMatch[1]);
    var dmyMonth = monthLookup[dmyMatch[2].toLowerCase()];
    var dmyYear = Number(dmyMatch[3]);
    if (dmyMonth) {
      var dmyCheck = new Date(Date.UTC(dmyYear, dmyMonth - 1, dmyDay));
      if (
        dmyCheck.getUTCFullYear() === dmyYear &&
        dmyCheck.getUTCMonth() === dmyMonth - 1 &&
        dmyCheck.getUTCDate() === dmyDay
      ) {
        return (
          String(dmyYear) +
          '-' +
          (dmyMonth < 10 ? '0' + dmyMonth : String(dmyMonth)) +
          '-' +
          (dmyDay < 10 ? '0' + dmyDay : String(dmyDay))
        );
      }
    }
    return '';
  }

  var mdyMatch = /^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/.exec(rawStr);
  if (mdyMatch) {
    var mdyMonth = monthLookup[mdyMatch[1].toLowerCase()];
    var mdyDay = Number(mdyMatch[2]);
    var mdyYear = Number(mdyMatch[3]);
    if (mdyMonth) {
      var mdyCheck = new Date(Date.UTC(mdyYear, mdyMonth - 1, mdyDay));
      if (
        mdyCheck.getUTCFullYear() === mdyYear &&
        mdyCheck.getUTCMonth() === mdyMonth - 1 &&
        mdyCheck.getUTCDate() === mdyDay
      ) {
        return (
          String(mdyYear) +
          '-' +
          (mdyMonth < 10 ? '0' + mdyMonth : String(mdyMonth)) +
          '-' +
          (mdyDay < 10 ? '0' + mdyDay : String(mdyDay))
        );
      }
    }
    return '';
  }

  // Fail closed on ambiguous numeric/slash dates (e.g. "01/02/2026") or unrecognized date strings
  return '';
}

/**
 * Legacy `isWebinarFinished_()` semantics:
 * Returns true ONLY when `Webinar Date` is valid AND the complete webinar calendar date
 * in the configured `Time Zone` has strictly passed (todayInTz > webinarDateInTz).
 */
function credIsWebinarFinished_(rawWebinarDate, timeZone, referenceNow) {
  var tz = String(timeZone || 'Asia/Kolkata').trim() || 'Asia/Kolkata';
  var webinarDateStr = credNormalizeWebinarDateStr_(rawWebinarDate, tz);
  if (!webinarDateStr) return false;
  var now = referenceNow instanceof Date && !isNaN(referenceNow.getTime()) ? referenceNow : new Date();
  var todayStr = Utilities.formatDate(now, tz, 'yyyy-MM-dd');
  return todayStr > webinarDateStr;
}

function credParseStrictPositiveNumber_(raw) {
  if (raw === null || raw === undefined || typeof raw === 'boolean') return NaN;
  if (typeof raw === 'number') {
    return isFinite(raw) && raw > 0 ? raw : NaN;
  }
  var str = String(raw).trim();
  var match = /^(\d+(?:\.\d+)?)(?:\s*(?:min|mins|minute|minutes))?$/i.exec(str);
  if (!match) return NaN;
  var num = Number(match[1]);
  return isFinite(num) && num > 0 ? num : NaN;
}

function credParseAttendedMinutes_(raw) {
  if (raw === null || raw === undefined || typeof raw === 'boolean') return NaN;
  if (typeof raw === 'number') {
    return isFinite(raw) && raw >= 0 ? raw : NaN;
  }
  var str = String(raw).trim();
  var match = /^(\d+(?:\.\d+)?)(?:\s*(?:min|mins|minute|minutes))?$/i.exec(str);
  if (!match) return NaN;
  var num = Number(match[1]);
  return isFinite(num) && num >= 0 ? num : NaN;
}

function credIsTestWebinarCandidate_(registrationId, participantName, email, attRow) {
  var regId = String(registrationId || '').replace(/\s+/g, ' ').trim();
  if (/^TEST(?:$|[-_\s0-9])/i.test(regId) || /(?:^|[-_\s])TEST(?:$|[-_\s0-9])/i.test(regId)) {
    return true;
  }

  var name = String(participantName || '').replace(/\s+/g, ' ').trim();
  if (
    /\[TEST\]/i.test(name) ||
    /^TEST(?:\s+(?:USER|LEARNER|CANDIDATE|PARTICIPANT|REGISTRATION|ENTRY|ACCOUNT|RECORD)|\s*\d+)?$/i.test(name) ||
    /\bTEST\s+(?:USER|LEARNER|CANDIDATE|PARTICIPANT|REGISTRATION|ENTRY|ACCOUNT|RECORD)\b/i.test(name)
  ) {
    return true;
  }

  var normalizedEmail = String(email || '').trim().toLowerCase();
  var atIdx = normalizedEmail.indexOf('@');
  var localPart = atIdx > 0 ? normalizedEmail.slice(0, atIdx) : normalizedEmail;
  if (/^test(?:[.+_-]\w*)?$/i.test(localPart) || /[.+_-]test\d*$/i.test(localPart)) {
    return true;
  }

  if (attRow && typeof attRow === 'object') {
    var remarks = String(attRow['Remarks'] || '').replace(/\s+/g, ' ').trim();
    var verifiedBy = String(attRow['Verified By'] || '').replace(/\s+/g, ' ').trim();
    if (
      /\[TEST\]/i.test(remarks) ||
      /^(?:TEST|TEST\s+ONLY|TEST\s+RECORD|TEST\s+ENTRY|DO\s+NOT\s+ISSUE)$/i.test(remarks) ||
      /(?:^|\b)TEST[-_\s]*(?:ROW|ENTRY|RECORD|REGISTRATION|ONLY|USER|DATA)\b/i.test(remarks) ||
      /\bDO\s+NOT\s+ISSUE\b/i.test(remarks)
    ) {
      return true;
    }
    if (/^TEST(?:\s+(?:ONLY|ADMIN|USER))?$/i.test(verifiedBy)) {
      return true;
    }
  }
  return false;
}

function credParseAttendanceMinPercentage_(raw) {
  if (raw === null || raw === undefined || String(raw).trim() === '') {
    return { valid: true, value: 75 };
  }
  if (typeof raw === 'boolean') {
    return { valid: false, value: NaN };
  }
  if (typeof raw === 'number') {
    if (!isFinite(raw)) return { valid: false, value: NaN };
    var normalizedNum = raw > 0 && raw <= 1 ? raw * 100 : raw;
    return normalizedNum > 0 && normalizedNum <= 100
      ? { valid: true, value: normalizedNum }
      : { valid: false, value: NaN };
  }
  var str = String(raw).trim();
  var hasPctSign = str.slice(-1) === '%';
  var numPart = hasPctSign ? str.slice(0, -1).trim() : str;
  if (!/^\d+(?:\.\d+)?$/.test(numPart)) {
    return { valid: false, value: NaN };
  }
  var parsed = Number(numPart);
  var normalized = !hasPctSign && parsed > 0 && parsed <= 1 ? parsed * 100 : parsed;
  if (!isFinite(normalized) || normalized <= 0 || normalized > 100) {
    return { valid: false, value: NaN };
  }
  return { valid: true, value: normalized };
}

function credEnsureTabWithHeaders_(ss, tabName, headers) {
  var sheet = ss.getSheetByName(tabName);
  if (!sheet) {
    sheet = ss.insertSheet(tabName);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
    return sheet;
  }
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function credReadSettingsMap_(ss) {
  var sheet = ss.getSheetByName(CRED_SETTINGS_TAB);
  var map = {};
  if (!sheet || sheet.getLastRow() < 1) return map;
  var values = sheet.getDataRange().getValues();
  for (var i = 0; i < values.length; i++) {
    var k = String(values[i][0] || '').trim();
    if (k) {
      map[k] = values[i][1];
    }
  }
  return map;
}

function credReadAllObjects_(sheet) {
  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow < 2 || lastCol < 1) return [];

  var values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  var headers = values[0].map(function (h) {
    return String(h || '').trim();
  });
  var out = [];

  for (var r = 1; r < values.length; r++) {
    var obj = {};
    for (var c = 0; c < headers.length; c++) {
      if (headers[c]) {
        obj[headers[c]] = values[r][c];
      }
    }
    out.push({ rowIndex: r + 1, data: obj });
  }
  return out;
}

function credFindRowByColumn_(sheet, colName, matchValue) {
  var rows = credReadAllObjects_(sheet);
  var target = String(matchValue || '').trim().toLowerCase();
  for (var i = 0; i < rows.length; i++) {
    var cell = String(rows[i].data[colName] || '').trim().toLowerCase();
    if (cell && cell === target) {
      return rows[i];
    }
  }
  return null;
}

function credCertificateIdExists_(ss, regSheet, certificateId) {
  var target = certificateId.trim().toUpperCase();
  if (credFindRowByColumn_(regSheet, 'certificateId', target)) {
    return true;
  }
  var legacySheet = ss.getSheetByName(CRED_LEGACY_CERT_TAB);
  if (legacySheet && legacySheet.getLastRow() > 1) {
    var legacyRows = credReadAllObjects_(legacySheet);
    for (var i = 0; i < legacyRows.length; i++) {
      var legacyId = String(legacyRows[i].data['Certificate ID'] || '').trim().toUpperCase();
      if (legacyId === target) return true;
    }
  }
  return false;
}

function credUpdateRowColumns_(sheet, rowIndex, updates) {
  var lastCol = sheet.getLastColumn();
  var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) {
    return String(h || '').trim();
  });
  var rowValues = sheet.getRange(rowIndex, 1, 1, lastCol).getValues()[0];

  Object.keys(updates).forEach(function (key) {
    var colIdx = headers.indexOf(key);
    if (colIdx !== -1) {
      rowValues[colIdx] = updates[key];
    }
  });

  sheet.getRange(rowIndex, 1, 1, lastCol).setValues([rowValues]);
}

function credAppendObjectRow_(sheet, headers, obj) {
  var row = headers.map(function (h) {
    return obj[h] !== undefined ? obj[h] : '';
  });
  sheet.appendRow(row);
}

function credSanitizeAuditCode_(rawCode) {
  var str = String(rawCode || '').trim().toUpperCase();
  if (!str) return '';
  // Never write emails, 64-char hashes, or long token-like strings into IssuanceAuditLog
  if (str.indexOf('@') !== -1 || /[A-F0-9]{32,}/.test(str)) {
    return 'REDACTED_CODE';
  }
  return str.replace(/[^A-Z0-9_:-]/g, '').slice(0, 48);
}

function credAppendAuditLog_(ss, certificateId, eventName, actor, outcome, errorCode) {
  var auditSheet = ss.getSheetByName(CRED_AUDIT_TAB);
  if (!auditSheet) return;

  var logId = 'AUD-' + Date.now() + '-' + Math.floor(Math.random() * 100000);
  credAppendObjectRow_(auditSheet, CRED_AUDIT_HEADERS, {
    logId: logId,
    timestamp: new Date().toISOString(),
    certificateId: String(certificateId || '').slice(0, 64),
    event: String(eventName || '').slice(0, 48),
    actor: String(actor || 'SYSTEM').slice(0, 48),
    outcome: String(outcome || '').slice(0, 48),
    errorCode: credSanitizeAuditCode_(errorCode),
  });
}

function credExtractElementText_(pageElement) {
  if (!pageElement || !pageElement.shape || !pageElement.shape.text || !pageElement.shape.text.textElements) {
    return '';
  }
  var parts = [];
  var textEls = pageElement.shape.text.textElements;
  for (var i = 0; i < textEls.length; i++) {
    if (textEls[i].textRun && textEls[i].textRun.content) {
      parts.push(textEls[i].textRun.content);
    }
  }
  return parts.join('').replace(/\n$/, '');
}

/**
 * Computes rendered bounding box in points (1 pt = 12700 EMU) from Slides API pageElement geometry.
 */
function credGetElementRectPt_(el) {
  var EMU_PER_PT = 12700;
  var widthEmu = el.size && el.size.width ? Number(el.size.width.magnitude || 0) : 0;
  var heightEmu = el.size && el.size.height ? Number(el.size.height.magnitude || 0) : 0;
  var t = el.transform || {};
  var scaleX = t.scaleX !== undefined ? Number(t.scaleX) : 1;
  var scaleY = t.scaleY !== undefined ? Number(t.scaleY) : 1;
  var translateX = t.translateX !== undefined ? Number(t.translateX) : 0;
  var translateY = t.translateY !== undefined ? Number(t.translateY) : 0;

  return {
    leftPt: translateX / EMU_PER_PT,
    topPt: translateY / EMU_PER_PT,
    widthPt: Math.abs(widthEmu * scaleX) / EMU_PER_PT,
    heightPt: Math.abs(heightEmu * scaleY) / EMU_PER_PT,
  };
}

/**
 * Programmatically identifies the QR placeholder image element on the approved template slide.
 * Fails closed (`QR_PLACEHOLDER_NOT_FOUND`) if no verified image element can be identified
 * unambiguously — never falls back to guessed coordinates or leaves an old generic QR behind.
 */
function credResolveQrPlacement_(firstSlide, isNonWebinar) {
  var props = PropertiesService.getScriptProperties();
  var neutralQrId = isNonWebinar ? props.getProperty('EIH_NEUTRAL_QR_OBJECT_ID') : null;
  var configuredQrId = neutralQrId && neutralQrId.trim()
    ? neutralQrId.trim()
    : props.getProperty('EIH_QR_OBJECT_ID');
  var pageElements = firstSlide.pageElements || [];

  if (configuredQrId && configuredQrId.trim()) {
    var targetId = configuredQrId.trim();
    for (var i = 0; i < pageElements.length; i++) {
      if (pageElements[i].objectId === targetId && pageElements[i].image) {
        var cfgRect = credGetElementRectPt_(pageElements[i]);
        if (cfgRect.widthPt > 10 && cfgRect.heightPt > 10) {
          return {
            ok: true,
            objectId: targetId,
            leftPt: cfgRect.leftPt,
            topPt: cfgRect.topPt,
            widthPt: cfgRect.widthPt,
            heightPt: cfgRect.heightPt,
          };
        }
      }
    }
    if (!isNonWebinar || (neutralQrId && neutralQrId.trim())) {
      return {
        ok: false,
        code: 'QR_PLACEHOLDER_NOT_FOUND',
        message:
          (neutralQrId && neutralQrId.trim()
            ? 'Configured EIH_NEUTRAL_QR_OBJECT_ID'
            : 'Configured EIH_QR_OBJECT_ID') +
          ' was not found as a valid image element on slide 1.',
      };
    }
  }

  // 1. Look for explicit QR alt-title or description on an image element
  var taggedMatches = [];
  for (var j = 0; j < pageElements.length; j++) {
    var el = pageElements[j];
    if (!el.image) continue;
    var meta = (String(el.title || '') + ' ' + String(el.description || '')).toLowerCase();
    if (meta.indexOf('qr') !== -1 || meta.indexOf('verify') !== -1) {
      var taggedRect = credGetElementRectPt_(el);
      if (taggedRect.widthPt > 10 && taggedRect.heightPt > 10) {
        taggedMatches.push({
          ok: true,
          objectId: el.objectId,
          leftPt: taggedRect.leftPt,
          topPt: taggedRect.topPt,
          widthPt: taggedRect.widthPt,
          heightPt: taggedRect.heightPt,
        });
      }
    }
  }
  if (taggedMatches.length === 1) {
    return taggedMatches[0];
  }

  // 2. Programmatically find exactly one compact square image element (likely the generic QR image)
  var squareCandidates = [];
  for (var k = 0; k < pageElements.length; k++) {
    var imgEl = pageElements[k];
    if (!imgEl.image) continue;
    var rect = credGetElementRectPt_(imgEl);
    if (rect.widthPt < 30 || rect.heightPt < 30 || rect.widthPt > 220 || rect.heightPt > 220) {
      continue;
    }
    var ratio = rect.widthPt / rect.heightPt;
    if (ratio >= 0.85 && ratio <= 1.15 && rect.topPt >= 200) {
      squareCandidates.push({
        ok: true,
        objectId: imgEl.objectId,
        leftPt: rect.leftPt,
        topPt: rect.topPt,
        widthPt: rect.widthPt,
        heightPt: rect.heightPt,
      });
    }
  }

  if (squareCandidates.length === 1) {
    return squareCandidates[0];
  }

  // 3. Fail closed rather than guessing coordinates or leaving old generic QR intact
  return {
    ok: false,
    code: 'QR_PLACEHOLDER_NOT_FOUND',
    message:
      'Unable to uniquely identify the QR placeholder element on the approved template. Run inspectApprovedTemplateElements() and configure EIH_QR_OBJECT_ID.',
  };
}

function credActionInspectOwnerReadiness_() {
  if (typeof inspectOwnerReadiness === 'function') {
    return inspectOwnerReadiness({ sanitizedForApi: true });
  }
  return {
    success: false,
    code: 'DIAGNOSTIC_NOT_AVAILABLE',
    message: 'inspectOwnerReadiness() is not available in this script deployment.',
  };
}
