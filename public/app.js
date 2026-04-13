const form = document.getElementById("curl-form");
const statusEl = document.getElementById("status");
const outputEl = document.getElementById("output");

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const formData = new FormData(form);
  const url = String(formData.get("url") || "").trim();

  statusEl.textContent = "Running curl...";
  outputEl.textContent = "";

  try {
    const response = await fetch("/api/curl", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ url })
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      statusEl.textContent = "Request failed.";
      outputEl.textContent = data.message || data.stderr || "Unknown error.";
      return;
    }

    const parts = [
      `URL: ${data.url}`,
      `Exit code: ${data.exitCode}`,
      "",
      data.stdout || "(no stdout)"
    ];

    if (data.stderr) {
      parts.push("", "stderr:", data.stderr);
    }

    if (data.truncated) {
      parts.push("", "[output truncated at 64 KB]");
    }

    statusEl.textContent = "Request completed.";
    outputEl.textContent = parts.join("\n");
  } catch (error) {
    statusEl.textContent = "Request failed.";
    outputEl.textContent = error.message;
  }
});
