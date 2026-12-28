/**
 * ATHEER BUKHOUR (أثير للبخور) — Google Apps Script for COD Orders
 *
 * Setup (1 minute, one-time):
 * 1. Open your Google Sheet: "Atheer Bukhour — Commandes COD"
 * 2. Click Extensions > Apps Script
 * 3. Delete any existing code in Code.gs and paste this entire file
 * 4. Click Save, then Deploy > New deployment
 * 5. Select type: Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 6. Click Deploy, authorize access, and copy the Web app URL (ends with /exec)
 * 7. Paste that URL into `orderWebhookUrl` inside js/data.js (or send it in chat)
 */

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Commandes")
      || SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    var data = JSON.parse(e.postData.contents);

    sheet.appendRow([
      data.date || new Date().toLocaleString("fr-DZ", { timeZone: "Africa/Algiers" }),
      data.ref || "",
      data.fullName || "",
      data.phone || "",
      data.wilaya || "",
      data.commune || "",
      data.deliveryType || "",
      data.items || "",
      data.subtotal || 0,
      data.deliveryFee || 0,
      data.total || 0,
      data.notes || "",
      data.lang || "",
      data.status || "Nouvelle"
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({ ok: true, ref: data.ref || "" }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, service: "Atheer Bukhour COD Webhook" }))
    .setMimeType(ContentService.MimeType.JSON);
}
