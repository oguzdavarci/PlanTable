// PlanTable core: shared by the desktop app, the CLI and the MCP server. Plain Node, no Electron.
module.exports = {
  ...require('./parse'),
  ...require('./stats'),
  ...require('./edit'),
  ...require('./validate'),
  ...require('./io'),
  ...require('./registry'),
  ...require('./template'),
  ...require('./ideas'),
};
