
/**
 * EI HOUSE | WEBINAR MANAGEMENT & CERTIFICATE AUTOMATION
 * Consolidated production script.
 *
 * Uses the APPROVED Certificate 1 working copy.
 * Preserves approved alignment, original colours and website QR.
 * Original Master Certificate 1 is never edited.
 * Certificate Design 2 is never accessed.
 * Certificate verification is not implemented yet.
 * Webinar reminders are enabled. Certificate emails remain disabled.
 */

const EI_CONFIG = Object.freeze({
  SPREADSHEET_ID: "1XiF3qCPyy_cZl8pDVW1TUYQFjgOkzljbTbL2vVBcYKw",
  APPROVED_CERTIFICATE_TEMPLATE_ID: "1wNYGX7iXWaovQTarK_kwkbO8OJBDZrCMLf69O-MEFxM",
  ORIGINAL_MASTER_CERTIFICATE_ID: "1EeSEfxPUnXan0rrcBUX9nyzPRbozFLvr0k5tVn6g1sw",
  WEBSITE_URL: "https://eihouseindia.in",
  TIME_ZONE: "Asia/Kolkata",
  DEFAULT_MINIMUM_ATTENDANCE: 75,
  REGISTRATION_RESPONSE_SHEET: "Form Responses 1",
  REGISTRATION_SHEET: "Registrations",
  ATTENDANCE_SHEET: "Attendance",
  CERTIFICATES_SHEET: "Certificates",
  SETTINGS_SHEET: "Settings",
  EMAIL_LOGS_SHEET: "Email Logs"
});


// ============================================================
// SETTINGS + COMMON HELPERS
// ============================================================

function getWebinarSettings_() {
  const ss = SpreadsheetApp.openById(EI_CONFIG.SPREADSHEET_ID);
  const sheet = ss.getSheetByName(EI_CONFIG.SETTINGS_SHEET);

  if (!sheet) throw new Error("Settings sheet not found.");

  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return {};

  const values = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
  const settings = {};

  values.forEach(row => {
    const key = String(row[0] || "").trim();
    if (key) settings[key] = row[1];
  });

  return settings;
}


function getSheetTable_(sheet) {
  if (!sheet) throw new Error("A required sheet is missing.");

  const values = sheet.getDataRange().getValues();

  if (!values.length) {
    throw new Error(sheet.getName() + " has no header row.");
  }

  const headers = values[0].map(value => String(value).trim());
  const index = {};

  headers.forEach((header, i) => {
    if (header) index[header] = i;
  });

  return {
    headers: headers,
    rows: values.slice(1),
    index: index
  };
}


function requireSheetColumns_(table, required, sheetName) {
  required.forEach(name => {
    if (table.index[name] === undefined) {
      throw new Error("Missing column in " + sheetName + ": " + name);
    }
  });
}


function escapeEmailHtml(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}


function parseCertificateDurationMinutes_(value) {
  if (typeof value === "number" && isFinite(value) && value > 0) {
    return value;
  }

  const textValue = String(value || "").trim().toLowerCase();

  if (
    !textValue ||
    /to be decided|tbd|not set|announced/.test(textValue)
  ) {
    return null;
  }

  if (/^\d+(?:\.\d+)?$/.test(textValue)) {
    return Number(textValue);
  }

  const hours = textValue.match(
    /(\d+(?:\.\d+)?)\s*(hours?|hrs?|hr|h)\b/
  );

  const minutes = textValue.match(
    /(\d+(?:\.\d+)?)\s*(minutes?|mins?|min|m)\b/
  );

  let total = 0;

  if (hours) total += Number(hours[1]) * 60;
  if (minutes) total += Number(minutes[1]);

  return total > 0 ? total : null;
}


function calculateCertificateAttendance_(attendedMinutes, totalMinutes) {
  const attended = Number(attendedMinutes);
  const total = Number(totalMinutes);

  if (
    !isFinite(attended) ||
    !isFinite(total) ||
    attended < 0 ||
    total <= 0 ||
    attended > total
  ) {
    return null;
  }

  return (attended / total) * 100;
}


function formatDate_(value, pattern, timezone) {
  if (!(value instanceof Date) || isNaN(value.getTime())) {
    throw new Error("Invalid date value supplied.");
  }

  return Utilities.formatDate(
    value,
    timezone || EI_CONFIG.TIME_ZONE,
    pattern
  );
}


function getNextRegistrationId_(registrationTable, timestamp) {
  const dateKey = formatDate_(
    new Date(timestamp),
    "yyyyMMdd",
    EI_CONFIG.TIME_ZONE
  );

  const pattern = new RegExp(
    "^EIH-PCB-" + dateKey + "-(\\d+)$"
  );

  let maxSequence = 0;

  registrationTable.rows.forEach(row => {
    const id = String(
      row[registrationTable.index["Registration ID"]] || ""
    ).trim();

    const match = id.match(pattern);

    if (match) {
      maxSequence = Math.max(maxSequence, Number(match[1]));
    }
  });

  return "EIH-PCB-" + dateKey + "-" +
    String(maxSequence + 1).padStart(4, "0");
}


// ============================================================
// REGISTRATION AUTOMATION
// ============================================================

function setupRegistrationTrigger() {
  const ss = SpreadsheetApp.openById(EI_CONFIG.SPREADSHEET_ID);

  const exists = ScriptApp.getProjectTriggers().some(trigger =>
    trigger.getHandlerFunction() === "handleNewRegistration"
  );

  if (!exists) {
    ScriptApp.newTrigger("handleNewRegistration")
      .forSpreadsheet(ss)
      .onFormSubmit()
      .create();

    Logger.log("Registration form-submit trigger created.");
  } else {
    Logger.log("Registration trigger already exists; no duplicate created.");
  }
}


function handleNewRegistration(e) {
  if (!e || !e.range) {
    throw new Error(
      "Run this function through the Google Form submit trigger."
    );
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    const responseSheet = e.range.getSheet();

    if (
      responseSheet.getName() !==
      EI_CONFIG.REGISTRATION_RESPONSE_SHEET
    ) {
      return;
    }

    const ss = SpreadsheetApp.openById(EI_CONFIG.SPREADSHEET_ID);

    const registrationSheet = ss.getSheetByName(
      EI_CONFIG.REGISTRATION_SHEET
    );

    if (!registrationSheet) {
      throw new Error("Registrations sheet not found.");
    }

    const rowNumber = e.range.getRow();

    const response = responseSheet
      .getRange(rowNumber, 1, 1, 8)
      .getValues()[0];

    const [
      timestamp,
      email,
      name,
      whatsapp,
      location,
      status,
      discipline,
      experience
    ] = response;

    if (!email || !name) {
      throw new Error("Participant email or name is missing.");
    }

    const cleanEmail = String(email).trim().toLowerCase();

    const table = getSheetTable_(registrationSheet);

    requireSheetColumns_(
      table,
      ["Registration ID", "Email Address"],
      EI_CONFIG.REGISTRATION_SHEET
    );

    const duplicate = table.rows.some(row =>
      String(
        row[table.index["Email Address"]] || ""
      ).trim().toLowerCase() === cleanEmail
    );

    if (duplicate) {
      Logger.log("Duplicate registration skipped: " + cleanEmail);
      return;
    }

    const registrationId = getNextRegistrationId_(
      table,
      timestamp || new Date()
    );

    registrationSheet.appendRow([
      registrationId,
      timestamp || new Date(),
      cleanEmail,
      String(name).trim(),
      whatsapp || "",
      location || "",
      status || "",
      discipline || "",
      experience || "",
      "REGISTERED",
      "PENDING",
      "PENDING"
    ]);

    const newRow = registrationSheet.getLastRow();

    SpreadsheetApp.flush();

    try {
      sendRegistrationConfirmationEmail_({
        registrationSheet: registrationSheet,
        registrationRow: newRow,
        registrationId: registrationId,
        email: cleanEmail,
        name: String(name).trim()
      });
    } catch (emailError) {
      Logger.log(
        "Registration saved, but confirmation email processing failed: " +
        emailError.message
      );
    }

    Logger.log("Registration added: " + registrationId);

  } finally {
    lock.releaseLock();
  }
}


// ============================================================
// REGISTRATION CONFIRMATION EMAIL
// Requires RESEND_API_KEY in Script Properties.
// ============================================================

function sendRegistrationConfirmationEmail_(data) {
  const ss = SpreadsheetApp.openById(EI_CONFIG.SPREADSHEET_ID);
  const settings = getWebinarSettings_();

  const registrationSheet = data.registrationSheet;
  const emailLogsSheet = ss.getSheetByName(EI_CONFIG.EMAIL_LOGS_SHEET);

  const apiKey = PropertiesService
    .getScriptProperties()
    .getProperty("RESEND_API_KEY");

  const webinarName =
    settings["Webinar Name"] || "EI House Technical Webinar";

  const organizer =
    settings["Organizer"] || "EI House Team";

  const webinarDate = settings["Webinar Date"];
  const startTime = settings["Start Time"] || "To Be Announced";
  const duration = settings["Duration"] || "60 minutes";

  const websiteUrl = String(
    settings["Website URL"] || EI_CONFIG.WEBSITE_URL
  ).trim();

  const communityUrl = String(
    settings["Community URL"] || ""
  ).trim();

  let emailStatus = "FAILED";
  let sentAt = "";
  let errorDetails = "";

  const subject = "Registration Confirmed | " + webinarName;

  try {
    if (!apiKey) {
      throw new Error("RESEND_API_KEY not found in Script Properties.");
    }

    const dateText =
      webinarDate instanceof Date && !isNaN(webinarDate.getTime())
        ? formatDate_(webinarDate, "dd MMMM yyyy")
        : String(webinarDate || "To Be Announced");

    const communityButton = communityUrl
      ? '<p><a href="' + escapeEmailHtml(communityUrl) +
        '" style="display:inline-block;background:#16834a;color:#fff;padding:12px 20px;text-decoration:none;border-radius:5px;">Join WhatsApp Announcement Group</a></p>'
      : "";

    const html = `
      <div style="font-family:Arial,sans-serif;max-width:650px;margin:auto;color:#222;line-height:1.6;">
        <div style="background:#142b4a;padding:25px;color:white;text-align:center;">
          <h2 style="margin:0;">EI HOUSE</h2>
          <p style="margin:5px 0 0;">Where Ideas Become Things</p>
        </div>

        <div style="padding:25px;border:1px solid #ddd;">
          <h2 style="color:#142b4a;">Registration Confirmed!</h2>

          <p>Dear <strong>${escapeEmailHtml(data.name)}</strong>,</p>

          <p>
            Thank you for registering. Your registration has been
            successfully received.
          </p>

          <div style="background:#f3f6fa;padding:15px;border-radius:8px;">
            <p><strong>Webinar:</strong> ${escapeEmailHtml(webinarName)}</p>
            <p><strong>Registration ID:</strong> ${escapeEmailHtml(data.registrationId)}</p>
            <p><strong>Date:</strong> ${escapeEmailHtml(dateText)}</p>
            <p><strong>Start Time:</strong> ${escapeEmailHtml(startTime)}</p>
            <p><strong>Duration:</strong> ${escapeEmailHtml(duration)}</p>
            <p><strong>Mode:</strong> Online</p>
          </div>

          <p>Joining details will be shared once finalized.</p>

          ${communityButton}

          <p>
            Visit our website:
            <a href="${escapeEmailHtml(websiteUrl)}">
              ${escapeEmailHtml(websiteUrl)}
            </a>
          </p>

          <p>
            Regards,<br>
            <strong>${escapeEmailHtml(organizer)}</strong>
          </p>
        </div>
      </div>`;

    const response = UrlFetchApp.fetch(
      "https://api.resend.com/emails",
      {
        method: "post",
        contentType: "application/json",
        headers: {
          Authorization: "Bearer " + apiKey
        },
        payload: JSON.stringify({
          from: "EI House <info@eihouseindia.in>",
          to: [data.email],
          subject: subject,
          html: html
        }),
        muteHttpExceptions: true
      }
    );

    const code = response.getResponseCode();

    if (code < 200 || code >= 300) {
      throw new Error(
        "Resend API Error " + code + ": " +
        response.getContentText()
      );
    }

    emailStatus = "SENT";
    sentAt = new Date();

  } catch (error) {
    errorDetails = String(error.message || error);
    Logger.log(
      "Registration confirmation email failed: " + errorDetails
    );
  }

  // Existing sheet layout:
  // Column K = confirmation status
  // Column L = community status

  registrationSheet
    .getRange(data.registrationRow, 11)
    .setValue(emailStatus);

  registrationSheet
    .getRange(data.registrationRow, 12)
    .setValue(communityUrl ? "SHARED" : "PENDING");

  if (emailLogsSheet) {
    emailLogsSheet.appendRow([
      "EIH-LOG-" + Utilities.getUuid().slice(0, 8).toUpperCase(),
      new Date(),
      data.registrationId,
      data.email,
      data.name,
      "Registration Confirmation",
      subject,
      emailStatus,
      sentAt,
      errorDetails
    ]);
  }

  SpreadsheetApp.flush();

  Logger.log(
    "Registration confirmation email status: " + emailStatus
  );
}


// ============================================================
// CERTIFICATE TEMPLATE HELPERS
// ============================================================

function getSlideElementById_(slide, objectId) {
  const element = slide.getPageElements().find(
    item => item.getObjectId() === objectId
  );

  if (!element) {
    throw new Error(
      "Approved certificate field missing: " + objectId
    );
  }

  return element;
}


function setCertificateText_(slide, objectId, value) {
  const element = getSlideElementById_(slide, objectId);

  if (
    element.getPageElementType() !==
    SlidesApp.PageElementType.SHAPE
  ) {
    throw new Error(
      "Certificate field is not a text shape: " + objectId
    );
  }

  element.asShape()
    .getText()
    .setText(String(value == null ? "" : value));
}


function validateApprovedCertificateTemplate_() {
  const template = SlidesApp.openById(
    EI_CONFIG.APPROVED_CERTIFICATE_TEMPLATE_ID
  );

  const slides = template.getSlides();

  if (slides.length !== 1) {
    throw new Error(
      "Approved certificate template must contain exactly one slide."
    );
  }

  const slide = slides[0];

  [
    "p1_i51",
    "p1_i53",
    "p1_i54",
    "p1_i26",
    "p1_i44",
    "p1_i22"
  ].forEach(id => {
    const element = getSlideElementById_(slide, id);

    if (
      element.getPageElementType() !==
      SlidesApp.PageElementType.SHAPE
    ) {
      throw new Error(
        "Approved template text field has an unexpected type: " + id
      );
    }
  });

  // Confirm the approved website QR image is present.
  const qrImageExists = slide.getPageElements().some(element =>
    element.getPageElementType() === SlidesApp.PageElementType.IMAGE &&
    Math.abs(element.getLeft() - 397) < 2 &&
    Math.abs(element.getTop() - 500) < 2 &&
    Math.abs(element.getWidth() - 48) < 2 &&
    Math.abs(element.getHeight() - 48) < 2
  );

  if (!qrImageExists) {
    throw new Error(
      "Approved template QR image was not found at the approved position. " +
      "No participant files will be created."
    );
  }

  return template;
}


// ============================================================
// SAFE DRY RUN
// Reads data only. Creates no files and changes no sheets.
// ============================================================

function dryRunCertificateEligibility() {
  const ss = SpreadsheetApp.openById(EI_CONFIG.SPREADSHEET_ID);
  const settings = getWebinarSettings_();

  const totalMinutes = parseCertificateDurationMinutes_(
    settings["Duration"]
  );

  const minimum = Number(
    settings["Attendance Minimum Percentage"] ||
    EI_CONFIG.DEFAULT_MINIMUM_ATTENDANCE
  );

  if (!totalMinutes) {
    throw new Error(
      "Webinar Duration is not configured as valid minutes."
    );
  }

  if (!isFinite(minimum) || minimum < 0 || minimum > 100) {
    throw new Error("Invalid minimum attendance percentage.");
  }

  const registrations = getSheetTable_(
    ss.getSheetByName(EI_CONFIG.REGISTRATION_SHEET)
  );

  const attendance = getSheetTable_(
    ss.getSheetByName(EI_CONFIG.ATTENDANCE_SHEET)
  );

  const certificates = getSheetTable_(
    ss.getSheetByName(EI_CONFIG.CERTIFICATES_SHEET)
  );

  requireSheetColumns_(
    registrations,
    [
      "Registration ID",
      "Full Name",
      "Email Address",
      "Registration Status"
    ],
    EI_CONFIG.REGISTRATION_SHEET
  );

  requireSheetColumns_(
    attendance,
    [
      "Registration ID",
      "Attendance Status",
      "Duration (Minutes)",
      "Certificate Eligibility",
      "Verified By"
    ],
    EI_CONFIG.ATTENDANCE_SHEET
  );

  requireSheetColumns_(
    certificates,
    ["Registration ID"],
    EI_CONFIG.CERTIFICATES_SHEET
  );

  const issued = new Set(
    certificates.rows.map(row =>
      String(
        row[certificates.index["Registration ID"]] || ""
      ).trim()
    ).filter(Boolean)
  );

  const attendanceById = new Map();

  attendance.rows.forEach(row => {
    const id = String(
      row[attendance.index["Registration ID"]] || ""
    ).trim();

    if (!id) return;

    if (!attendanceById.has(id)) {
      attendanceById.set(id, []);
    }

    attendanceById.get(id).push(row);
  });

  const summary = {
    registered: 0,
    alreadyIssued: 0,
    missingAttendance: 0,
    duplicateAttendance: 0,
    unverified: 0,
    belowThreshold: 0,
    eligible: 0
  };

  registrations.rows.forEach(row => {
    const id = String(
      row[registrations.index["Registration ID"]] || ""
    ).trim();

    const status = String(
      row[registrations.index["Registration Status"]] || ""
    ).trim().toUpperCase();

    if (!id || status !== "REGISTERED") return;

    summary.registered++;

    if (/TEST/i.test(id)) return;

    if (issued.has(id)) {
      summary.alreadyIssued++;
      return;
    }

    const records = attendanceById.get(id) || [];

    if (!records.length) {
      summary.missingAttendance++;
      Logger.log(id + " | PENDING: ATTENDANCE MISSING");
      return;
    }

    if (records.length !== 1) {
      summary.duplicateAttendance++;
      Logger.log(id + " | BLOCKED: MULTIPLE ATTENDANCE ROWS");
      return;
    }

    const record = records[0];

    const attendanceStatus = String(
      record[attendance.index["Attendance Status"]] || ""
    ).trim().toUpperCase();

    const eligibility = String(
      record[attendance.index["Certificate Eligibility"]] || ""
    ).trim().toUpperCase();

    const verifiedBy = String(
      record[attendance.index["Verified By"]] || ""
    ).trim();

    if (
      attendanceStatus !== "PRESENT" ||
      eligibility !== "VERIFIED ATTENDANCE" ||
      !verifiedBy
    ) {
      summary.unverified++;
      Logger.log(id + " | BLOCKED: ATTENDANCE NOT VERIFIED");
      return;
    }

    const percentage = calculateCertificateAttendance_(
      record[attendance.index["Duration (Minutes)"]],
      totalMinutes
    );

    if (percentage === null) {
      summary.unverified++;
      Logger.log(id + " | BLOCKED: INVALID DURATION");
      return;
    }

    if (percentage + 1e-9 < minimum) {
      summary.belowThreshold++;
      Logger.log(
        id + " | NOT ELIGIBLE: " + percentage.toFixed(1) + "%"
      );
      return;
    }

    summary.eligible++;

    Logger.log(
      id + " | ELIGIBLE: " + percentage.toFixed(1) + "%"
    );
  });

  Logger.log("===== CERTIFICATE DRY RUN SUMMARY =====");
  Logger.log(JSON.stringify(summary));
  Logger.log(
    "NO CERTIFICATE COPIES CREATED | NO PDF | NO EMAIL | NO SHEET CHANGES"
  );
}


// ============================================================
// PRODUCTION CERTIFICATE GENERATION
// Run only after webinar attendance has been entered and verified.
// Settings: Certificate System Status must be ENABLED.
// ============================================================

function runCertificateAutomation() {
  const lock = LockService.getScriptLock();

  if (!lock.tryLock(30000)) {
    throw new Error(
      "Another certificate process is already running."
    );
  }

  try {
    const ss = SpreadsheetApp.openById(EI_CONFIG.SPREADSHEET_ID);
    const settings = getWebinarSettings_();

    if (
      String(settings["Certificate System Status"] || "")
        .trim()
        .toUpperCase() !== "ENABLED"
    ) {
      Logger.log(
        "STOPPED: Certificate System Status is not ENABLED. " +
        "No files or sheet data changed."
      );
      return;
    }

    const webinarDate = settings["Webinar Date"];

    if (
      !(webinarDate instanceof Date) ||
      isNaN(webinarDate.getTime())
    ) {
      throw new Error("Set a valid Webinar Date in Settings.");
    }

    const webinarTitle = String(
      settings["Webinar Name"] || ""
    ).trim();

    if (!webinarTitle) {
      throw new Error("Webinar Name is missing.");
    }

    const totalMinutes = parseCertificateDurationMinutes_(
      settings["Duration"]
    );

    if (!totalMinutes) {
      throw new Error(
        "Set a valid webinar Duration in minutes in Settings."
      );
    }

    const minimum = Number(
      settings["Attendance Minimum Percentage"] ||
      EI_CONFIG.DEFAULT_MINIMUM_ATTENDANCE
    );

    if (!isFinite(minimum) || minimum < 0 || minimum > 100) {
      throw new Error(
        "Attendance Minimum Percentage must be between 0 and 100."
      );
    }

    const timezone = String(
      settings["Time Zone"] || EI_CONFIG.TIME_ZONE
    );

    const issueDate = new Date();

    const registrationsSheet = ss.getSheetByName(
      EI_CONFIG.REGISTRATION_SHEET
    );

    const attendanceSheet = ss.getSheetByName(
      EI_CONFIG.ATTENDANCE_SHEET
    );

    const certificatesSheet = ss.getSheetByName(
      EI_CONFIG.CERTIFICATES_SHEET
    );

    if (
      !registrationsSheet ||
      !attendanceSheet ||
      !certificatesSheet
    ) {
      throw new Error(
        "Registrations, Attendance, or Certificates sheet is missing."
      );
    }

    const registrations = getSheetTable_(registrationsSheet);
    const attendance = getSheetTable_(attendanceSheet);
    const certificates = getSheetTable_(certificatesSheet);

    requireSheetColumns_(
      registrations,
      [
        "Registration ID",
        "Email Address",
        "Full Name",
        "Registration Status"
      ],
      EI_CONFIG.REGISTRATION_SHEET
    );

    requireSheetColumns_(
      attendance,
      [
        "Registration ID",
        "Attendance Status",
        "Duration (Minutes)",
        "Certificate Eligibility",
        "Verified By"
      ],
      EI_CONFIG.ATTENDANCE_SHEET
    );

    requireSheetColumns_(
      certificates,
      [
        "Certificate ID",
        "Registration ID",
        "Participant Name",
        "Email Address",
        "Webinar Title",
        "Issue Date",
        "Certificate Status",
        "PDF Link",
        "Email Delivery Status",
        "Email Sent At",
        "Error Details"
      ],
      EI_CONFIG.CERTIFICATES_SHEET
    );

    // Validate approved template and QR before creating files.
    validateApprovedCertificateTemplate_();

    const issuedRegistrationIds = new Set(
      certificates.rows.map(row =>
        String(
          row[certificates.index["Registration ID"]] || ""
        ).trim()
      ).filter(Boolean)
    );

    const attendanceById = new Map();

    attendance.rows.forEach(row => {
      const id = String(
        row[attendance.index["Registration ID"]] || ""
      ).trim();

      if (!id) return;

      if (!attendanceById.has(id)) {
        attendanceById.set(id, []);
      }

      attendanceById.get(id).push(row);
    });

    const dateKey = formatDate_(
      issueDate,
      "yyyyMMdd",
      timezone
    );

    const sequencePattern = new RegExp(
      "^EIH-PCB-" + dateKey + "-(\\d+)$"
    );

    let sequence = 0;

    certificates.rows.forEach(row => {
      const id = String(
        row[certificates.index["Certificate ID"]] || ""
      ).trim();

      const match = id.match(sequencePattern);

      if (match) {
        sequence = Math.max(sequence, Number(match[1]));
      }
    });

    const eligible = [];

    const summary = {
      testSkipped: 0,
      alreadyIssued: 0,
      missingAttendance: 0,
      duplicateAttendance: 0,
      unverified: 0,
      belowThreshold: 0,
      eligible: 0
    };

    registrations.rows.forEach(row => {
      const registrationId = String(
        row[registrations.index["Registration ID"]] || ""
      ).trim();

      const status = String(
        row[registrations.index["Registration Status"]] || ""
      ).trim().toUpperCase();

      if (!registrationId || status !== "REGISTERED") return;

      if (/TEST/i.test(registrationId)) {
        summary.testSkipped++;
        return;
      }

      if (issuedRegistrationIds.has(registrationId)) {
        summary.alreadyIssued++;
        return;
      }

      const records = attendanceById.get(registrationId) || [];

      if (!records.length) {
        summary.missingAttendance++;
        return;
      }

      if (records.length !== 1) {
        summary.duplicateAttendance++;
        return;
      }

      const record = records[0];

      const attendanceStatus = String(
        record[attendance.index["Attendance Status"]] || ""
      ).trim().toUpperCase();

      const eligibilityStatus = String(
        record[attendance.index["Certificate Eligibility"]] || ""
      ).trim().toUpperCase();

      const verifiedBy = String(
        record[attendance.index["Verified By"]] || ""
      ).trim();

      if (
        attendanceStatus !== "PRESENT" ||
        eligibilityStatus !== "VERIFIED ATTENDANCE" ||
        !verifiedBy
      ) {
        summary.unverified++;
        return;
      }

      const percentage = calculateCertificateAttendance_(
        record[attendance.index["Duration (Minutes)"]],
        totalMinutes
      );

      if (percentage === null) {
        summary.unverified++;
        return;
      }

      if (percentage + 1e-9 < minimum) {
        summary.belowThreshold++;
        return;
      }

      const name = String(
        row[registrations.index["Full Name"]] || ""
      ).trim();

      const email = String(
        row[registrations.index["Email Address"]] || ""
      ).trim().toLowerCase();

      if (!name || !email) {
        summary.unverified++;
        Logger.log(
          registrationId + " | BLOCKED: NAME OR EMAIL MISSING"
        );
        return;
      }

      eligible.push({
        registrationId: registrationId,
        name: name,
        email: email,
        percentage: percentage
      });
    });

    summary.eligible = eligible.length;

    Logger.log("===== CERTIFICATE ELIGIBILITY SUMMARY =====");
    Logger.log(JSON.stringify(summary));

    if (!eligible.length) {
      Logger.log("NO CERTIFICATES TO GENERATE.");
      return;
    }

    eligible.forEach(person => {
      let copyFile = null;
      let pdfFile = null;
      let presentation = null;

      try {
        sequence++;

        const certificateId = "EIH-PCB-" + dateKey + "-" +
          String(sequence).padStart(4, "0");

        const fileBaseName =
          "EI House Certificate - " +
          person.name + " - " + certificateId;

        // Copy approved working template, never the original master.
        copyFile = DriveApp
          .getFileById(EI_CONFIG.APPROVED_CERTIFICATE_TEMPLATE_ID)
          .makeCopy(fileBaseName);

        presentation = SlidesApp.openById(copyFile.getId());

        const slides = presentation.getSlides();

        if (slides.length !== 1) {
          throw new Error(
            "Participant certificate copy must contain exactly one slide."
          );
        }

        const slide = slides[0];

        // Replace text only. Preserve approved design and website QR.
        setCertificateText_(slide, "p1_i51", person.name);
        setCertificateText_(slide, "p1_i53", webinarTitle);

        setCertificateText_(
          slide,
          "p1_i54",
          formatDate_(webinarDate, "dd MMMM yyyy", timezone)
        );

        setCertificateText_(
          slide,
          "p1_i26",
          person.percentage.toFixed(1) + "%"
        );

        setCertificateText_(
          slide,
          "p1_i44",
          certificateId
        );

        setCertificateText_(
          slide,
          "p1_i22",
          "ISSUE DATE: " +
          formatDate_(issueDate, "dd MMMM yyyy", timezone)
        );

        presentation.saveAndClose();
        presentation = null;

        Utilities.sleep(800);

        const pdfBlob = DriveApp
          .getFileById(copyFile.getId())
          .getAs(MimeType.PDF)
          .setName(fileBaseName + ".pdf");

        pdfFile = DriveApp.createFile(pdfBlob);

        // Record only after PDF creation succeeds.
        certificatesSheet.appendRow([
          certificateId,
          person.registrationId,
          person.name,
          person.email,
          webinarTitle,
          issueDate,
          "ISSUED",
          pdfFile.getUrl(),
          "NOT SENT",
          "",
          ""
        ]);

        issuedRegistrationIds.add(person.registrationId);

        Logger.log("CERTIFICATE CREATED: " + certificateId);
        Logger.log("PARTICIPANT: " + person.name);
        Logger.log(
          "ATTENDANCE: " + person.percentage.toFixed(1) + "%"
        );
        Logger.log("PDF: " + pdfFile.getUrl());
        Logger.log("QR: " + EI_CONFIG.WEBSITE_URL);
        Logger.log("CERTIFICATE EMAIL: NOT SENT");

      } catch (error) {
        if (presentation) {
          try {
            presentation.saveAndClose();
          } catch (ignored) {}
        }

        if (pdfFile) {
          try {
            pdfFile.setTrashed(true);
          } catch (ignored) {}
        }

        if (copyFile) {
          try {
            copyFile.setTrashed(true);
          } catch (ignored) {}
        }

        Logger.log(
          "GENERATION FAILED | " +
          person.registrationId + " | " +
          String(error.message || error)
        );
      }
    });

    SpreadsheetApp.flush();

    Logger.log("CERTIFICATE AUTOMATION COMPLETED.");

    Logger.log(
      "APPROVED TEMPLATE USED: " +
      EI_CONFIG.APPROVED_CERTIFICATE_TEMPLATE_ID
    );

    Logger.log("ORIGINAL MASTER: NOT MODIFIED.");
    Logger.log("CERTIFICATE DESIGN 2: NOT ACCESSED.");
    Logger.log("CERTIFICATE EMAILS: NOT SENT.");

  } finally {
    lock.releaseLock();
  }
}


// ============================================================
// READINESS AUDIT
// Read-only: does not create files or change spreadsheet data.
// ============================================================

function auditCertificateAutomationReadiness() {
  const ss = SpreadsheetApp.openById(EI_CONFIG.SPREADSHEET_ID);
  const settings = getWebinarSettings_();

  let blocked = 0;

  const check = (name, ok, detail) => {
    Logger.log(
      (ok ? "PASS" : "BLOCKED") +
      " | " + name + " | " + detail
    );

    if (!ok) blocked++;
  };

  check(
    "Webinar Name",
    !!String(settings["Webinar Name"] || "").trim(),
    String(settings["Webinar Name"] || "MISSING")
  );

  const date = settings["Webinar Date"];

  check(
    "Webinar Date",
    date instanceof Date && !isNaN(date.getTime()),
    date instanceof Date && !isNaN(date.getTime())
      ? formatDate_(date, "dd MMM yyyy")
      : "NOT CONFIGURED"
  );

  const duration = parseCertificateDurationMinutes_(
    settings["Duration"]
  );

  check(
    "Webinar Duration",
    duration !== null,
    duration === null
      ? String(settings["Duration"] || "NOT CONFIGURED")
      : duration + " minutes"
  );

  check(
    "Minimum Attendance",
    Number(settings["Attendance Minimum Percentage"]) === 75,
    String(settings["Attendance Minimum Percentage"] || "MISSING") + "%"
  );

  check(
    "Certificate System Disabled",
    String(settings["Certificate System Status"] || "")
      .trim()
      .toUpperCase() === "DISABLED",
    String(settings["Certificate System Status"] || "MISSING")
  );

  const expectedSheets = [
    [
      EI_CONFIG.REGISTRATION_SHEET,
      [
        "Registration ID",
        "Registration Timestamp",
        "Email Address",
        "Full Name",
        "WhatsApp Number",
        "City & State with Country",
        "Academic / Professional Status",
        "Educational Stream / Discipline",
        "PCB Design Experience",
        "Registration Status",
        "Confirmation Email Status",
        "Community Invitation Status"
      ]
    ],
    [
      EI_CONFIG.ATTENDANCE_SHEET,
      [
        "Registration ID",
        "Email Address",
        "Full Name",
        "Attendance Status",
        "Join Time",
        "Leave Time",
        "Duration (Minutes)",
        "Certificate Eligibility",
        "Verified By",
        "Remarks"
      ]
    ],
    [
      EI_CONFIG.CERTIFICATES_SHEET,
      [
        "Certificate ID",
        "Registration ID",
        "Participant Name",
        "Email Address",
        "Webinar Title",
        "Issue Date",
        "Certificate Status",
        "PDF Link",
        "Email Delivery Status",
        "Email Sent At",
        "Error Details"
      ]
    ]
  ];

  expectedSheets.forEach(([sheetName, expected]) => {
    const sheet = ss.getSheetByName(sheetName);

    if (!sheet) {
      check(sheetName + " sheet", false, "Missing");
      return;
    }

    const actual = sheet.getRange(
      1, 1, 1, expected.length
    ).getDisplayValues()[0].map(value => String(value).trim());

    const ok = expected.every(
      (header, i) => actual[i] === header
    );

    check(
      sheetName + " headers",
      ok,
      ok
        ? "Expected headers confirmed"
        : "Header mismatch; compare with existing sheet"
    );
  });

  const registrationsSheet = ss.getSheetByName(
    EI_CONFIG.REGISTRATION_SHEET
  );

  const attendanceSheet = ss.getSheetByName(
    EI_CONFIG.ATTENDANCE_SHEET
  );

  const certificatesSheet = ss.getSheetByName(
    EI_CONFIG.CERTIFICATES_SHEET
  );

  if (
    registrationsSheet &&
    attendanceSheet &&
    certificatesSheet
  ) {
    const reg = getSheetTable_(registrationsSheet);

    const registered = reg.rows.filter(row =>
      String(
        row[reg.index["Registration Status"]] || ""
      ).trim().toUpperCase() === "REGISTERED"
    ).length;

    Logger.log("Registered participants: " + registered);

    Logger.log(
      "Attendance rows: " +
      Math.max(0, attendanceSheet.getLastRow() - 1)
    );

    Logger.log(
      "Certificate rows: " +
      Math.max(0, certificatesSheet.getLastRow() - 1)
    );
  }

  try {
    validateApprovedCertificateTemplate_();

    check(
      "Approved certificate template + website QR",
      true,
      EI_CONFIG.APPROVED_CERTIFICATE_TEMPLATE_ID
    );

  } catch (error) {
    check(
      "Approved certificate template + website QR",
      false,
      error.message
    );
  }

  // Original master is only opened for read-only verification.
  try {
    const master = SlidesApp.openById(
      EI_CONFIG.ORIGINAL_MASTER_CERTIFICATE_ID
    );

    check(
      "Original Master Certificate 1",
      master.getSlides().length === 1,
      "Read-only access; no edits"
    );

  } catch (error) {
    check(
      "Original Master Certificate 1",
      false,
      error.message
    );
  }

  Logger.log("===== READINESS AUDIT SUMMARY =====");
  Logger.log("Blocked checks: " + blocked);

  Logger.log(
    blocked === 0
      ? "STRUCTURE READY; GENERATION STILL REQUIRES VERIFIED ATTENDANCE AND ENABLED STATUS."
      : "RESOLVE BLOCKED ITEMS BEFORE PRODUCTION."
  );

  Logger.log(
    "NO SHEET DATA MODIFIED | NO FILE CREATED | NO EMAIL SENT"
  );
}


// ============================================================
// ATTENDANCE CALCULATION TEST
// ============================================================

function testCertificateAttendanceCalculations() {
  const total = 60;
  const minimum = 75;

  const tests = [
    { attended: 30, expected: "NOT ELIGIBLE" },
    { attended: 44, expected: "NOT ELIGIBLE" },
    { attended: 45, expected: "ELIGIBLE" },
    { attended: 55, expected: "ELIGIBLE" },
    { attended: 60, expected: "ELIGIBLE" }
  ];

  let passed = 0;

  tests.forEach(test => {
    const percentage = calculateCertificateAttendance_(
      test.attended,
      total
    );

    const result =
      percentage !== null && percentage >= minimum
        ? "ELIGIBLE"
        : "NOT ELIGIBLE";

    const ok = result === test.expected;

    Logger.log(
      (ok ? "PASS" : "FAIL") +
      " | " + test.attended + "/" + total +
      " minutes | " + percentage.toFixed(1) +
      "% | " + result
    );

    if (ok) passed++;
  });

  Logger.log(
    "RESULT: " + passed + "/" + tests.length + " PASSED"
  );

  Logger.log("NO SPREADSHEET OR DRIVE CHANGES");
}
function setupWebinarAttendanceRecords() {
  const ss = SpreadsheetApp.openById(EI_CONFIG.SPREADSHEET_ID);

  const registrationsSheet = ss.getSheetByName(EI_CONFIG.REGISTRATION_SHEET);
  const attendanceSheet = ss.getSheetByName(EI_CONFIG.ATTENDANCE_SHEET);

  if (!registrationsSheet || !attendanceSheet) {
    throw new Error("Registrations or Attendance sheet not found.");
  }

  const registrations = getSheetTable_(registrationsSheet);
  const attendance = getSheetTable_(attendanceSheet);

  requireSheetColumns_(registrations, [
    "Registration ID",
    "Email Address",
    "Full Name",
    "Registration Status"
  ], "Registrations");

  const requiredHeaders = [
    "Registration ID",
    "Email Address",
    "Full Name",
    "Attendance Status",
    "Join Time",
    "Leave Time",
    "Duration (Minutes)",
    "Certificate Eligibility",
    "Verified By",
    "Remarks"
  ];

  requireSheetColumns_(attendance, requiredHeaders, "Attendance");

  const existingIds = new Set(
    attendance.rows
      .map(row => String(row[attendance.index["Registration ID"]] || "").trim())
      .filter(Boolean)
  );

  const newRows = [];

  registrations.rows.forEach(row => {
    const id = String(row[registrations.index["Registration ID"]] || "").trim();
    const status = String(row[registrations.index["Registration Status"]] || "")
      .trim().toUpperCase();

    if (!id || status !== "REGISTERED" || /TEST/i.test(id)) return;
    if (existingIds.has(id)) return;

    const newRecord = new Array(attendance.headers.length).fill("");

    newRecord[attendance.index["Registration ID"]] = id;
    newRecord[attendance.index["Email Address"]] =
      row[registrations.index["Email Address"]];
    newRecord[attendance.index["Full Name"]] =
      row[registrations.index["Full Name"]];
    newRecord[attendance.index["Attendance Status"]] = "PENDING";
    newRecord[attendance.index["Certificate Eligibility"]] =
      "PENDING VERIFICATION";
    newRecord[attendance.index["Remarks"]] = "Awaiting webinar attendance";

    newRows.push(newRecord);
    existingIds.add(id);
  });

  if (newRows.length > 0) {
    attendanceSheet
      .getRange(
        attendanceSheet.getLastRow() + 1,
        1,
        newRows.length,
        attendance.headers.length
      )
      .setValues(newRows);
  }

  Logger.log("===== ATTENDANCE SETUP SUMMARY =====");
  Logger.log("New attendance records created: " + newRows.length);
  Logger.log("Existing records preserved: YES");
  Logger.log("Duplicate records created: NO");
  Logger.log("Registered participants already present: " +
    (registrations.rows.filter(row =>
      String(row[registrations.index["Registration Status"]] || "")
        .trim().toUpperCase() === "REGISTERED" &&
      existingIds.has(String(row[registrations.index["Registration ID"]] || "").trim())
    ).length - newRows.length)
  );
  Logger.log("ATTENDANCE SETUP COMPLETED.");
}
function calculateWebinarAttendanceDurations() {
  const ss = SpreadsheetApp.openById(EI_CONFIG.SPREADSHEET_ID);
  const sheet = ss.getSheetByName(EI_CONFIG.ATTENDANCE_SHEET);

  if (!sheet) throw new Error("Attendance sheet not found.");

  const settings = getWebinarSettings_();
  const totalMinutes = parseCertificateDurationMinutes_(settings["Duration"]);
  const minimum = Number(
    settings["Attendance Minimum Percentage"] ||
    EI_CONFIG.DEFAULT_MINIMUM_ATTENDANCE
  );

  if (!totalMinutes) throw new Error("Invalid webinar duration.");
  if (!isFinite(minimum) || minimum < 0 || minimum > 100) {
    throw new Error("Invalid attendance minimum percentage.");
  }

  const table = getSheetTable_(sheet);

  requireSheetColumns_(table, [
    "Registration ID",
    "Attendance Status",
    "Join Time",
    "Leave Time",
    "Duration (Minutes)",
    "Certificate Eligibility",
    "Remarks"
  ], EI_CONFIG.ATTENDANCE_SHEET);

  let calculated = 0;
  let pending = 0;
  let blocked = 0;

  table.rows.forEach((row, index) => {
    const rowNumber = index + 2;
    const id = String(row[table.index["Registration ID"]] || "").trim();

    if (!id) return;

    const join = row[table.index["Join Time"]];
    const leave = row[table.index["Leave Time"]];

    if (!(join instanceof Date) || isNaN(join.getTime()) ||
        !(leave instanceof Date) || isNaN(leave.getTime())) {
      pending++;
      Logger.log(id + " | PENDING: Join/Leave time missing or invalid");
      return;
    }

    let minutes = (leave.getTime() - join.getTime()) / 60000;

    // Support a session crossing midnight.
    if (minutes < 0) minutes += 24 * 60;

    minutes = Math.round(minutes);

    if (minutes <= 0 || minutes > totalMinutes) {
      blocked++;
      Logger.log(id + " | BLOCKED: Invalid duration " + minutes);
      return;
    }

    const percentage = minutes / totalMinutes * 100;
    const preliminary = percentage + 1e-9 >= minimum
      ? "PRELIMINARILY ELIGIBLE"
      : "NOT ELIGIBLE";

    sheet.getRange(rowNumber, table.index["Duration (Minutes)"] + 1)
      .setValue(minutes);

    sheet.getRange(rowNumber, table.index["Attendance Status"] + 1)
      .setValue("PRESENT");

    sheet.getRange(rowNumber, table.index["Certificate Eligibility"] + 1)
      .setValue("PENDING VERIFICATION");

    if (!String(row[table.index["Remarks"]] || "").trim()) {
      sheet.getRange(rowNumber, table.index["Remarks"] + 1)
        .setValue(preliminary + " | Awaiting organizer verification");
    }

    calculated++;

    Logger.log(
      id + " | " + minutes + "/" + totalMinutes +
      " minutes | " + percentage.toFixed(1) +
      "% | " + preliminary
    );
  });

  Logger.log("===== ATTENDANCE CALCULATION SUMMARY =====");
  Logger.log("Calculated: " + calculated);
  Logger.log("Pending: " + pending);
  Logger.log("Blocked: " + blocked);
  Logger.log("Minimum attendance: " + minimum + "%");
  Logger.log("Organizer verification still required.");
}

/**
 * EI HOUSE | PRODUCTION WEBINAR REMINDERS
 * 3 Days Before | 1 Day Before | 1 Hour Before
 * Resend API | Email Logs | Duplicate Protection
 */

function setupWebinarReminderTriggers() {
  const settings = getWebinarSettings_();
  const parsedWindow = parseWebinarEndTimestamp_(settings);

  if (!parsedWindow.ok) {
    throw new Error("Cannot install reminder dispatcher: " + parsedWindow.reason);
  }

  const now = new Date();
  if (now.getTime() >= parsedWindow.endMs) {
    throw new Error("Webinar end time has already passed.");
  }

  const reminderHandlers = {
    sendWebinarReminder3Days_: true,
    sendWebinarReminder1Day_: true,
    sendWebinarReminder1Hour_: true,
    dispatchWebinarReminders_: true
  };

  // Snapshot existing reminder triggers before creating the recurring dispatcher
  // so there is never an interval with zero functioning reminder triggers.
  const previousTriggers = ScriptApp.getProjectTriggers().filter(trigger =>
    Boolean(reminderHandlers[trigger.getHandlerFunction()])
  );

  ScriptApp.newTrigger("dispatchWebinarReminders_")
    .timeBased()
    .everyMinutes(5)
    .create();

  const dispatcherInstalled = ScriptApp.getProjectTriggers().some(trigger =>
    trigger.getHandlerFunction() === "dispatchWebinarReminders_"
  );

  if (!dispatcherInstalled) {
    throw new Error("Failed to verify recurring reminder dispatcher trigger installation.");
  }

  // Only remove old reminder triggers after the new recurring dispatcher is verified.
  // Never touch handleNewRegistration or handleCertificateAutomationEdit, and
  // IMPORTANT: Never clear EI_REMINDER_SENT_ properties here (preserves duplicate protection).
  previousTriggers.forEach(trigger => {
    ScriptApp.deleteTrigger(trigger);
  });

  Logger.log(
    "SUCCESS: 5-minute recurring reminder dispatcher installed; legacy one-time reminder triggers removed: " +
    previousTriggers.length
  );
}


const REMINDER_STAGE_CONFIGS_ = Object.freeze({
  "3_DAYS": Object.freeze({
    stage: "3_DAYS",
    headline: "Your webinar is in 3 days!",
    startOffsetMs: 3 * 86400000,
    expiryOffsetMs: 1 * 86400000,
    useWebinarEndForExpiry: false
  }),
  "1_DAY": Object.freeze({
    stage: "1_DAY",
    headline: "Your webinar is tomorrow!",
    startOffsetMs: 1 * 86400000,
    expiryOffsetMs: 3600000,
    useWebinarEndForExpiry: false
  }),
  "1_HOUR": Object.freeze({
    stage: "1_HOUR",
    headline: "Your webinar starts in 1 hour!",
    startOffsetMs: 3600000,
    expiryOffsetMs: 0,
    useWebinarEndForExpiry: true
  })
});


function getReminderStageConfig_(stage) {
  if (typeof stage !== "string") return null;
  var key = stage.trim();
  if (!key || !Object.prototype.hasOwnProperty.call(REMINDER_STAGE_CONFIGS_, key)) {
    return null;
  }
  return REMINDER_STAGE_CONFIGS_[key];
}


function isValidIstTimeZoneValue_(rawTz) {
  var tz = String(rawTz || "").trim().toLowerCase();
  return tz === "asia/kolkata" || tz === "asia/calcutta";
}


function resolveValidIstTimeZone_(settings, options) {
  var opts = options && typeof options === "object" ? options : {};
  if (!isValidIstTimeZoneValue_(EI_CONFIG && EI_CONFIG.TIME_ZONE)) {
    return { ok: false, reason: "MISSING_OR_INVALID_TIMEZONE" };
  }
  if (typeof Session !== "undefined" && Session && typeof Session.getScriptTimeZone === "function") {
    if (!isValidIstTimeZoneValue_(Session.getScriptTimeZone())) {
      return { ok: false, reason: "MISSING_OR_INVALID_TIMEZONE" };
    }
  }
  if (opts.timeZone !== undefined && !isValidIstTimeZoneValue_(opts.timeZone)) {
    return { ok: false, reason: "MISSING_OR_INVALID_TIMEZONE" };
  }
  var hasTzKey = settings && (
    Object.prototype.hasOwnProperty.call(settings, "Time Zone") ||
    Object.prototype.hasOwnProperty.call(settings, "Timezone")
  );
  if (hasTzKey || opts.requireSettingsTimeZone === true) {
    var rawSettingsTz = settings["Time Zone"] !== undefined ? settings["Time Zone"] : settings["Timezone"];
    if (!isValidIstTimeZoneValue_(rawSettingsTz)) {
      return { ok: false, reason: "MISSING_OR_INVALID_TIMEZONE" };
    }
  }
  return { ok: true, timeZone: "Asia/Kolkata" };
}


function sendWebinarReminder3Days_(options) {
  return sendWebinarReminder_("3_DAYS", "Your webinar is in 3 days!", options);
}


function sendWebinarReminder1Day_(options) {
  return sendWebinarReminder_("1_DAY", "Your webinar is tomorrow!", options);
}


function sendWebinarReminder1Hour_(options) {
  return sendWebinarReminder_("1_HOUR", "Your webinar starts in 1 hour!", options);
}


function sendWebinarReminderDryRun3Days_(options) {
  var opts = options && typeof options === "object" ? Object.assign({}, options, { dryRun: true }) : { dryRun: true };
  return sendWebinarReminder_("3_DAYS", "Your webinar is in 3 days!", opts);
}


function sendWebinarReminderDryRun1Day_(options) {
  var opts = options && typeof options === "object" ? Object.assign({}, options, { dryRun: true }) : { dryRun: true };
  return sendWebinarReminder_("1_DAY", "Your webinar is tomorrow!", opts);
}


function sendWebinarReminderDryRun1Hour_(options) {
  var opts = options && typeof options === "object" ? Object.assign({}, options, { dryRun: true }) : { dryRun: true };
  return sendWebinarReminder_("1_HOUR", "Your webinar starts in 1 hour!", opts);
}


function dispatchWebinarReminders_(options) {
  var opts = options && typeof options === "object" ? options : {};
  var dryRun = opts.dryRun === true;
  var lock = LockService.getScriptLock();

  if (!lock.tryLock(30000)) {
    Logger.log("REMINDER DISPATCHER SKIPPED | Lock acquisition failed.");
    return {
      ok: false,
      aborted: true,
      dryRun: dryRun,
      code: "LOCK_ACQUISITION_FAILED",
      message: "Another reminder process holds the script lock.",
      stages: {},
      totalIntendedCount: 0,
      totalAccepted: 0,
      totalFailed: 0
    };
  }

  try {
    var settings = getWebinarSettings_();
    var cutoff = evaluateReminderCutoff_(settings, opts.referenceNow, opts);
    if (!cutoff.allowed) {
      Logger.log("REMINDER DISPATCHER ABORTED | DryRun: " + dryRun + " | " + cutoff.code);
      return {
        ok: false,
        aborted: true,
        dryRun: dryRun,
        code: cutoff.code,
        message: cutoff.message,
        stages: {},
        totalIntendedCount: 0,
        totalAccepted: 0,
        totalFailed: 0
      };
    }

    var stageOrder = ["3_DAYS", "1_DAY", "1_HOUR"];
    var stages = {};
    var totalIntendedCount = 0;
    var totalAccepted = 0;
    var totalFailed = 0;

    for (var i = 0; i < stageOrder.length; i++) {
      var st = stageOrder[i];
      var cfg = REMINDER_STAGE_CONFIGS_[st];
      var res = sendWebinarReminderLocked_(
        cfg.stage,
        cfg.headline,
        Object.assign({}, opts, { _settings: settings })
      );
      stages[st] = res;
      totalIntendedCount += Number(res.intendedCount || 0);
      totalAccepted += Number(res.accepted || 0);
      totalFailed += Number(res.failed || 0);
    }

    return {
      ok: true,
      aborted: false,
      dryRun: dryRun,
      code: dryRun ? "DISPATCH_DRY_RUN_COMPLETED" : "DISPATCH_COMPLETED",
      stages: stages,
      totalIntendedCount: totalIntendedCount,
      totalAccepted: totalAccepted,
      totalFailed: totalFailed
    };
  } finally {
    lock.releaseLock();
  }
}


function isValidReminderEmail_(email) {
  if (typeof email !== "string") return false;
  var trimmed = email.trim();
  if (!trimmed || trimmed.length > 254) return false;
  return /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(trimmed);
}


function parseWebinarDateYmdIst_(rawDate, timeZone) {
  if (rawDate === null || rawDate === undefined || rawDate === "") {
    return null;
  }
  var tz = timeZone || EI_CONFIG.TIME_ZONE || "Asia/Kolkata";
  if (rawDate instanceof Date) {
    if (isNaN(rawDate.getTime())) return null;
    return Utilities.formatDate(rawDate, tz, "yyyy-MM-dd");
  }
  var str = String(rawDate).trim();
  if (!str || /to be decided|tbd|not set|announced/i.test(str)) {
    return null;
  }
  var isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
  if (isoMatch) {
    var y = Number(isoMatch[1]);
    var m = Number(isoMatch[2]);
    var d = Number(isoMatch[3]);
    var probe = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    if (probe.getUTCFullYear() === y && probe.getUTCMonth() === m - 1 && probe.getUTCDate() === d) {
      return isoMatch[1] + "-" + isoMatch[2] + "-" + isoMatch[3];
    }
    return null;
  }
  var dmyMatch = /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/.exec(str);
  if (dmyMatch) {
    var monthMap = {
      jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3,
      apr: 4, april: 4, may: 5, jun: 6, june: 6,
      jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9, september: 9,
      oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12
    };
    var mon = monthMap[dmyMatch[2].toLowerCase()];
    var dayNum = Number(dmyMatch[1]);
    var yrNum = Number(dmyMatch[3]);
    if (mon) {
      var check = new Date(Date.UTC(yrNum, mon - 1, dayNum, 12, 0, 0));
      if (check.getUTCFullYear() === yrNum && check.getUTCMonth() === mon - 1 && check.getUTCDate() === dayNum) {
        return String(yrNum) + "-" + String(mon).padStart(2, "0") + "-" + String(dayNum).padStart(2, "0");
      }
    }
    return null;
  }
  var slashMatch = /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/.exec(str);
  if (slashMatch) {
    var dd = Number(slashMatch[1]);
    var mm = Number(slashMatch[2]);
    var yyyy = Number(slashMatch[3]);
    var slashDate = new Date(Date.UTC(yyyy, mm - 1, dd, 12, 0, 0));
    if (slashDate.getUTCFullYear() === yyyy && slashDate.getUTCMonth() === mm - 1 && slashDate.getUTCDate() === dd) {
      return String(yyyy) + "-" + String(mm).padStart(2, "0") + "-" + String(dd).padStart(2, "0");
    }
  }
  return null;
}


function parseWebinarStartTime24h_(rawTime, timeZone) {
  if (rawTime === null || rawTime === undefined || rawTime === "") {
    return null;
  }
  var tz = timeZone || EI_CONFIG.TIME_ZONE || "Asia/Kolkata";
  if (rawTime instanceof Date) {
    if (isNaN(rawTime.getTime())) return null;
    var hhMm = Utilities.formatDate(rawTime, tz, "HH:mm").split(":");
    return { hour24: Number(hhMm[0]), minute: Number(hhMm[1]), formatted: Utilities.formatDate(rawTime, tz, "h:mm a") };
  }
  var str = String(rawTime).trim();
  if (!str || /to be decided|tbd|not set|announced/i.test(str)) {
    return null;
  }
  var match = /^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?(?:\s*IST)?$/i.exec(str);
  if (!match) return null;

  var hour = Number(match[1]);
  var minute = match[2] !== undefined ? Number(match[2]) : 0;
  var meridiem = match[3] ? match[3].toUpperCase() : "";

  if (!isFinite(hour) || !isFinite(minute) || minute < 0 || minute > 59) {
    return null;
  }
  var hour24 = hour;
  if (meridiem) {
    if (hour < 1 || hour > 12) return null;
    if (meridiem === "AM") {
      hour24 = hour === 12 ? 0 : hour;
    } else {
      hour24 = hour === 12 ? 12 : hour + 12;
    }
  } else if (hour < 0 || hour > 23) {
    return null;
  }
  var displayHour = hour24 % 12 === 0 ? 12 : hour24 % 12;
  var displaySuffix = hour24 >= 12 ? "PM" : "AM";
  return {
    hour24: hour24,
    minute: minute,
    formatted: displayHour + ":" + String(minute).padStart(2, "0") + " " + displaySuffix
  };
}


function parseWebinarEndTimestamp_(settings, options) {
  var tz = "Asia/Kolkata";
  var ymd = parseWebinarDateYmdIst_(settings ? settings["Webinar Date"] : null, tz);
  if (!ymd) {
    return { ok: false, reason: "MISSING_OR_INVALID_WEBINAR_DATE" };
  }
  var parsedTime = parseWebinarStartTime24h_(settings ? settings["Start Time"] : null, tz);
  if (!parsedTime) {
    return { ok: false, reason: "MISSING_OR_INVALID_START_TIME" };
  }
  var durationMinutes = parseCertificateDurationMinutes_(settings ? settings["Duration"] : null);
  if (!durationMinutes || !isFinite(durationMinutes) || durationMinutes <= 0) {
    return { ok: false, reason: "MISSING_OR_INVALID_DURATION" };
  }
  var tzCheck = resolveValidIstTimeZone_(settings, options);
  if (!tzCheck.ok) {
    return { ok: false, reason: tzCheck.reason };
  }

  var parts = ymd.split("-");
  var y = Number(parts[0]);
  var m = Number(parts[1]);
  var d = Number(parts[2]);
  // Asia/Kolkata is strictly UTC+05:30 with no DST transitions.
  var startMs = Date.UTC(y, m - 1, d, parsedTime.hour24, parsedTime.minute, 0, 0) - (330 * 60 * 1000);
  var endMs = startMs + Math.round(durationMinutes * 60 * 1000);

  return {
    ok: true,
    webinarDateYmd: ymd,
    startTimeFormatted: parsedTime.formatted,
    durationMinutes: durationMinutes,
    startMs: startMs,
    endMs: endMs,
    timeZone: tzCheck.timeZone
  };
}


function evaluateReminderCutoff_(settings, referenceNow, options) {
  var window = parseWebinarEndTimestamp_(settings, options);
  if (!window.ok) {
    return {
      allowed: false,
      code: window.reason,
      message: "Reminder aborted cleanly (fail-closed): " + window.reason,
      window: null
    };
  }
  if (referenceNow !== undefined && referenceNow !== null) {
    if (!(referenceNow instanceof Date) || isNaN(referenceNow.getTime())) {
      return {
        allowed: false,
        code: "INVALID_REFERENCE_TIME",
        message: "Reminder aborted cleanly (fail-closed): INVALID_REFERENCE_TIME",
        window: window
      };
    }
  }
  var nowDate = referenceNow instanceof Date ? referenceNow : new Date();
  if (nowDate.getTime() >= window.endMs) {
    return {
      allowed: false,
      code: "WEBINAR_ALREADY_ENDED",
      message: "Reminder aborted cleanly: webinar ended before execution time.",
      window: window
    };
  }
  return {
    allowed: true,
    code: "BEFORE_WEBINAR_END",
    message: "Webinar has not ended; evaluate per-stage windows.",
    window: window
  };
}


function evaluateReminderStageWindow_(stage, settings, referenceNow, options) {
  var stageConfig = getReminderStageConfig_(stage);
  if (!stageConfig) {
    return {
      allowed: false,
      code: "INVALID_REMINDER_STAGE",
      message: "Reminder aborted cleanly (fail-closed): invalid stage configuration.",
      window: null,
      stageWindow: null
    };
  }

  var cutoff = evaluateReminderCutoff_(settings, referenceNow, options);
  if (!cutoff.allowed) {
    return {
      allowed: false,
      code: cutoff.code,
      message: cutoff.message,
      window: cutoff.window,
      stageWindow: null
    };
  }

  var window = cutoff.window;
  var nowMs = (referenceNow instanceof Date ? referenceNow : new Date()).getTime();
  var stageStartMs = window.startMs - stageConfig.startOffsetMs;
  var stageExpiryMs = stageConfig.useWebinarEndForExpiry
    ? window.endMs
    : (window.startMs - stageConfig.expiryOffsetMs);

  var stageWindow = {
    stage: stageConfig.stage,
    startMs: stageStartMs,
    expiryMs: stageExpiryMs,
    webinarEndMs: window.endMs,
    timeZone: window.timeZone
  };

  if (!(stageStartMs < stageExpiryMs && stageExpiryMs <= window.endMs)) {
    return {
      allowed: false,
      code: "INVALID_STAGE_WINDOW",
      message: "Reminder aborted cleanly (fail-closed): invalid stage bounds.",
      window: window,
      stageWindow: stageWindow
    };
  }

  if (nowMs < stageStartMs) {
    return {
      allowed: false,
      code: "BEFORE_STAGE_START",
      message: "Reminder skipped: current time is before inclusive stage start window.",
      window: window,
      stageWindow: stageWindow
    };
  }

  if (nowMs >= stageExpiryMs) {
    return {
      allowed: false,
      code: "STAGE_WINDOW_EXPIRED",
      message: "Reminder skipped permanently: exclusive stage expiry window reached.",
      window: window,
      stageWindow: stageWindow
    };
  }

  return {
    allowed: true,
    code: "STAGE_WINDOW_OPEN",
    message: "Stage window is active.",
    window: window,
    stageWindow: stageWindow
  };
}


// Creates a row using the existing 10-column Email Logs layout.
function logWebinarReminder_(data) {
  const ss = SpreadsheetApp.openById(EI_CONFIG.SPREADSHEET_ID);
  const logSheet = ss.getSheetByName(EI_CONFIG.EMAIL_LOGS_SHEET);

  if (!logSheet) {
    Logger.log("WARNING: Email Logs sheet not found. Log row not saved.");
    return;
  }

  logSheet.appendRow([
    "EIH-LOG-" + Utilities.getUuid().slice(0, 8).toUpperCase(),
    new Date(),
    data.registrationId,
    data.email,
    data.name,
    data.emailType,
    data.subject,
    data.status,
    data.sentAt || "",
    data.details || ""
  ]);
}


function sendWebinarReminder_(stage, headline, options) {
  const opts = options && typeof options === "object" ? options : {};
  const dryRun = opts.dryRun === true;
  const lock = LockService.getScriptLock();

  if (!lock.tryLock(30000)) {
    Logger.log("REMINDER SKIPPED | " + stage + " | Lock acquisition failed.");
    return {
      ok: false,
      aborted: true,
      dryRun: dryRun,
      stage: stage,
      code: "LOCK_ACQUISITION_FAILED",
      message: "Another reminder process holds the script lock.",
      intendedCount: 0,
      accepted: 0,
      skipped: 0,
      invalidEmails: 0,
      alreadySentCount: 0,
      duplicateEmailCount: 0,
      corruptMarkerCount: 0,
      failed: 0
    };
  }

  try {
    return sendWebinarReminderLocked_(stage, headline, opts);
  } finally {
    lock.releaseLock();
  }
}


function sendWebinarReminderLocked_(stage, headline, options) {
  const opts = options && typeof options === "object" ? options : {};
  const dryRun = opts.dryRun === true;

  const settings = opts._settings || getWebinarSettings_();
  const stageCheck = evaluateReminderStageWindow_(stage, settings, opts.referenceNow, opts);

  if (!stageCheck.allowed) {
    Logger.log("REMINDER ABORTED | " + stage + " | DryRun: " + dryRun + " | " + stageCheck.code);
    return {
      ok: false,
      aborted: true,
      dryRun: dryRun,
      stage: stage,
      code: stageCheck.code,
      message: stageCheck.message,
      stageWindow: stageCheck.stageWindow || null,
      intendedCount: 0,
      accepted: 0,
      skipped: 0,
      invalidEmails: 0,
      alreadySentCount: 0,
      duplicateEmailCount: 0,
      corruptMarkerCount: 0,
      failed: 0
    };
  }

  const ss = SpreadsheetApp.openById(EI_CONFIG.SPREADSHEET_ID);
  const sheet = ss.getSheetByName(EI_CONFIG.REGISTRATION_SHEET);

  if (!sheet) throw new Error("Registrations sheet not found.");

  const table = getSheetTable_(sheet);

  requireSheetColumns_(
    table,
    ["Registration ID", "Full Name", "Email Address", "Registration Status"],
    EI_CONFIG.REGISTRATION_SHEET
  );

  const props = PropertiesService.getScriptProperties();
  let apiKey = "";
  try {
    apiKey = props.getProperty("RESEND_API_KEY");
  } catch (propErr) {
    Logger.log("REMINDER ABORTED | " + stage + " | Property read failed.");
    return {
      ok: false,
      aborted: true,
      dryRun: dryRun,
      stage: stage,
      code: "PROPERTIES_READ_FAILED",
      message: "Script Properties unavailable.",
      intendedCount: 0,
      accepted: 0,
      skipped: 0,
      invalidEmails: 0,
      alreadySentCount: 0,
      duplicateEmailCount: 0,
      corruptMarkerCount: 0,
      failed: 0
    };
  }

  if (!apiKey) {
    if (dryRun) {
      Logger.log("REMINDER DRY RUN | " + stage + " | RESEND_API_KEY missing.");
      return {
        ok: false,
        aborted: true,
        dryRun: true,
        stage: stage,
        code: "MISSING_RESEND_API_KEY",
        message: "RESEND_API_KEY missing in Script Properties.",
        intendedCount: 0,
        accepted: 0,
        skipped: 0,
        invalidEmails: 0,
        alreadySentCount: 0,
        duplicateEmailCount: 0,
        corruptMarkerCount: 0,
        failed: 0
      };
    }
    throw new Error("RESEND_API_KEY missing.");
  }

  const webinarName = String(
    settings["Webinar Name"] || "EI House Webinar"
  );

  const dateText = formatDate_(
    new Date(stageCheck.window.startMs),
    "dd MMMM yyyy",
    EI_CONFIG.TIME_ZONE
  );

  const startTime = stageCheck.window.startTimeFormatted;
  const duration = stageCheck.window.durationMinutes + " minutes";

  const meetLink = String(
    settings["Meeting Link"] ||
    settings["Google Meet Link"] ||
    settings["Meet Link"] ||
    ""
  ).trim();

  if (!meetLink) {
    if (dryRun) {
      Logger.log("REMINDER DRY RUN | " + stage + " | Google Meet Link missing.");
      return {
        ok: false,
        aborted: true,
        dryRun: true,
        stage: stage,
        code: "MISSING_MEET_LINK",
        message: "Google Meet Link missing in Settings.",
        intendedCount: 0,
        accepted: 0,
        skipped: 0,
        invalidEmails: 0,
        alreadySentCount: 0,
        duplicateEmailCount: 0,
        corruptMarkerCount: 0,
        failed: 0
      };
    }
    throw new Error("Google Meet Link missing in Settings.");
  }

  const seenEmails = {};

  let intendedCount = 0;
  let accepted = 0;
  let skipped = 0;
  let invalidEmails = 0;
  let alreadySentCount = 0;
  let duplicateEmailCount = 0;
  let corruptMarkerCount = 0;
  let failed = 0;

  table.rows.forEach(row => {
    const status = String(
      row[table.index["Registration Status"]] || ""
    ).trim().toUpperCase();

    if (status !== "REGISTERED") return;

    const registrationId = String(
      row[table.index["Registration ID"]] || ""
    ).trim();

    const name = String(
      row[table.index["Full Name"]] || ""
    ).trim();

    const email = String(
      row[table.index["Email Address"]] || ""
    ).trim().toLowerCase();

    if (!registrationId || !name || !email) {
      skipped++;
      Logger.log("SKIPPED | Missing registration details.");
      return;
    }

    if (!isValidReminderEmail_(email)) {
      invalidEmails++;
      skipped++;
      Logger.log("SKIPPED | Invalid email format for " + registrationId);
      return;
    }

    if (seenEmails[email]) {
      duplicateEmailCount++;
      skipped++;
      return;
    }
    seenEmails[email] = true;

    // Use registration ID + stage for unique duplicate protection.
    const key = "EI_REMINDER_SENT_" + stage + "_" +
      Utilities.base64EncodeWebSafe(registrationId);

    let markerValue = null;
    try {
      markerValue = props.getProperty(key);
    } catch (markerErr) {
      corruptMarkerCount++;
      skipped++;
      Logger.log("SKIPPED | Failed reading sent-marker for " + registrationId);
      return;
    }

    if (markerValue !== null && markerValue !== undefined && markerValue !== "") {
      if (typeof markerValue !== "string") {
        corruptMarkerCount++;
        skipped++;
        Logger.log("SKIPPED | Non-string sent-marker for " + registrationId);
        return;
      }
      const normalizedMarker = markerValue.trim().toUpperCase();
      if (normalizedMarker === "SENT") {
        alreadySentCount++;
        skipped++;
        return;
      }
      if (normalizedMarker !== "FAILED") {
        corruptMarkerCount++;
        skipped++;
        Logger.log("SKIPPED | Invalid sent-marker state for " + registrationId);
        return;
      }
    }

    intendedCount++;

    if (dryRun) {
      return;
    }

    const stageHeadline = headline || REMINDER_STAGE_CONFIGS_[stage].headline;
    const subject = stageHeadline + " | " + webinarName;

    const html = `
      <div style="font-family:Arial,sans-serif;max-width:620px;margin:auto;color:#222;line-height:1.6;">
        <div style="background:#142b4a;color:white;padding:24px;text-align:center;">
          <h2 style="margin:0;">EI HOUSE</h2>
          <p style="margin:5px 0;">Where Ideas Become Things</p>
        </div>

        <div style="padding:24px;border:1px solid #ddd;">
          <h2 style="color:#142b4a;">${escapeEmailHtml(stageHeadline)}</h2>

          <p>Dear <strong>${escapeEmailHtml(name)}</strong>,</p>

          <p>This is a reminder for your registered EI House technical webinar.</p>

          <p><strong>${escapeEmailHtml(webinarName)}</strong></p>
          <p><strong>Date:</strong> ${escapeEmailHtml(dateText)}</p>
          <p><strong>Time:</strong> ${escapeEmailHtml(startTime)} IST</p>
          <p><strong>Duration:</strong> ${escapeEmailHtml(duration)}</p>
          <p><strong>Registration ID:</strong> ${escapeEmailHtml(registrationId)}</p>

          <p style="text-align:center;margin:28px 0;">
            <a href="${escapeEmailHtml(meetLink)}"
               style="background:#16834a;color:white;padding:13px 22px;text-decoration:none;border-radius:5px;">
               Join Webinar on Google Meet
            </a>
          </p>

          <p>Please join on time using the meeting link above.</p>

          <p>Regards,<br><strong>EI House Team</strong></p>
          <p><a href="https://eihouseindia.in">eihouseindia.in</a></p>
        </div>
      </div>`;

    let resendId = "";
    try {
      const response = UrlFetchApp.fetch(
        "https://api.resend.com/emails",
        {
          method: "post",
          contentType: "application/json",
          headers: {
            Authorization: "Bearer " + apiKey
          },
          payload: JSON.stringify({
            from: "EI House <info@eihouseindia.in>",
            to: [email],
            subject: subject,
            html: html
          }),
          muteHttpExceptions: true
        }
      );

      const code = response.getResponseCode();
      const responseText = response.getContentText();

      if (code < 200 || code >= 300) {
        throw new Error("Resend " + code + ": " + responseText);
      }

      try {
        resendId = JSON.parse(responseText).id || "";
      } catch (ignored) {}
    } catch (sendError) {
      failed++;

      try {
        logWebinarReminder_({
          registrationId: registrationId,
          email: email,
          name: name,
          emailType: "Webinar Reminder - " + stage,
          subject: subject,
          status: "FAILED",
          sentAt: "",
          details: String(sendError && sendError.message ? sendError.message : sendError)
        });
      } catch (logFailErr) {
        Logger.log("WARNING: Reminder failure logging error: " + logFailErr);
      }

      Logger.log(
        "FAILED | " + stage + " | " + registrationId +
        " | " + (sendError && sendError.message ? sendError.message : sendError)
      );
      return;
    }

    // Resend returned 2xx: persist SENT marker immediately before logging
    // so a subsequent logging failure can NEVER trigger a duplicate retry.
    const sentAt = new Date();
    props.setProperty(key, "SENT");
    accepted++;

    try {
      logWebinarReminder_({
        registrationId: registrationId,
        email: email,
        name: name,
        emailType: "Webinar Reminder - " + stage,
        subject: subject,
        status: "ACCEPTED",
        sentAt: sentAt,
        details: resendId ? "Resend ID: " + resendId : "Resend accepted"
      });
    } catch (logSuccessErr) {
      Logger.log(
        "WARNING: Reminder ACCEPTED & SENT marker saved for " + registrationId +
        ", but Email Logs write failed: " +
        (logSuccessErr && logSuccessErr.message ? logSuccessErr.message : logSuccessErr)
      );
    }

    Logger.log(
      "ACCEPTED | " + stage + " | " + registrationId +
      " | Resend ID: " + resendId
    );
  });

  if (dryRun) {
    Logger.log(
      "REMINDER DRY RUN | " + stage +
      " | Intended: " + intendedCount +
      " | Skipped: " + skipped +
      " | AlreadySent: " + alreadySentCount +
      " | InvalidEmails: " + invalidEmails +
      " | DuplicateEmails: " + duplicateEmailCount +
      " | CorruptMarkers: " + corruptMarkerCount
    );
    return {
      ok: true,
      aborted: false,
      dryRun: true,
      stage: stage,
      code: "DRY_RUN_READY",
      stageWindow: stageCheck.stageWindow,
      intendedCount: intendedCount,
      accepted: 0,
      skipped: skipped,
      invalidEmails: invalidEmails,
      alreadySentCount: alreadySentCount,
      duplicateEmailCount: duplicateEmailCount,
      corruptMarkerCount: corruptMarkerCount,
      failed: 0
    };
  }

  SpreadsheetApp.flush();

  Logger.log(
    "REMINDER RESULT | " + stage +
    " | Accepted: " + accepted +
    " | Skipped: " + skipped +
    " | Failed: " + failed
  );

  Logger.log(
    "ACCEPTED means Resend accepted the email; it does not confirm inbox delivery."
  );

  return {
    ok: true,
    aborted: false,
    dryRun: false,
    stage: stage,
    code: "COMPLETED",
    stageWindow: stageCheck.stageWindow,
    intendedCount: intendedCount,
    accepted: accepted,
    skipped: skipped,
    invalidEmails: invalidEmails,
    alreadySentCount: alreadySentCount,
    duplicateEmailCount: duplicateEmailCount,
    corruptMarkerCount: corruptMarkerCount,
    failed: failed
  };
}


// Safe test: sends only to the configured test address.
// Does not send to participants or change reminder sent-status.
function testWebinarReminderEmail() {
  const testEmail = "eihouseindia@gmail.com";
  const settings = getWebinarSettings_();

  const apiKey = PropertiesService.getScriptProperties()
    .getProperty("RESEND_API_KEY");

  if (!apiKey) throw new Error("RESEND_API_KEY missing.");

  const rawDate = settings["Webinar Date"];
  const dateText =
    rawDate instanceof Date && !isNaN(rawDate.getTime())
      ? formatDate_(rawDate, "dd MMMM yyyy")
      : String(rawDate || "");

  const rawTime = settings["Start Time"];
  const startTime =
    rawTime instanceof Date && !isNaN(rawTime.getTime())
      ? Utilities.formatDate(rawTime, EI_CONFIG.TIME_ZONE, "h:mm a")
      : String(rawTime || "5:00 PM").trim();

  const webinarName = String(
    settings["Webinar Name"] ||
    "PCB Design & Simulation: From Fundamentals to Manufacturing"
  );

  const duration = String(settings["Duration"] || "60 minutes");

  const meetLink = String(
    settings["Meeting Link"] ||
    settings["Google Meet Link"] ||
    settings["Meet Link"] ||
    "https://meet.google.com/qww-cegu-jjr"
  ).trim();

  const response = UrlFetchApp.fetch(
    "https://api.resend.com/emails",
    {
      method: "post",
      contentType: "application/json",
      headers: {
        Authorization: "Bearer " + apiKey
      },
      payload: JSON.stringify({
        from: "EI House <info@eihouseindia.in>",
        to: [testEmail],
        subject: "TEST REMINDER | EI House Webinar",
        html: `
          <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#222;line-height:1.6">
            <h2>EI House — Test Reminder</h2>
            <p>This is a test email. No action is required.</p>
            <p><strong>Webinar:</strong> ${escapeEmailHtml(webinarName)}</p>
            <p><strong>Date:</strong> ${escapeEmailHtml(dateText)}</p>
            <p><strong>Time:</strong> ${escapeEmailHtml(startTime)} IST</p>
            <p><strong>Duration:</strong> ${escapeEmailHtml(duration)}</p>
            <p><a href="${escapeEmailHtml(meetLink)}">Join Google Meet</a></p>
            <p>EI House | Where Ideas Become Things</p>
            <a href="https://eihouseindia.in">eihouseindia.in</a>
          </div>`
      }),
      muteHttpExceptions: true
    }
  );

  Logger.log("TEST HTTP STATUS: " + response.getResponseCode());
  Logger.log("RESEND RESPONSE: " + response.getContentText());

  if (response.getResponseCode() < 200 ||
      response.getResponseCode() >= 300) {
    throw new Error("Test email failed: " + response.getContentText());
  }

  Logger.log("SUCCESS: Test email accepted by Resend.");
}

// ============================================================
// EI HOUSE | CERTIFICATE EMAIL AUTOMATION
// Resend API | PDF Attachment | Duplicate Protection | Email Logs
// Run only after verified attendance and certificate generation.
// ============================================================

function sendCertificateEmails() {
  const lock = LockService.getScriptLock();

  if (!lock.tryLock(30000)) {
    throw new Error("Another certificate process is running.");
  }

  try {
    const ss = SpreadsheetApp.openById(EI_CONFIG.SPREADSHEET_ID);
    const settings = getWebinarSettings_();

    // Safety gate 1: Certificate system must be enabled.
    if (
      String(settings["Certificate System Status"] || "")
        .trim().toUpperCase() !== "ENABLED"
    ) {
      throw new Error(
        "Certificate System Status is not ENABLED. No emails sent."
      );
    }

    // Safety gate 2: Webinar must be over.
    const webinarDate = settings["Webinar Date"];
    const timezone = String(
      settings["Time Zone"] || EI_CONFIG.TIME_ZONE
    );

    if (!(webinarDate instanceof Date) ||
        isNaN(webinarDate.getTime())) {
      throw new Error("Invalid Webinar Date.");
    }

    const dateText = Utilities.formatDate(
      webinarDate, timezone, "yyyy-MM-dd"
    );

    const webinarEnd = Utilities.parseDate(
      dateText + " 23:59:59",
      timezone,
      "yyyy-MM-dd HH:mm:ss"
    );

    if (new Date() <= webinarEnd) {
      throw new Error(
        "Webinar date has not finished. Certificate emails are blocked."
      );
    }

    const apiKey = PropertiesService.getScriptProperties()
      .getProperty("RESEND_API_KEY");

    if (!apiKey) {
      throw new Error("RESEND_API_KEY missing.");
    }

    const sheet = ss.getSheetByName(EI_CONFIG.CERTIFICATES_SHEET);
    if (!sheet) throw new Error("Certificates sheet not found.");

    const table = getSheetTable_(sheet);

    requireSheetColumns_(
      table,
      [
        "Certificate ID",
        "Registration ID",
        "Participant Name",
        "Email Address",
        "Webinar Title",
        "Certificate Status",
        "PDF Link",
        "Email Delivery Status",
        "Email Sent At",
        "Error Details"
      ],
      EI_CONFIG.CERTIFICATES_SHEET
    );

    const emailLogs = ss.getSheetByName(EI_CONFIG.EMAIL_LOGS_SHEET);

    let accepted = 0;
    let skipped = 0;
    let failed = 0;

    table.rows.forEach((row, index) => {
      const rowNumber = index + 2;

      const certificateId = String(
        row[table.index["Certificate ID"]] || ""
      ).trim();

      const registrationId = String(
        row[table.index["Registration ID"]] || ""
      ).trim();

      const name = String(
        row[table.index["Participant Name"]] || ""
      ).trim();

      const email = String(
        row[table.index["Email Address"]] || ""
      ).trim().toLowerCase();

      const webinarTitle = String(
        row[table.index["Webinar Title"]] || ""
      ).trim();

      const certificateStatus = String(
        row[table.index["Certificate Status"]] || ""
      ).trim().toUpperCase();

      const deliveryStatus = String(
        row[table.index["Email Delivery Status"]] || ""
      ).trim().toUpperCase();

      const pdfUrl = String(
        row[table.index["PDF Link"]] || ""
      ).trim();

      if (certificateStatus !== "ISSUED") {
        skipped++;
        return;
      }

      if (
        deliveryStatus === "ACCEPTED" ||
        deliveryStatus === "SENT"
      ) {
        skipped++;
        return;
      }

      if (!certificateId || !registrationId ||
          !name || !email || !pdfUrl) {
        failed++;
        sheet.getRange(
          rowNumber,
          table.index["Email Delivery Status"] + 1
        ).setValue("FAILED");

        sheet.getRange(
          rowNumber,
          table.index["Error Details"] + 1
        ).setValue("Missing certificate or participant details.");

        return;
      }

      let resendId = "";

      try {
        const idMatch = pdfUrl.match(/[-\w]{25,}/);

        if (!idMatch) {
          throw new Error("Invalid Google Drive PDF URL.");
        }

        const pdfFile = DriveApp.getFileById(idMatch[0]);

        if (pdfFile.getMimeType() !== MimeType.PDF) {
          throw new Error("Certificate file is not a PDF.");
        }

        const pdfBlob = pdfFile.getBlob();
        const pdfBytes = pdfBlob.getBytes();

        if (pdfBytes.length > 20 * 1024 * 1024) {
          throw new Error("PDF exceeds the 20 MB attachment limit.");
        }

        const attachmentContent = Utilities.base64Encode(pdfBytes);

        const subject =
          "Your EI House Webinar Certificate | " + certificateId;

        const html = `
          <div style="font-family:Arial,sans-serif;max-width:650px;margin:auto;color:#222;line-height:1.7;">
            <div style="background:#142b4a;color:white;padding:24px;text-align:center;">
              <h2 style="margin:0;">EI HOUSE</h2>
              <p style="margin:5px 0;">Where Ideas Become Things</p>
            </div>

            <div style="padding:25px;border:1px solid #ddd;">
              <h2 style="color:#142b4a;">Certificate of Participation</h2>

              <p>Dear <strong>${escapeEmailHtml(name)}</strong>,</p>

              <p>
                Congratulations! Your participation in the EI House
                technical webinar has been verified.
              </p>

              <p><strong>Webinar:</strong>
                ${escapeEmailHtml(webinarTitle)}</p>

              <p><strong>Certificate ID:</strong>
                ${escapeEmailHtml(certificateId)}</p>

              <p>
                Your official certificate is attached to this email
                as a PDF document.
              </p>

              <p>
                Thank you for participating in this EI House
                technical learning initiative.
              </p>

              <p>
                Regards,<br>
                <strong>Engineering Innovation House (EI House)</strong>
              </p>

              <p>
                <a href="https://eihouseindia.in">eihouseindia.in</a>
              </p>
            </div>
          </div>`;

        const response = UrlFetchApp.fetch(
          "https://api.resend.com/emails",
          {
            method: "post",
            contentType: "application/json",
            headers: {
              Authorization: "Bearer " + apiKey
            },
            payload: JSON.stringify({
              from: "EI House <info@eihouseindia.in>",
              to: [email],
              subject: subject,
              html: html,
              attachments: [{
                filename: "EI-House-Certificate-" +
                  certificateId + ".pdf",
                content: attachmentContent
              }]
            }),
            muteHttpExceptions: true
          }
        );

        const code = response.getResponseCode();
        const responseText = response.getContentText();

        if (code < 200 || code >= 300) {
          throw new Error("Resend " + code + ": " + responseText);
        }

        try {
          resendId = JSON.parse(responseText).id || "";
        } catch (ignored) {}

        const sentAt = new Date();

        sheet.getRange(
          rowNumber,
          table.index["Email Delivery Status"] + 1
        ).setValue("ACCEPTED");

        sheet.getRange(
          rowNumber,
          table.index["Email Sent At"] + 1
        ).setValue(sentAt);

        sheet.getRange(
          rowNumber,
          table.index["Error Details"] + 1
        ).setValue(
          resendId ? "Resend ID: " + resendId : responseText
        );

        if (emailLogs) {
          emailLogs.appendRow([
            "EIH-LOG-" + Utilities.getUuid().slice(0, 8).toUpperCase(),
            new Date(),
            registrationId,
            email,
            name,
            "Certificate Email",
            subject,
            "ACCEPTED",
            sentAt,
            resendId ? "Resend ID: " + resendId : responseText
          ]);
        }

        accepted++;

        Logger.log(
          "ACCEPTED | " + certificateId +
          " | Registration: " + registrationId +
          " | Resend ID: " + resendId
        );

      } catch (error) {
        failed++;

        const errorText = String(error.message || error);

        sheet.getRange(
          rowNumber,
          table.index["Email Delivery Status"] + 1
        ).setValue("FAILED");

        sheet.getRange(
          rowNumber,
          table.index["Error Details"] + 1
        ).setValue(errorText);

        if (emailLogs) {
          emailLogs.appendRow([
            "EIH-LOG-" + Utilities.getUuid().slice(0, 8).toUpperCase(),
            new Date(),
            registrationId,
            email,
            name,
            "Certificate Email",
            "Certificate | " + certificateId,
            "FAILED",
            "",
            errorText
          ]);
        }

        Logger.log(
          "FAILED | " + certificateId + " | " + errorText
        );
      }
    });

    SpreadsheetApp.flush();

    Logger.log("===== CERTIFICATE EMAIL SUMMARY =====");
    Logger.log("Accepted by Resend: " + accepted);
    Logger.log("Skipped: " + skipped);
    Logger.log("Failed: " + failed);
    Logger.log(
      "ACCEPTED means Resend accepted the email; it does not confirm inbox delivery."
    );

  } finally {
    lock.releaseLock();
  }
}

/************************************************************
 * EI HOUSE - AUTOMATIC CERTIFICATE GENERATION & DELIVERY
 * Runs after verified attendance and Certificate System ENABLED.
 ************************************************************/

function setupAutomaticCertificateTrigger() {
  const handler = "handleCertificateAutomationEdit";

  // Remove only duplicate triggers for this handler.
  ScriptApp.getProjectTriggers().forEach(trigger => {
    if (trigger.getHandlerFunction() === handler) {
      ScriptApp.deleteTrigger(trigger);
    }
  });

  ScriptApp.newTrigger(handler)
    .forSpreadsheet("1XiF3qCPyy_cZl8pDVW1TUYQFjgOkzljbTbL2vVBcYKw")
    .onEdit()
    .create();

  Logger.log("SUCCESS: Automatic certificate trigger installed.");
}


function handleCertificateAutomationEdit(e) {
  if (!e || !e.range) return;

  const sheetName = e.range.getSheet().getName();

  // Only attendance and settings changes can start this workflow.
  if (sheetName !== "Attendance" && sheetName !== "Settings") return;

  const lock = LockService.getScriptLock();

  if (!lock.tryLock(1000)) {
    Logger.log("Certificate automation already running. Skipped.");
    return;
  }

  try {
    if (!isCertificateSystemEnabled_()) {
      Logger.log("Certificate System is DISABLED. No action taken.");
      return;
    }

    if (!isWebinarFinished_()) {
      Logger.log("Webinar has not finished. No certificates will be issued.");
      return;
    }

    // Existing certificate generation function.
    runCertificateAutomation();

    // Send PDFs for certificates successfully issued.
    sendIssuedCertificateEmails_();

  } catch (error) {
    Logger.log("AUTOMATION ERROR: " + error.message);
  } finally {
    lock.releaseLock();
  }
}


function getSettingValue_(settingName) {
  const ss = SpreadsheetApp.openById(
    "1XiF3qCPyy_cZl8pDVW1TUYQFjgOkzljbTbL2vVBcYKw"
  );

  const sheet = ss.getSheetByName("Settings");
  if (!sheet) throw new Error("Settings sheet not found.");

  const data = sheet.getDataRange().getValues();
  const target = String(settingName).trim().toLowerCase();

  for (let r = 0; r < data.length; r++) {
    for (let c = 0; c < data[r].length; c++) {
      if (String(data[r][c]).trim().toLowerCase() === target) {
        if (c + 1 < data[r].length && data[r][c + 1] !== "") {
          return data[r][c + 1];
        }
        if (r + 1 < data.length && data[r + 1][c] !== "") {
          return data[r + 1][c];
        }
      }
    }
  }

  throw new Error("Setting not found: " + settingName);
}


function isCertificateSystemEnabled_() {
  return String(getSettingValue_("Certificate System Status"))
    .trim().toUpperCase() === "ENABLED";
}


function isWebinarFinished_() {
  const webinarDate = getSettingValue_("Webinar Date");
  const date = webinarDate instanceof Date
    ? new Date(webinarDate)
    : new Date(webinarDate);

  if (isNaN(date.getTime())) {
    throw new Error("Invalid Webinar Date in Settings.");
  }

  // Wait until the webinar date has completely passed.
  date.setHours(23, 59, 59, 999);
  return new Date() > date;
}


function getHeaderMap_(sheet) {
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn())
    .getValues()[0];

  const map = {};
  headers.forEach((header, index) => {
    const key = String(header).trim().toLowerCase();
    if (key) map[key] = index + 1;
  });

  return map;
}


function findHeader_(map, possibleNames) {
  for (const name of possibleNames) {
    const key = name.toLowerCase();
    if (map[key]) return map[key];
  }
  return null;
}


function sendIssuedCertificateEmails_() {
  if (!isCertificateSystemEnabled_() || !isWebinarFinished_()) {
    Logger.log("Certificate email delivery conditions not met.");
    return;
  }

  const apiKey = PropertiesService.getScriptProperties()
    .getProperty("RESEND_API_KEY");

  if (!apiKey) throw new Error("RESEND_API_KEY is missing.");

  const ss = SpreadsheetApp.openById(
    "1XiF3qCPyy_cZl8pDVW1TUYQFjgOkzljbTbL2vVBcYKw"
  );

  const sheet = ss.getSheetByName("Certificates");
  if (!sheet || sheet.getLastRow() < 2) {
    Logger.log("No certificate records available for email delivery.");
    return;
  }

  const map = getHeaderMap_(sheet);

  const col = {
    id: findHeader_(map, ["Certificate ID"]),
    registration: findHeader_(map, ["Registration ID"]),
    name: findHeader_(map, ["Participant Name", "Name"]),
    email: findHeader_(map, ["Participant Email", "Email"]),
    pdf: findHeader_(map, ["PDF Link", "Certificate PDF Link"]),
    status: findHeader_(map, ["Certificate Status"]),
    delivery: findHeader_(map, ["Email Delivery Status"]),
    sentAt: findHeader_(map, ["Email Sent At", "Sent At"]),
    error: findHeader_(map, ["Error Details"])
  };

  Object.keys(col).forEach(key => {
    if (!col[key]) throw new Error("Missing Certificates column: " + key);
  });

  const logSheet = ss.getSheetByName("Email Logs");
  if (!logSheet) throw new Error("Email Logs sheet not found.");

  const lastRow = sheet.getLastRow();
  const rows = sheet.getRange(2, 1, lastRow - 1, sheet.getLastColumn())
    .getValues();

  rows.forEach((row, index) => {
    const sheetRow = index + 2;

    const certificateStatus = String(row[col.status - 1])
      .trim().toUpperCase();

    const deliveryStatus = String(row[col.delivery - 1])
      .trim().toUpperCase();

    if (certificateStatus !== "ISSUED") return;
    if (deliveryStatus === "ACCEPTED" || deliveryStatus === "SENT") return;

    const certificateId = row[col.id - 1];
    const registrationId = row[col.registration - 1];
    const name = row[col.name - 1];
    const email = row[col.email - 1];
    const pdfLink = row[col.pdf - 1];

    if (!certificateId || !name || !email || !pdfLink) {
      sheet.getRange(sheetRow, col.error)
        .setValue("Missing certificate ID, name, email or PDF link.");
      return;
    }

    try {
      const match = String(pdfLink).match(/[-\w]{25,}/);
      if (!match) throw new Error("Invalid Google Drive PDF link.");

      const pdfFile = DriveApp.getFileById(match[0]);
      const pdfBlob = pdfFile.getBlob();

      if (pdfBlob.getContentType() !== "application/pdf") {
        throw new Error("Certificate attachment is not a PDF.");
      }

      const subject = "Your EI House Webinar Certificate";

      const html = `
        <div style="font-family:Arial,sans-serif;line-height:1.6">
          <h2>Congratulations, ${escapeHtml_(name)}!</h2>
          <p>Thank you for participating in the EI House technical webinar.</p>
          <p>Your certificate is attached to this email.</p>
          <p><b>Webinar:</b> ${escapeHtml_(
            String(getSettingValue_("Webinar Name"))
          )}</p>
          <p><b>Certificate ID:</b> ${escapeHtml_(
            String(certificateId)
          )}</p>
          <p>Regards,<br>
          Engineering Innovation House (EI House)<br>
          <a href="https://eihouseindia.in">eihouseindia.in</a></p>
        </div>`;

      const payload = {
        from: "EI House <info@eihouseindia.in>",
        to: [String(email).trim()],
        subject: subject,
        html: html,
        attachments: [{
          filename: "EI-House-Certificate-" + certificateId + ".pdf",
          content: Utilities.base64Encode(pdfBlob.getBytes())
        }]
      };

      const response = UrlFetchApp.fetch(
        "https://api.resend.com/emails",
        {
          method: "post",
          contentType: "application/json",
          headers: { Authorization: "Bearer " + apiKey },
          payload: JSON.stringify(payload),
          muteHttpExceptions: true
        }
      );

      const responseCode = response.getResponseCode();
      const responseBody = response.getContentText();

      if (responseCode < 200 || responseCode >= 300) {
        throw new Error("Resend HTTP " + responseCode + ": " + responseBody);
      }

      const result = JSON.parse(responseBody);

      sheet.getRange(sheetRow, col.delivery).setValue("ACCEPTED");
      sheet.getRange(sheetRow, col.sentAt).setValue(new Date());
      sheet.getRange(sheetRow, col.error)
        .setValue("Resend ID: " + (result.id || "Accepted"));

      appendCertificateEmailLog_(
        logSheet, registrationId, email, name,
        subject, "ACCEPTED", "Resend ID: " + (result.id || "")
      );

      Logger.log("CERTIFICATE EMAIL ACCEPTED: " + email);

    } catch (error) {
      sheet.getRange(sheetRow, col.delivery).setValue("FAILED");
      sheet.getRange(sheetRow, col.error).setValue(error.message);

      appendCertificateEmailLog_(
        logSheet, registrationId, email, name,
        "Your EI House Webinar Certificate", "FAILED", error.message
      );

      Logger.log("CERTIFICATE EMAIL FAILED: " + email + " | " + error.message);
    }
  });
}


function appendCertificateEmailLog_(
  logSheet, registrationId, email, name, subject, status, details
) {
  logSheet.appendRow([
    Utilities.getUuid(),
    new Date(),
    registrationId || "",
    email || "",
    name || "",
    "CERTIFICATE",
    subject,
    status,
    status === "ACCEPTED" ? new Date() : "",
    details || ""
  ]);
}


function escapeHtml_(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * EI HOUSE - PUBLIC CERTIFICATE VERIFICATION
 * READ ONLY: Existing certificate records are never modified.
 */

function legacyCertificateVerifyDoPost_(e) {
  try {
    const props = PropertiesService.getScriptProperties();
    const savedSecret = props.getProperty("EIH_CERT_VERIFY_SECRET");

    if (!savedSecret) {
      return certificateVerifyJson_({
        success: false,
        status: "SERVICE_UNAVAILABLE"
      });
    }

    if (!e || !e.postData || !e.postData.contents) {
      return certificateVerifyJson_({
        success: false,
        status: "INVALID_REQUEST"
      });
    }

    const request = JSON.parse(e.postData.contents);

    if (!request || request.token !== savedSecret) {
      return certificateVerifyJson_({
        success: false,
        status: "UNAUTHORIZED"
      });
    }

    const certificateId = String(
      request.certificateId || ""
    ).trim();

    // Expected format: EIH-PCB-YYYYMMDD-0001
    if (!/^EIH-PCB-\d{8}-\d{4}$/.test(certificateId)) {
      return certificateVerifyJson_({
        success: true,
        valid: false,
        status: "INVALID"
      });
    }

    const spreadsheet = SpreadsheetApp.openById(
      "1XiF3qCPyy_cZl8pDVW1TUYQFjgOkzljbTbL2vVBcYKw"
    );

    const sheet = spreadsheet.getSheetByName("Certificates");

    if (!sheet) {
      throw new Error("Certificates sheet not found.");
    }

    const data = sheet.getDataRange().getValues();

    if (data.length < 2) {
      return certificateVerifyJson_({
        success: true,
        valid: false,
        status: "INVALID"
      });
    }

    const headers = data[0].map(function(header) {
      return String(header).trim();
    });

    const requiredHeaders = [
      "Certificate ID",
      "Participant Name",
      "Webinar Title",
      "Issue Date",
      "Certificate Status"
    ];

    const column = {};

    requiredHeaders.forEach(function(header) {
      column[header] = headers.indexOf(header);

      if (column[header] === -1) {
        throw new Error("Required column missing: " + header);
      }
    });

    let record = null;

    for (let i = 1; i < data.length; i++) {
      const currentId = String(
        data[i][column["Certificate ID"]] || ""
      ).trim();

      if (currentId === certificateId) {
        record = data[i];
        break;
      }
    }

    if (!record) {
      return certificateVerifyJson_({
        success: true,
        valid: false,
        status: "INVALID"
      });
    }

    const certificateStatus = String(
      record[column["Certificate Status"]] || ""
    ).trim().toUpperCase();

    if (certificateStatus === "REVOKED") {
      return certificateVerifyJson_({
        success: true,
        valid: false,
        status: "REVOKED",
        certificateId: certificateId
      });
    }

    if (certificateStatus !== "ISSUED") {
      return certificateVerifyJson_({
        success: true,
        valid: false,
        status: "INVALID"
      });
    }

    const issueDateValue = record[column["Issue Date"]];
    let issueDate = "";

    if (
      issueDateValue instanceof Date &&
      !isNaN(issueDateValue.getTime())
    ) {
      issueDate = Utilities.formatDate(
        issueDateValue,
        Session.getScriptTimeZone(),
        "yyyy-MM-dd"
      );
    } else {
      issueDate = String(issueDateValue || "").trim();
    }

    // Only approved public information is returned.
    return certificateVerifyJson_({
      success: true,
      valid: true,
      status: "VALID",
      certificateId: certificateId,
      participantName: String(
        record[column["Participant Name"]] || ""
      ).trim(),
      webinarTitle: String(
        record[column["Webinar Title"]] || ""
      ).trim(),
      issueDate: issueDate
    });

  } catch (error) {
    console.error("Certificate verification error:", error);

    return certificateVerifyJson_({
      success: false,
      status: "SERVICE_ERROR"
    });
  }
}


/**
 * Standard JSON response helper.
 */
function certificateVerifyJson_(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
/**
 * Strictly read-only diagnostic callable manually from the Apps Script Editor
 * (`Run -> inspectOwnerReadiness`) or via authenticated API `action: "inspectOwnerReadiness"`.
 * Never creates triggers, mutates rows, exposes secrets, or sends emails.
 */
function inspectOwnerReadiness(options) {
  var opts = options && typeof options === "object" ? options : {};
  var ss = SpreadsheetApp.openById(EI_CONFIG.SPREADSHEET_ID);
  var settings = getWebinarSettings_();
  var props = PropertiesService.getScriptProperties();

  var triggers = [];
  var installedHandlers = {};
  try {
    var projectTriggers = ScriptApp.getProjectTriggers() || [];
    for (var i = 0; i < projectTriggers.length; i++) {
      var t = projectTriggers[i];
      var fnName = String(t.getHandlerFunction ? t.getHandlerFunction() : "");
      var tSource = String(t.getTriggerSource ? t.getTriggerSource() : "");
      var tSourceId = String(t.getTriggerSourceId ? t.getTriggerSourceId() : "");
      installedHandlers[fnName] = (installedHandlers[fnName] || 0) + 1;
      triggers.push({
        handlerFunction: fnName,
        triggerSource: tSource,
        eventType: String(t.getEventType ? t.getEventType() : ""),
        matchesProductionSpreadsheet: tSource === "SPREADSHEETS" ? (tSourceId === EI_CONFIG.SPREADSHEET_ID) : null
      });
    }
  } catch (triggerErr) {
    triggers.push({ error: String(triggerErr && triggerErr.message ? triggerErr.message : triggerErr) });
  }

  var dispatcherInstalled = (installedHandlers["dispatchWebinarReminders_"] || 0) > 0;
  var legacyReminderCount =
    (installedHandlers["sendWebinarReminder3Days_"] || 0) +
    (installedHandlers["sendWebinarReminder1Day_"] || 0) +
    (installedHandlers["sendWebinarReminder1Hour_"] || 0);
  var reminderTriggerArchitecture = dispatcherInstalled
    ? "RECURRING_DISPATCHER"
    : (legacyReminderCount >= 3 ? "LEGACY_ONE_TIME_TRIGGERS" : "INCOMPLETE");

  var coreHandlers = [
    "handleNewRegistration",
    "handleCertificateAutomationEdit"
  ];
  var missingHandlers = [];
  var requiredHandlerStatus = {};
  for (var h = 0; h < coreHandlers.length; h++) {
    var name = coreHandlers[h];
    var count = installedHandlers[name] || 0;
    requiredHandlerStatus[name] = count > 0 ? { installed: true, count: count } : { installed: false, count: 0 };
    if (count === 0) missingHandlers.push(name);
  }
  ["dispatchWebinarReminders_", "sendWebinarReminder3Days_", "sendWebinarReminder1Day_", "sendWebinarReminder1Hour_"].forEach(function (rName) {
    var rCount = installedHandlers[rName] || 0;
    requiredHandlerStatus[rName] = rCount > 0 ? { installed: true, count: rCount } : { installed: false, count: 0 };
  });
  if (!dispatcherInstalled) {
    ["sendWebinarReminder3Days_", "sendWebinarReminder1Day_", "sendWebinarReminder1Hour_"].forEach(function (legName) {
      if ((installedHandlers[legName] || 0) === 0) missingHandlers.push(legName);
    });
  }

  var sheetExpectations = {
    "Form Responses 1": ["Timestamp", "Email Address"],
    "Registrations": ["Registration ID", "Full Name", "Email Address", "Registration Status"],
    "Attendance": ["Registration ID"],
    "Certificates": ["Certificate ID"],
    "Settings": [],
    "Email Logs": ["Log ID", "Timestamp"],
    "CredentialRegistry": ["certificateId", "tokenHash", "sourceKeyHash", "category", "status", "deliveryState"],
    "IssuanceAuditLog": ["logId", "timestamp", "certificateId", "event", "actor", "outcome", "errorCode"]
  };

  var sheets = {};
  Object.keys(sheetExpectations).forEach(function (tabName) {
    var sh = ss.getSheetByName(tabName);
    if (!sh) {
      sheets[tabName] = { exists: false, rowCount: 0, headersOk: false, missingHeaders: sheetExpectations[tabName] };
      return;
    }
    var lastCol = sh.getLastColumn ? sh.getLastColumn() : 0;
    var lastRow = sh.getLastRow ? sh.getLastRow() : 0;
    var headers = lastCol > 0 && lastRow > 0
      ? sh.getRange(1, 1, 1, lastCol).getValues()[0].map(function (v) { return String(v || "").trim(); })
      : [];
    var headerSet = {};
    headers.forEach(function (col) { if (col) headerSet[col] = true; });
    var missing = [];
    sheetExpectations[tabName].forEach(function (reqCol) {
      if (!headerSet[reqCol]) missing.push(reqCol);
    });
    sheets[tabName] = {
      exists: true,
      rowCount: Math.max(0, lastRow - 1),
      headerCount: headers.length,
      headersOk: missing.length === 0,
      missingHeaders: missing
    };
  });

  function sanitizeUrlPreview(raw) {
    var s = String(raw || "").trim();
    if (!s) return { configured: false, https: false, host: null, pathPrefix: null };
    var match = /^(https?):\/\/([^\/\s?#]+)(\/[^\s?#]*)?/i.exec(s);
    if (!match) return { configured: true, https: false, host: null, pathPrefix: null };
    var p = match[3] || "";
    var cleanPreview = p.length > 8 ? p.slice(0, 6) + "***" : (p ? p.slice(0, 2) + "***" : null);
    return {
      configured: true,
      https: match[1].toLowerCase() === "https",
      host: match[2].toLowerCase(),
      pathPrefix: cleanPreview
    };
  }

  var rawMeet = settings["Meeting Link"] || settings["Google Meet Link"] || settings["Meet Link"] || "";
  var rawCommunity = settings["Community URL"] || "";
  var rawWebsite = settings["Website URL"] || "";
  var rawForm = settings["Google Form Link"] || settings["Registration Form Link"] || settings["Form URL"] || "";
  var meetPreview = sanitizeUrlPreview(rawMeet);
  var communityPreview = sanitizeUrlPreview(rawCommunity);
  var formPreview = sanitizeUrlPreview(rawForm);

  var parsedWindow = parseWebinarEndTimestamp_(settings, opts);
  var cutoff = evaluateReminderCutoff_(settings, opts.referenceNow, opts);
  var stageWindows = {};
  ["3_DAYS", "1_DAY", "1_HOUR"].forEach(function (st) {
    stageWindows[st] = evaluateReminderStageWindow_(st, settings, opts.referenceNow, opts);
  });

  var dryRunStages = {};
  if (typeof sendWebinarReminder_ === "function") {
    dryRunStages["3_DAYS"] = sendWebinarReminder_("3_DAYS", "Your webinar is in 3 days!", { dryRun: true, referenceNow: opts.referenceNow });
    dryRunStages["1_DAY"] = sendWebinarReminder_("1_DAY", "Your webinar is tomorrow!", { dryRun: true, referenceNow: opts.referenceNow });
    dryRunStages["1_HOUR"] = sendWebinarReminder_("1_HOUR", "Your webinar starts in 1 hour!", { dryRun: true, referenceNow: opts.referenceNow });
  }

  var emailLogsSheet = ss.getSheetByName(EI_CONFIG.EMAIL_LOGS_SHEET);
  var emailLogRecent = [];
  if (emailLogsSheet && emailLogsSheet.getLastRow() > 1) {
    var logValues = emailLogsSheet.getDataRange().getValues();
    var logHeaders = logValues[0].map(function (v) { return String(v || "").trim().toLowerCase(); });
    var tsIdx = logHeaders.indexOf("timestamp");
    var typeIdx = logHeaders.indexOf("email type");
    if (typeIdx === -1) typeIdx = logHeaders.indexOf("type");
    var stIdx = logHeaders.indexOf("status");
    var startLogRow = Math.max(1, logValues.length - 5);
    for (var li = startLogRow; li < logValues.length; li++) {
      var lRow = logValues[li];
      var rawTs = tsIdx !== -1 ? lRow[tsIdx] : "";
      var tsOut = rawTs instanceof Date && !isNaN(rawTs.getTime())
        ? Utilities.formatDate(rawTs, EI_CONFIG.TIME_ZONE, "yyyy-MM-dd HH:mm:ss z")
        : String(rawTs || "");
      emailLogRecent.push({
        timestampIst: tsOut,
        emailType: typeIdx !== -1 ? String(lRow[typeIdx] || "") : "",
        status: stIdx !== -1 ? String(lRow[stIdx] || "") : ""
      });
    }
  }

  var result = {
    success: true,
    readOnly: true,
    projectTimeZone: typeof Session !== "undefined" && Session.getScriptTimeZone ? Session.getScriptTimeZone() : EI_CONFIG.TIME_ZONE,
    configuredTimeZone: EI_CONFIG.TIME_ZONE,
    triggers: {
      totalCount: triggers.length,
      scheduleApiExposedByGas: false,
      reminderTriggerArchitecture: reminderTriggerArchitecture,
      installed: triggers,
      requiredHandlerStatus: requiredHandlerStatus,
      missingHandlers: missingHandlers
    },
    emailLogsSummary: {
      totalRows: emailLogsSheet ? Math.max(0, emailLogsSheet.getLastRow() - 1) : 0,
      recentSanitizedEntries: emailLogRecent
    },
    sheets: sheets,
    settingsSummary: {
      webinarName: String(settings["Webinar Name"] || "").trim() || null,
      webinarDateValid: Boolean(parseWebinarDateYmdIst_(settings["Webinar Date"], EI_CONFIG.TIME_ZONE)),
      webinarDateYmdIst: parseWebinarDateYmdIst_(settings["Webinar Date"], EI_CONFIG.TIME_ZONE),
      startTimeParsed: parseWebinarStartTime24h_(settings["Start Time"], EI_CONFIG.TIME_ZONE),
      durationMinutes: parseCertificateDurationMinutes_(settings["Duration"]),
      windowOk: parsedWindow.ok,
      windowReason: parsedWindow.ok ? "OK" : parsedWindow.reason,
      certificateSystemStatus: String(settings["Certificate System Status"] || "DISABLED").trim().toUpperCase(),
      attendanceMinimumPercentage: settings["Attendance Minimum Percentage"] !== undefined && settings["Attendance Minimum Percentage"] !== ""
        ? Number(settings["Attendance Minimum Percentage"])
        : EI_CONFIG.DEFAULT_MINIMUM_ATTENDANCE,
      meetLink: meetPreview,
      communityUrl: {
        configured: communityPreview.configured,
        https: communityPreview.https,
        host: communityPreview.host,
        isWhatsAppChatInvite: Boolean(communityPreview.configured && communityPreview.https && communityPreview.host === "chat.whatsapp.com"),
        pathPreview: communityPreview.pathPrefix
      },
      websiteUrlConfigured: Boolean(String(rawWebsite || "").trim()),
      registrationFormLink: formPreview
    },
    scriptPropertiesPresence: {
      RESEND_API_KEY: Boolean(props.getProperty("RESEND_API_KEY")),
      EIH_CERT_VERIFY_SECRET: Boolean(props.getProperty("EIH_CERT_VERIFY_SECRET")),
      EIH_LEGACY_ELIGIBILITY_VERIFIED: String(props.getProperty("EIH_LEGACY_ELIGIBILITY_VERIFIED") || "").trim().toLowerCase() === "true",
      EIH_APPROVED_TEMPLATE_ID: Boolean(props.getProperty("EIH_APPROVED_TEMPLATE_ID")),
      EIH_NEUTRAL_TEMPLATE_ID: Boolean(props.getProperty("EIH_NEUTRAL_TEMPLATE_ID")),
      EIH_QR_OBJECT_ID: Boolean(props.getProperty("EIH_QR_OBJECT_ID")),
      EIH_NEUTRAL_QR_OBJECT_ID: Boolean(props.getProperty("EIH_NEUTRAL_QR_OBJECT_ID"))
    },
    reminderReadiness: {
      cutoff: cutoff,
      stageWindows: stageWindows,
      dryRunStages: dryRunStages
    }
  };

  if (!opts.sanitizedForApi) {
    Logger.log("OWNER READINESS DIAGNOSTIC: " + JSON.stringify(result, null, 2));
  }
  return result;
}


function doPost(e) {
  try {
    var request = JSON.parse(
      (e && e.postData && e.postData.contents) || "{}"
    );

    var action = request.action;

    if (
      typeof action === "string" &&
      typeof CRED_PLATFORM_ACTIONS !== "undefined" &&
      CRED_PLATFORM_ACTIONS.indexOf(action) !== -1
    ) {
      return credHandleDoPost_(e);
    }

    return legacyCertificateVerifyDoPost_(e);

  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: "INVALID_REQUEST"
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}




