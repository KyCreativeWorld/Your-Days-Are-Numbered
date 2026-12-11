// Paste this into a Google Apps Script project attached to your levels sheet
// (Extensions > Apps Script), then Deploy > New deployment > Web app:
//   Execute as: Me      Who has access: Anyone
// Copy the Web app URL into js/config.js as scriptUrl.
//
// The game sends the full list of levels each time it saves, and this script
// replaces the contents of the tab with it.
function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(data.tab) || ss.insertSheet(data.tab);
    var values = [data.header].concat(data.rows);
    sheet.clearContents();
    sheet.getRange(1, 1, values.length, data.header.length).setValues(values);
    return json({ ok: true });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  }
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
