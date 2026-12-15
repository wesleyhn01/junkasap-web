/**
 * JunkASAP quote form backend (Google Apps Script web app).
 *
 * What it does for each form submission:
 *   1. Checks the spam trap and drops obvious bots.
 *   2. Saves uploaded photos to a new folder in Google Drive.
 *   3. Adds a row to the Google Sheet with the details and photo links.
 *   4. Emails you a notification.
 *   5. (Optional, off by default) Sends you a text message through Twilio.
 *
 * Settings live in Project Settings > Script properties, not in this file:
 *   SHEET_ID         ID of the Google Sheet (from its URL)
 *   DRIVE_FOLDER_ID  ID of the Drive folder for photos (from its URL)
 *   NOTIFY_EMAIL     Where notification emails go
 *
 *   Optional, for SMS alerts (see README before turning on):
 *   SMS_ENABLED          "true" to send texts. Leave unset or "false" to keep it off.
 *   TWILIO_ACCOUNT_SID   From your Twilio console
 *   TWILIO_AUTH_TOKEN    From your Twilio console
 *   TWILIO_FROM          Your Twilio number, like +15715550100
 *   SMS_TO               Your cell number, like +15715550123
 */

var SHEET_NAME = 'Requests';
var HEADERS = [
  'Received', 'Type', 'Name', 'Phone', 'Email', 'ZIP', 'What to remove',
  'Preferred date', 'Contact by', 'Company', 'Role', 'Message',
  'Photo count', 'Photo folder', 'Photo links', 'Language', 'Page', 'Status',
];
var MAX_PHOTOS = 6;
var MIN_SECONDS_ON_PAGE = 3; // faster than this is almost always a bot

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);

    // Spam checks. Bots get a normal-looking reply so they don't retry.
    if (data.website) return json({ ok: true });
    if (data.startedAt && Date.now() - Number(data.startedAt) < MIN_SECONDS_ON_PAGE * 1000) {
      return json({ ok: true });
    }

    var problem = validate(data);
    if (problem) return json({ ok: false, error: problem });

    var props = PropertiesService.getScriptProperties();
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    var saved;
    try {
      saved = savePhotos(data, props.getProperty('DRIVE_FOLDER_ID'));
      appendRow(data, saved, props.getProperty('SHEET_ID'));
    } finally {
      lock.releaseLock();
    }

    sendEmail(data, saved, props.getProperty('NOTIFY_EMAIL'));
    sendSmsAlert(data, props); // does nothing unless SMS_ENABLED is "true"

    return json({ ok: true });
  } catch (err) {
    console.error(err);
    return json({ ok: false, error: 'Server error' });
  }
}

// Lets you open the web app URL in a browser to check that it is running.
function doGet() {
  return json({ ok: true, service: 'JunkASAP forms' });
}

function validate(d) {
  var clean = function (v, max) { return String(v || '').trim().slice(0, max); };
  d.formType = d.formType === 'partner' ? 'partner' : 'quote';
  d.name = clean(d.name, 120);
  d.phone = clean(d.phone, 40);
  d.email = clean(d.email, 200);
  d.zip = clean(d.zip, 10);
  d.items = clean(d.items, 4000);
  d.date = clean(d.date, 20);
  d.contactMethod = clean(d.contactMethod, 20);
  d.company = clean(d.company, 200);
  d.role = clean(d.role, 40);
  d.message = clean(d.message, 4000);
  d.lang = clean(d.lang, 5);
  d.page = clean(d.page, 200);

  if (!d.name) return 'Missing name';
  if (d.phone.replace(/\D/g, '').length < 10) return 'Missing phone';
  if (d.formType === 'quote' && !/^\d{5}$/.test(d.zip)) return 'Missing ZIP';
  if (d.formType === 'quote' && !d.items) return 'Missing items';
  if (d.formType === 'partner' && !d.message) return 'Missing message';
  return '';
}

function savePhotos(d, folderId) {
  var photos = (d.photos || []).slice(0, MAX_PHOTOS);
  if (!photos.length || !folderId) return { folderUrl: '', links: [] };

  var parent = DriveApp.getFolderById(folderId);
  var stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HHmm');
  var folder = parent.createFolder(stamp + ' ' + d.name + ' ' + (d.zip || ''));

  var links = photos.map(function (p, i) {
    var bytes = Utilities.base64Decode(p.data);
    var type = /^image\//.test(p.type) ? p.type : 'application/octet-stream';
    var name = (i + 1) + '-' + String(p.name || 'photo').replace(/[^\w.\-]+/g, '_');
    return folder.createFile(Utilities.newBlob(bytes, type, name)).getUrl();
  });
  return { folderUrl: folder.getUrl(), links: links };
}

function appendRow(d, saved, sheetId) {
  var sheet = getSheet(sheetId);
  // The leading apostrophe keeps Sheets from turning phone numbers and ZIP codes into math.
  sheet.appendRow([
    new Date(), d.formType, d.name, "'" + d.phone, d.email, d.zip ? "'" + d.zip : '', d.items,
    d.date, d.contactMethod, d.company, d.role, d.message,
    saved.links.length, saved.folderUrl, saved.links.join('\n'), d.lang, d.page, 'New',
  ]);
}

function getSheet(sheetId) {
  var book = SpreadsheetApp.openById(sheetId);
  var sheet = book.getSheetByName(SHEET_NAME) || book.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
  }
  return sheet;
}

function sendEmail(d, saved, to) {
  if (!to) return;
  var isPartner = d.formType === 'partner';
  var subject = (isPartner ? 'New partner inquiry: ' : 'New quote request: ') + d.name + (d.zip ? ' (' + d.zip + ')' : '');

  var rows = [
    ['Name', d.name],
    ['Phone', d.phone],
    ['Email', d.email],
    ['Contact by', d.contactMethod],
  ];
  if (isPartner) {
    rows.push(['Company', d.company], ['Role', d.role], ['Message', d.message]);
  } else {
    rows.push(['ZIP', d.zip], ['What to remove', d.items], ['Preferred date', d.date || 'Flexible']);
  }
  rows.push(['Language', d.lang], ['Page', d.page]);

  var html = '<table cellpadding="6" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:15px">';
  rows.forEach(function (r) {
    if (!r[1]) return;
    html += '<tr><td style="color:#555;vertical-align:top"><b>' + esc(r[0]) + '</b></td><td>' +
      esc(r[1]).replace(/\n/g, '<br>') + '</td></tr>';
  });
  html += '</table>';
  if (saved.links.length) {
    html += '<p style="font-family:Arial,sans-serif"><b>Photos (' + saved.links.length + '):</b> ' +
      '<a href="' + saved.folderUrl + '">open folder</a></p><ul>';
    saved.links.forEach(function (l, i) { html += '<li><a href="' + l + '">Photo ' + (i + 1) + '</a></li>'; });
    html += '</ul>';
  }

  var options = { htmlBody: html, name: 'JunkASAP website' };
  if (d.email) options.replyTo = d.email;
  MailApp.sendEmail(to, subject, stripTags(html), options);
}

/**
 * SMS ALERT HOOK (Twilio). Off by default.
 *
 * Before turning this on, register for A2P 10DLC in your Twilio console.
 * US carriers block or filter texts from unregistered 10-digit numbers.
 * Registration takes from a few days to a few weeks and has small monthly fees.
 *
 * To turn on: set SMS_ENABLED to "true" and fill in the TWILIO_* and SMS_TO script properties.
 */
function sendSmsAlert(d, props) {
  if (props.getProperty('SMS_ENABLED') !== 'true') return;

  var sid = props.getProperty('TWILIO_ACCOUNT_SID');
  var token = props.getProperty('TWILIO_AUTH_TOKEN');
  var from = props.getProperty('TWILIO_FROM');
  var to = props.getProperty('SMS_TO');
  if (!sid || !token || !from || !to) return;

  var body = (d.formType === 'partner' ? 'New partner inquiry' : 'New quote request') +
    ': ' + d.name + ', ' + d.phone + (d.zip ? ', ZIP ' + d.zip : '') +
    ((d.photos || []).length ? ', ' + d.photos.length + ' photos' : '') + '. Check email for details.';

  try {
    UrlFetchApp.fetch('https://api.twilio.com/2010-04-01/Accounts/' + sid + '/Messages.json', {
      method: 'post',
      payload: { From: from, To: to, Body: body.slice(0, 300) },
      headers: { Authorization: 'Basic ' + Utilities.base64Encode(sid + ':' + token) },
      muteHttpExceptions: true,
    });
  } catch (err) {
    console.error('SMS alert failed', err); // never block the form because of a text
  }
}

/** Run once from the editor to create the sheet headers and approve permissions. */
function setup() {
  var props = PropertiesService.getScriptProperties();
  getSheet(props.getProperty('SHEET_ID'));
  DriveApp.getFolderById(props.getProperty('DRIVE_FOLDER_ID'));
  console.log('Setup done.');
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function stripTags(html) {
  return html.replace(/<br>/g, '\n').replace(/<\/tr>/g, '\n').replace(/<[^>]+>/g, ' ').replace(/[ \t]+/g, ' ');
}
