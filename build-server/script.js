const { exec } = require("child_process");
const path = require("path");
const fs = require("fs");
const mime = require("mime-types");
const Redis = require("ioredis");

const PROJECT_ID = process.env.PROJECT_ID;
const STORAGE_BASE_PATH = "/home/app/deployments";

const redis = new Redis({
  host: "redis",
  port: 6379
});

function publishLog(message) {
  redis.publish(`logs:${PROJECT_ID}`, message);
}

async function init() {
  console.log("Executing script.js...");
  publishLog("Executing script.js...");

  const outDirPath = path.join(__dirname, "output");
  const distFolderPath = path.join(outDirPath, "dist");
  const targetFolderPath = path.join(STORAGE_BASE_PATH, PROJECT_ID);

  const buildProcess = exec(
    `cd ${outDirPath} && rm -rf node_modules package-lock.json && npm install && npm run build`
  );

  // stdout logs
  buildProcess.stdout.on("data", (data) => {
    publishLog(data.toString());
    console.log(data.toString());
  });

  // stderr logs (important for debugging build errors)
  buildProcess.stderr.on("data", (data) => {
    publishLog(data.toString());
    console.error(data.toString());
  });

  buildProcess.on("close", (code) => {
    console.log(`Build complete with code ${code}`);
    publishLog(`Build complete with code ${code}`);
    if (code !== 0) {
      console.error("Build failed. Deployment aborted.");
      publishLog("Build failed. Deployment aborted.");
      process.exit(1);
    }

    // Ensure dist exists
    if (!fs.existsSync(distFolderPath)) {
      console.error("dist folder not found. Build may have failed.");
      publishLog("dist folder not found.");
      process.exit(1);
    }

    // Ensure target directory exists
    fs.mkdirSync(targetFolderPath, { recursive: true });

    const distFolderContent = fs.readdirSync(distFolderPath, {
      recursive: true,
    });

    for (const file of distFolderContent) {
      const sourceFilePath = path.join(distFolderPath, file);

      if (fs.lstatSync(sourceFilePath).isDirectory()) {
        continue;
      }

      const destFilePath = path.join(targetFolderPath, file);
      const destFileDir = path.dirname(destFilePath);

      fs.mkdirSync(destFileDir, { recursive: true });
      fs.copyFileSync(sourceFilePath, destFilePath);

      console.log(`Copied: ${file}`);
      publishLog(`Copied: ${file}`);
    }

    console.log(
      `Deployment complete. Files available at: ${targetFolderPath}`
    );
    publishLog(`Deployment complete: ${targetFolderPath}`);

    process.exit(0);
  });
}

init();