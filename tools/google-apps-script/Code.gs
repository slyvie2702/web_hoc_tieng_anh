/**
 * Nhận sự kiện học tập từ web học Tiếng Anh 9 (Từ vựng & Ngữ pháp) và ghi vào Google Sheets.
 * Sheet "Nhật ký": mỗi sự kiện một dòng.
 * Sheet "Tổng hợp": mỗi học sinh một dòng.
 */

var LOG_SHEET = 'Nhật ký';
var SUMMARY_SHEET = 'Tổng hợp';
var TIME_ZONE = 'Asia/Saigon';

var LOG_HEADERS = [
  'Thời gian (giờ VN)',
  'Thời gian ISO',
  'Tên học sinh',
  'Mã thiết bị',
  'Sự kiện',
  'Mã bài',
  'Tên bài',
  'Điểm',
  'Tổng điểm',
  'Tỷ lệ %',
  'Từ / câu sai',
  'Dạng bài / Nhóm',
  'Số từ đã học trong bài',
  'Tổng từ đã học',
  'Số bài đã xong',
  'Số từ khó',
  'Thiết bị'
];

var SUMMARY_HEADERS = [
  'Tên học sinh',
  'Lần cuối hoạt động',
  'Số bài đã xong',
  'Số bài kiểm tra',
  'Điểm TB %',
  'Tổng từ đã học',
  'Số bài ngữ pháp đã xong',
  'Điểm TB ngữ pháp %'
];

function doGet() {
  return ContentService.createTextOutput('OK').setMimeType(ContentService.MimeType.TEXT);
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(30000);
  } catch (lockError) {
    return jsonResponse({ ok: false, error: 'busy' });
  }

  try {
    var data = parseBody(e);
    if (!data || !data.event) {
      return jsonResponse({ ok: false, error: 'invalid' });
    }
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    appendLog(ss, data);
    updateSummary(ss, data);
    return jsonResponse({ ok: true });
  } catch (error) {
    return jsonResponse({ ok: false, error: String(error && error.message ? error.message : error) });
  } finally {
    lock.releaseLock();
  }
}

function parseBody(e) {
  if (!e) return null;
  var text = e.postData && e.postData.contents ? e.postData.contents : '';
  if (!text && e.parameter && e.parameter.payload) text = e.parameter.payload;
  if (!text) return null;
  try {
    var data = JSON.parse(text);
    return data && typeof data === 'object' ? data : null;
  } catch (error) {
    return null;
  }
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function getOrCreateSheet(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
    sheet.setFrozenRows(1);
  } else if (sheet.getLastColumn() < headers.length) {
    // Tự động bổ sung tiêu đề cột mới nếu sheet cũ ít cột hơn (tương thích ngược).
    var existingCols = sheet.getLastColumn();
    var extra = headers.slice(existingCols);
    sheet.getRange(1, existingCols + 1, 1, extra.length).setValues([extra]).setFontWeight('bold');
  }
  return sheet;
}

function text(value) {
  if (value === null || value === undefined) return '';
  return String(value);
}

function numberOrBlank(value) {
  if (value === '' || value === null || value === undefined) return '';
  var n = Number(value);
  return isNaN(n) ? '' : n;
}

function joinList(value) {
  if (Array.isArray(value)) return value.map(text).join(', ');
  return text(value);
}

function localTime(data) {
  if (data.localTime) return text(data.localTime);
  var date = data.timestampUtc ? new Date(data.timestampUtc) : new Date();
  if (isNaN(date.getTime())) date = new Date();
  return Utilities.formatDate(date, TIME_ZONE, 'yyyy-MM-dd HH:mm:ss');
}

function percent(score, total) {
  var s = Number(score);
  var t = Number(total);
  if (!t || isNaN(s) || isNaN(t)) return '';
  return Math.round((s / t) * 1000) / 10;
}

function appendLog(ss, data) {
  var sheet = getOrCreateSheet(ss, LOG_SHEET, LOG_HEADERS);
  var isScored = data.event === 'quiz_complete' || data.event === 'grammar_complete';
  var isGrammar = data.event === 'grammar_complete';
  sheet.appendRow([
    localTime(data),
    text(data.timestamp),
    text(data.studentName) || '(chưa có tên)',
    text(data.deviceId),
    text(data.event),
    text(isGrammar ? (data.lessonId || data.unitId) : data.unitId),
    text(isGrammar ? (data.title || data.lessonTitle) : data.lessonTitle),
    isScored ? numberOrBlank(data.score) : '',
    isScored ? numberOrBlank(data.total) : '',
    isScored ? percent(data.score, data.total) : '',
    joinList(isGrammar ? data.wrongQuestions : data.wrongWords),
    isGrammar ? text(data.group) : joinList(data.quizTypes),
    numberOrBlank(data.learnedCount),
    numberOrBlank(data.totalLearned),
    numberOrBlank(data.completedLessons),
    numberOrBlank(data.hardWordsCount),
    text(data.userAgent)
  ]);
}

/**
 * Tính lại dòng tổng hợp của học sinh từ toàn bộ nhật ký,
 * nên gửi lại cùng một sự kiện cũng không làm sai số liệu.
 */
function updateSummary(ss, data) {
  var name = text(data.studentName).trim() || '(chưa có tên)';
  var log = getOrCreateSheet(ss, LOG_SHEET, LOG_HEADERS);
  var summary = getOrCreateSheet(ss, SUMMARY_SHEET, SUMMARY_HEADERS);
  var rows = log.getLastRow() > 1 ? log.getRange(2, 1, log.getLastRow() - 1, LOG_HEADERS.length).getValues() : [];

  var lastActive = '';
  var lessons = {};
  var quizCount = 0;
  var percentSum = 0;
  var percentCount = 0;
  var totalLearned = '';
  var grammarLessons = {};
  var grammarPercentSum = 0;
  var grammarPercentCount = 0;

  rows.forEach(function (row) {
    if (text(row[2]).trim() !== name) return;
    var when = text(row[0]);
    if (when > lastActive) lastActive = when;
    var event = text(row[4]);
    if (event === 'lesson_complete' && row[5] !== '') lessons[text(row[5])] = true;
    if (event === 'quiz_complete') {
      quizCount += 1;
      var p = percent(row[7], row[8]);
      if (p !== '') {
        percentSum += p;
        percentCount += 1;
      }
    }
    if (event === 'grammar_complete') {
      if (row[5] !== '') grammarLessons[text(row[5])] = true;
      var gp = percent(row[7], row[8]);
      if (gp !== '') {
        grammarPercentSum += gp;
        grammarPercentCount += 1;
      }
    }
    if (row[13] !== '' && row[13] !== null) totalLearned = row[13];
  });

  var lessonCount = Object.keys(lessons).length;
  var reported = numberOrBlank(data.completedLessons);
  if (reported !== '' && reported > lessonCount) lessonCount = reported;

  var grammarCount = Object.keys(grammarLessons).length;
  var reportedGrammar = numberOrBlank(data.completedGrammar);
  if (reportedGrammar !== '' && reportedGrammar > grammarCount) grammarCount = reportedGrammar;

  var values = [
    name,
    lastActive,
    lessonCount,
    quizCount,
    percentCount ? Math.round((percentSum / percentCount) * 10) / 10 : '',
    totalLearned,
    grammarCount,
    grammarPercentCount ? Math.round((grammarPercentSum / grammarPercentCount) * 10) / 10 : ''
  ];

  var target = -1;
  if (summary.getLastRow() > 1) {
    var names = summary.getRange(2, 1, summary.getLastRow() - 1, 1).getValues();
    for (var i = 0; i < names.length; i++) {
      if (text(names[i][0]).trim() === name) {
        target = i + 2;
        break;
      }
    }
  }
  if (target < 0) target = summary.getLastRow() + 1;
  summary.getRange(target, 1, 1, values.length).setValues([values]);
}
