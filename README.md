# Curl Runner

Simple Node.js web app for Linux/EC2 that listens on port `80`, accepts a website URL, runs `curl`, and shows the raw response in the browser.

## Requirements

- Node.js 18+
- `curl`
- Linux host with permission to bind to port `80`

## Run locally

```bash
npm start
```

Then open `http://YOUR_SERVER_IP/`.

## EC2 notes

Port `80` is a privileged port on Linux, so start the app with a user that can bind to it. Common options:

- run the process with `sudo`
- use a systemd service running as root
- grant Node permission to bind low ports with `setcap`

Example:

```bash
sudo node server.js
```

## Security note

This app intentionally runs outbound `curl` requests based on user input. Do not expose it publicly without adding authentication, rate limits, and stricter URL/network restrictions.
