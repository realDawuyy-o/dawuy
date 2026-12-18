const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");

const port = 3000;
const root = __dirname;
const subscribersFile = path.join(root, "emails.txt");
const publicFiles = new Map([
  ["background.png", "image/png"],
  ["dawuy no bg.gif", "image/gif"],
  ["discord_logo.png", "image/png"],
  ["display_vid.mp4", "video/mp4"],
  ["hovering_zone1.png", "image/png"],
  ["kickstarter_logo.png", "image/png"],
  ["new_font.ttf", "font/ttf"],
  ["steam_icon.webp", "image/webp"]
]);

const server = http.createServer(async (request, response) => {
  const pathname = new URL(request.url, "http://localhost").pathname;

  if (request.method === "GET" && pathname === "/") {
    return sendFile(response, path.join(root, "index.html"), "text/html; charset=utf-8");
  }

  if (request.method === "GET") {
    let filename;
    try {
      filename = decodeURIComponent(pathname.slice(1));
    } catch {
      response.writeHead(400).end("Bad request");
      return;
    }

    const contentType = publicFiles.get(filename);
    if (contentType) {
      return sendFile(response, path.join(root, filename), contentType);
    }
  }

  if (request.method === "POST" && pathname === "/api/subscribe") {
    return saveEmail(request, response);
  }

  response.writeHead(404).end("Not found");
});

async function sendFile(response, filename, contentType) {
  try {
    const contents = await fs.readFile(filename);
    response.writeHead(200, { "Content-Type": contentType });
    response.end(contents);
  } catch (error) {
    console.error("Could not read website file:", error);
    response.writeHead(500).end("Could not load the website.");
  }
}

async function saveEmail(request, response) {
  try {
    let body = "";
    for await (const chunk of request) {
      body += chunk;
      if (body.length > 4096) {
        response.writeHead(413, { "Content-Type": "application/json" });
        response.end(JSON.stringify({ message: "Request is too large." }));
        return;
      }
    }

    let email;
    try {
      const data = JSON.parse(body);
      email = typeof data.email === "string" ? data.email.trim() : "";
    } catch {
      response.writeHead(400, { "Content-Type": "application/json" });
      response.end(JSON.stringify({ message: "Please enter a valid email address." }));
      return;
    }

    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      response.writeHead(400, { "Content-Type": "application/json" });
      response.end(JSON.stringify({ message: "Please enter a valid email address." }));
      return;
    }

    await fs.appendFile(subscribersFile, `${email.toLowerCase()}\n`, "utf8");
    response.writeHead(201, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ message: "Thanks for subscribing!" }));
  } catch (error) {
    console.error("Could not save email signup:", error);
    response.writeHead(500, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ message: "Couldn't save your email. Please try again later." }));
  }
}

server.listen(port, () => {
  console.log(`Open http://localhost:${port} to use the signup page.`);
});
