const http = require("http");
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const PORT = Number(process.env.PORT || 80);
const HOST = "0.0.0.0";
const PUBLIC_DIR = path.join(__dirname, "public");
const MAX_OUTPUT_BYTES = 64 * 1024;

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body)
  });
  res.end(body);
}

function sendFile(res, filePath, contentType) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Failed to load asset.");
      return;
    }

    res.writeHead(200, { "Content-Type": contentType });
    res.end(data);
  });
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";

    req.on("data", (chunk) => {
      body += chunk.toString("utf8");

      if (body.length > 10 * 1024) {
        reject(new Error("Request body too large."));
        req.destroy();
      }
    });

    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

function validateUrl(urlInput) {
  let parsed;

  try {
    parsed = new URL(urlInput);
  } catch {
    throw new Error("Enter a valid absolute URL, including http:// or https://");
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("Only http:// and https:// URLs are allowed.");
  }

  return parsed.toString();
}

function runCurl(targetUrl) {
  return new Promise((resolve) => {
    const args = [
      "--include",
      "--location",
      "--max-time",
      "15",
      "--silent",
      "--show-error",
      targetUrl
    ];

    const child = spawn("curl", args, {
      stdio: ["ignore", "pipe", "pipe"]
    });

    let stdout = "";
    let stderr = "";
    let truncated = false;

    child.stdout.on("data", (chunk) => {
      if (truncated) {
        return;
      }

      stdout += chunk.toString("utf8");
      if (Buffer.byteLength(stdout, "utf8") > MAX_OUTPUT_BYTES) {
        stdout = stdout.slice(0, MAX_OUTPUT_BYTES);
        truncated = true;
      }
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString("utf8");
    });

    child.on("close", (code) => {
      resolve({
        success: code === 0,
        exitCode: code,
        stdout,
        stderr,
        truncated
      });
    });

    child.on("error", (error) => {
      resolve({
        success: false,
        exitCode: null,
        stdout: "",
        stderr: error.message,
        truncated: false
      });
    });
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/") {
    sendFile(res, path.join(PUBLIC_DIR, "index.html"), "text/html; charset=utf-8");
    return;
  }

  if (req.method === "GET" && req.url === "/styles.css") {
    sendFile(res, path.join(PUBLIC_DIR, "styles.css"), "text/css; charset=utf-8");
    return;
  }

  if (req.method === "GET" && req.url === "/app.js") {
    sendFile(res, path.join(PUBLIC_DIR, "app.js"), "application/javascript; charset=utf-8");
    return;
  }

  if (req.method === "POST" && req.url === "/api/curl") {
    try {
      const rawBody = await parseBody(req);
      const { url } = JSON.parse(rawBody || "{}");
      const targetUrl = validateUrl(String(url || "").trim());
      const result = await runCurl(targetUrl);

      sendJson(res, 200, {
        url: targetUrl,
        ...result
      });
    } catch (error) {
      sendJson(res, 400, {
        success: false,
        message: error.message
      });
    }

    return;
  }

  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Not found");
});

server.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
});
