// Google Sheet connection. Leave the values empty to run without a sheet
// (levels then live in memory and move in/out through Import/Export).
// Setup steps are in SHEET_SETUP.md.
const SHEET_CONFIG = {
  // READING: the long id in the sheet's URL: docs.google.com/spreadsheets/d/<THIS PART>/edit
  // The sheet must be shared as "Anyone with the link: Viewer".
  sheetId: "15e3NyjrfGZKkXHfWfILP35jb5zxyuf0Fy3iP1Db0OgM",

  // Name of the tab (bottom of the sheet) that holds the levels.
  tab: "Levels",

  // WRITING (optional): the "Web app" URL from deploying apps-script/Code.gs.
  // Without it the game can read from the sheet but edits in the game are not saved to it.
  scriptUrl: "https://script.google.com/macros/s/AKfycbyqpHu32F8izXnuVFB6Zjdy3ZZoNr7DbvYJMkfpwHpgD2PqkTcL4p_n_HJUXbAhrPgD2Q/exec",
};
