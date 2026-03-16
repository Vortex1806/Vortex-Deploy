const express = require("express");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = 8000;

const DEPLOYMENTS_PATH = "/home/app/deployments";

app.use((req, res, next) => {

  const hostname = req.hostname;
  const subdomain = hostname.split(".")[0];

  const projectPath = path.join(DEPLOYMENTS_PATH, subdomain);

  console.log("HOSTNAME:", hostname);
  console.log("SUBDOMAIN:", subdomain);
  console.log("PROJECT PATH:", projectPath);

  if (!fs.existsSync(projectPath)) {
    console.log("PROJECT NOT FOUND");
    return res.status(404).send("Project not found");
  }

  console.log("PROJECT FOUND");

  express.static(projectPath)(req, res, next);

});

app.listen(PORT, () => {
  console.log(`Reverse proxy server running on port ${PORT}`);
});